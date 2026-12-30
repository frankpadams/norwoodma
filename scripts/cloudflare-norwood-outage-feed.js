// Deployed Worker: norwood-outage-feed. KV binding: OUTAGES. Cron: */10 * * * *.
// The GitHub utility-outage workflow remains enabled as an independent fallback.
const UP='https://utilisocial.io/datacapable/v2/p/norwood/map/events';
const official='https://norwood.datacapable.com/map/';
const point=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=-71.30&&x<=-71.10&&y>=42.10&&y<=42.26;
function polygon(p){if(!p||typeof p!=='object')return null;if(p.type==='Feature')return polygon(p.geometry);const g=Array.isArray(p.rings)?{type:'Polygon',coordinates:p.rings}:p;if(!['Polygon','MultiPolygon'].includes(g.type)||!Array.isArray(g.coordinates))return null;let n=0;function walk(v){if(!Array.isArray(v)||!v.length)return false;if(typeof v[0]==='number'){n++;return point(v[0],v[1]);}return v.every(walk);}return walk(g.coordinates)&&n>=4?{type:g.type,coordinates:g.coordinates}:null;}
async function upstream(){
 const r=await fetch(UP,{headers:{Accept:'application/json','User-Agent':'Norwood.ma public outage map/1.0'},redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok||!r.body)throw Error('Upstream unavailable');
 const reader=r.body.getReader(),decoder=new TextDecoder();let raw='',size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2000000){await reader.cancel();throw Error('Feed too large');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
 const events=JSON.parse(raw);
 if(!Array.isArray(events)||events.length>1000)throw Error('Invalid feed');
 const features=[];
 for(const e of events){
  if(!e||!point(e.longitude,e.latitude))throw Error('Invalid location');
  const p={title:String(e.title||'Norwood Light power outage').slice(0,180),provider:'Norwood Light',service:'Electric',source_url:official};
  if(e.numPeople!=null)p.customers_affected=e.numPeople;
  for(const [a,b] of [['startTime','reported_at'],['lastUpdatedTime','updated_at'],['status','status'],['identifier','identifier']])if(e[a]!=null)p[b]=String(e[a]).slice(0,180);
  const id=String(e.id??'').slice(0,100);
  features.push({type:'Feature',id:id||null,geometry:{type:'Point',coordinates:[e.longitude,e.latitude]},properties:p});
  const polys=Array.isArray(e.polygons)?e.polygons:e.polygons?[e.polygons]:[];
  for(const [i,v] of polys.slice(0,30).entries()){const g=polygon(v);if(g)features.push({type:'Feature',id:id+'-area-'+i,geometry:g,properties:{...p,area_boundary:true}});}
 }
 return {type:'FeatureCollection',metadata:{source:'Norwood Light / DataCapable public outage map',source_url:UP,updated_at:new Date().toISOString(),status:'connected',event_count:events.length},features};
}
export default {
 async scheduled(_controller,env){
  const snapshot=await upstream();
  await env.OUTAGES.put('latest',JSON.stringify(snapshot));
  console.log(JSON.stringify({event:'outage_refresh',count:snapshot.metadata.event_count,updated_at:snapshot.metadata.updated_at}));
 },
 async fetch(req,env){
  const headers={'Access-Control-Allow-Origin':'*','Content-Type':'application/json','Cache-Control':'no-store'};
  if(req.method!=='GET'||new URL(req.url).pathname!=='/outages')return new Response(JSON.stringify({error:'Not found'}),{status:404,headers});
  try{const body=await env.OUTAGES.get('latest',{cacheTtl:30});if(!body)throw Error('No snapshot yet');return new Response(body,{headers});}
  catch(e){return new Response(JSON.stringify({error:'Outage feed unavailable'}),{status:503,headers});}
 }
};
