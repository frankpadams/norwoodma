import { DurableObject } from "cloudflare:workers";
const ALLOWED = new Set(["https://norwood.ma", "https://www.norwood.ma"]);
const UPSTREAM = "https://api.adsb.lol/v2/point/42.1945/-71.1990/250";
const AIRCRAFT_LOOKUP = "https://api.adsbdb.com/v0/aircraft/";
const ROUTE_LOOKUP = "https://api.adsbdb.com/v0/callsign/";
function corsHeaders(origin) { return { "Access-Control-Allow-Origin": ALLOWED.has(origin) ? origin : "https://norwood.ma", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" }; }
async function lookup(url) { try { const response = await fetch(url, { headers: { Accept: "application/json" }, cf: { cacheTtl: 3600, cacheEverything: true } }); if (!response.ok) return null; const data = await response.json(); return data.response || null; } catch { return null; } }
export default { async fetch(request, env) {
 const url = new URL(request.url), origin = request.headers.get("Origin") || "", cors = corsHeaders(origin);
 if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
 if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });
 if (url.pathname === "/aircraft") {
  try {
   const result=await env.AIRCRAFT_COORDINATOR.getByName("norwood-regional-feed-v1").getSnapshot();
   const headers={...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Expose-Headers":"X-Aircraft-Refresh-After, X-Aircraft-State, X-Aircraft-Snapshot-Received, Retry-After","X-Aircraft-Refresh-After":String(result.next),"X-Aircraft-State":result.state,"X-Aircraft-Snapshot-Received":String(result.receivedAt||0)};
   if(!result.body)return new Response(JSON.stringify({error:"Aircraft source temporarily unavailable."}),{status:503,headers:{...headers,"Retry-After":String(result.next)}});
   return new Response(result.body,{headers});
  }catch(error){
   // Fail closed. Never bypass the shared coordinator to reach ADSB.lol.
   return new Response(JSON.stringify({error:"Shared aircraft feed temporarily unavailable."}),{status:503,headers:{...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Expose-Headers":"Retry-After, X-Aircraft-Refresh-After","Retry-After":"120","X-Aircraft-Refresh-After":"120"}});
  }
 }
 if (url.pathname === "/details") { const hex = (url.searchParams.get("hex") || "").trim().toUpperCase(), callsign = (url.searchParams.get("callsign") || "").trim().toUpperCase(); if (!/^[0-9A-F]{6}$/.test(hex) || (callsign && !/^[A-Z0-9.-]{1,12}$/.test(callsign))) return new Response(JSON.stringify({ error: "Invalid aircraft identifier." }), { status: 400, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }); const [aircraft, route] = await Promise.all([lookup(AIRCRAFT_LOOKUP + encodeURIComponent(hex)), callsign ? lookup(ROUTE_LOOKUP + encodeURIComponent(callsign)) : null]); return new Response(JSON.stringify({ aircraft: aircraft?.aircraft || null, route: route?.flightroute || null }), { headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=3600" } }); }
 return new Response("Not found", { status: 404, headers: cors });
} };

const DAY_MS=86400000, FREE_CAP=450, KEY_CAP=900, MIN_MS=60000;
const upstreamInterval=n=>n>=400?240000:n>=300?120000:MIN_MS;
const utcDay=t=>Math.floor(t/DAY_MS);
const timestamp=t=>Number.isFinite(Number(t))&&Number(t)>0?(Number(t)<1e12?Number(t)*1000:Number(t)):0;
export class AircraftRefreshCoordinator extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);
  this.sql=ctx.storage.sql;
  this.sql.exec("CREATE TABLE IF NOT EXISTS feed (id INTEGER PRIMARY KEY, meta TEXT NOT NULL, snapshot TEXT)");
  this.sql.exec("INSERT OR IGNORE INTO feed(id,meta,snapshot) VALUES(1,?,NULL)",JSON.stringify({day:-1,count:0,lastAttempt:0,lastSuccess:0,retryUntil:0,error:""}));
  const row=this.sql.exec("SELECT meta,snapshot FROM feed WHERE id=1").one();
  this.meta=JSON.parse(row.meta);this.snapshot=row.snapshot;this.inflight=null;
 }
 cap(){return this.env.ADSB_API_KEY&&this.env.ADSB_DAILY_LIMIT==="1000"?KEY_CAP:FREE_CAP;}
 persist(){this.sql.exec("UPDATE feed SET meta=?,snapshot=? WHERE id=1",JSON.stringify(this.meta),this.snapshot);}
 plan(now){
  const day=utcDay(now),count=this.meta.day===day?this.meta.count:0,cap=this.cap();
  // Keep 1-minute updates during lower demand, slow down as the quota is consumed.
  const tier=Math.floor(count*FREE_CAP/cap);
  const interval=upstreamInterval(tier);
  const quotaNext=count>=cap?(day+1)*DAY_MS:0;
  const next=Math.max(this.meta.lastAttempt+interval,this.meta.retryUntil||0,quotaNext);
  return {day,count,cap,next,interval,status:quotaNext?"quota-paused":this.meta.retryUntil>now?"backoff":"ok"};
 }
 async refresh(now,plan){
  // Reserve BEFORE network I/O; failed calls count too, including after eviction.
  this.meta={...this.meta,day:plan.day,count:plan.count+1,lastAttempt:now};
  this.persist();
  try{
   const headers={Accept:"application/json"};if(this.env.ADSB_API_KEY)headers["x-api-key"]=this.env.ADSB_API_KEY;
   const response=await fetch(UPSTREAM,{headers,signal:AbortSignal.timeout(11000),cf:{cacheTtl:0,cacheEverything:false}});
   if(response.status===429){
    const raw=response.headers.get("Retry-After");const seconds=raw===null?NaN:Number(raw);
    const until=Number.isFinite(seconds)?Date.now()+Math.max(60,seconds)*1000:Date.parse(raw||"");
    this.meta.retryUntil=Number.isFinite(until)?Math.max(Date.now()+MIN_MS,until):(utcDay(Date.now())+1)*DAY_MS;
    this.meta.error="upstream-rate-limit";this.persist();return;
   }
   if(!response.ok)throw new Error("upstream HTTP "+response.status);
   const body=await response.text();
   if(body.length>1400000)throw new Error("snapshot too large");
   const data=JSON.parse(body);if(!Array.isArray(data.ac))throw new Error("invalid aircraft snapshot");
   this.snapshot=body;this.meta.lastSuccess=Date.now();this.meta.retryUntil=0;this.meta.error="";this.persist();
  }catch(error){
   this.meta.retryUntil=Date.now()+120000;
   this.meta.error="upstream-unavailable";this.persist();
  }
 }
 async getSnapshot(){
  let now=Date.now(),plan=this.plan(now);
  if(this.inflight)await this.inflight;
  else if(now>=plan.next){
   this.inflight=this.refresh(now,plan);
   try{await this.inflight;}finally{this.inflight=null;}
  }
  now=Date.now();plan=this.plan(now);
  return {body:this.snapshot,receivedAt:this.meta.lastSuccess,next:Math.max(60,Math.ceil((plan.next-now)/1000)),state:plan.status,error:this.meta.error};
 }
}
