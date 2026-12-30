const base='https://api-v3.mbta.com/';
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const map=L.map('detailMap',{scrollWheelZoom:false,touchZoom:true,dragging:true,doubleClickZoom:true}).setView([42.190,-71.198],14);
L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles &copy; Esri — Source: Esri, HERE, Garmin, USGS, NGA, EPA, USDA, NPS'}).addTo(map);
const layers={bus:{vehicles:L.layerGroup(),stops:L.layerGroup(),shapes:L.layerGroup()},train:{vehicles:L.layerGroup(),stops:L.layerGroup(),shapes:L.layerGroup()}};
const gpsLayer=L.layerGroup().addTo(map);
const gpsDotPane=map.createPane('transitGpsDot');gpsDotPane.style.zIndex=450;
const modes={bus:'34E',train:'CR-Franklin'};
const el=id=>document.getElementById(id);
const panel=el('transitNearby'), status=el('transitLocationStatus');
const allowed=['all','bus','train'];
let mode=new URLSearchParams(location.search).get('view')||'all';
if(!allowed.includes(mode))mode='all';
let gps=null, selected={bus:null,train:null}, stops={bus:[],train:[]}, routes={}, candidates={bus:[],train:[]}, markers={bus:new Map(),train:new Map()}, predictionState={}, requestVersion=0, running=false, refreshQueued=false;
const staticCache=new Map(), scheduleCache=new Map(), arrivalRequests=new Map();
const routeStops={bus:[],train:[]}, vehicleReports={bus:new Map(),train:new Map()};
async function get(path){
 const url=new URL(path,base);
 if(url.origin!==new URL(base).origin)throw Error('Unexpected API origin');
 const r=await fetch(url,{cache:'no-store',...(typeof AbortSignal!=='undefined'&&AbortSignal.timeout?{signal:AbortSignal.timeout(12000)}:{})});if(!r.ok)throw Error('MBTA '+r.status);return r.json();
}
function staticGet(path){
 if(!staticCache.has(path))staticCache.set(path,get(path).catch(e=>{staticCache.delete(path);throw e}));
 return staticCache.get(path);
}
async function paged(path){
 let data=[], next=path;
 for(let i=0;next&&i<8;i++){const j=await get(next);data.push(...(j.data||[]));next=j.links?.next||null;}
 return data;
}
function dec(str){let i=0,a=0,o=0,c=[];while(i<str.length){let b,s=0,r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5}while(b>=32);a+=(r&1)?~(r>>1):(r>>1);s=0;r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5}while(b>=32);o+=(r&1)?~(r>>1):(r>>1);c.push([a/1e5,o/1e5])}return c}
function vehicleIcon(kind,bearing){
 const emoji=kind==='bus'?'🚌':'🚆',bg=kind==='bus'?'#F2C100':'#785a91',known=Number.isFinite(bearing),angle=known?bearing:0;
 return L.divIcon({className:'transit-vehicle-marker',html:`<div class="transit-map-vehicle" style="background:${bg};transform:rotate(${angle}deg)"><span style="transform:rotate(${-angle}deg)">${emoji}</span>${known?'<span class="transit-map-arrow" aria-hidden="true">▲</span>':''}</div>`,iconSize:[44,44],iconAnchor:[22,22]})
}
function dirName(kind,id){
 const route=routes[kind]?.attributes||{}, n=route.direction_names?.[id], dest=route.direction_destinations?.[id];
 const fallback=kind==='bus'?(id===0?'Inbound':'Outbound'):(id===1?'Inbound':'Outbound');
 const end=dest||(kind==='bus'?(id===0?'Forest Hills':'Walpole'):'');
 return (n||fallback)+(end?' · '+end:'');
}
function directionOrder(kind){const route=routes[kind]?.attributes||{};const names=route.direction_names||[];const i=names.findIndex(x=>/inbound/i.test(x||''));return i===0?[0,1]:i===1?[1,0]:kind==='bus'?[0,1]:[1,0]}
function distance(a,b){
 const rad=Math.PI/180, dLat=(b[0]-a[0])*rad,dLon=(b[1]-a[1])*rad;
 const h=Math.sin(dLat/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(dLon/2)**2;
 return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)));
}
const coords=s=>[s.attributes.latitude,s.attributes.longitude];
const valid=s=>Number.isFinite(s?.attributes?.latitude)&&Number.isFinite(s?.attributes?.longitude);
const localBus=s=>{const [a,b]=coords(s);return a>42.15&&a<42.23&&b>-71.24&&b<-71.15};
const distanceLabel=m=>m<160?Math.round(m*3.28084)+' ft':(m/1609.344).toFixed(2)+' mi';
function formatStopName(name){
 const n=String(name||'').replace(/\b(?:opposite|opp\.?)(?=\s|$)/gi,'across from').replace(/\s*@\s*/g,' at ').replace(/\s+/g,' ').trim();
 return n.replace(/^across from\b/,'Across from');
}
function nearestVehicleStop(kind,v){
 if(!valid(v))return null;
 const list=routeStops[kind].length?routeStops[kind]:stops[kind];
 let best=null,bestDistance=400;
 for(const stop of list){const d=distance(coords(v),coords(stop));if(d<bestDistance){best=stop;bestDistance=d}}
 return best;
}
function locationForPrediction(kind,pred){
 if(kind!=='bus')return '';
 const vehicleId=pred.relationships?.vehicle?.data?.id,tripId=pred.relationships?.trip?.data?.id;
 let v=vehicleId?vehicleReports.bus.get(vehicleId):null;
 if(!vehicleId&&tripId){
  const matches=[...vehicleReports.bus.values()].filter(x=>x.relationships?.trip?.data?.id===tripId);
  if(matches.length===1)v=matches[0];
 }
 const reported=Date.parse(v?.attributes?.updated_at||'');
 if(!v||!Number.isFinite(reported)||Date.now()-reported>180000||reported>Date.now()+30000)return '';
 const near=nearestVehicleStop('bus',v);
 return near?formatStopName(near.attributes.name):'';
}
function nearest(kind,point,limit){return stops[kind].map(s=>({stop:s,distance:distance(point,coords(s))})).sort((a,b)=>a.distance-b.distance).slice(0,limit)}
function highlightStops(kind){
 for(const [id,m] of markers[kind]){
  const active=id===selected[kind],stroke=kind==='bus'?'#003B71':'#785a91';
  m.setStyle({color:active?'#fff':stroke,weight:active?3:2,fillColor:active?'#1266b2':'#fff',fillOpacity:1});
  m.setRadius(active?11:kind==='bus'?5:8);
  if(active)m.bringToFront();
 }
}
function frameSelected(kind){
 const stop=stops[kind].find(s=>s.id===selected[kind]);
 if(!stop)return;
 if(gps)map.fitBounds([gps.point,coords(stop)],{padding:[35,35],maxZoom:17,animate:false});
 else map.setView(coords(stop),Math.max(map.getZoom(),16));
}
function chooseNearby(kind){
 if(!gps||!stops[kind].length)return;
 candidates[kind]=nearest(kind,gps.point,3);
 if(!candidates[kind].some(c=>c.stop.id===selected[kind]))selected[kind]=candidates[kind][0]?.stop.id||null;
 highlightStops(kind);
}
function setView(next,{write=true}={}){
 mode=allowed.includes(next)?next:'all';
 if(write){const u=new URL(location.href);if(mode==='all')u.searchParams.delete('view');else u.searchParams.set('view',mode);history.replaceState(null,'',u)}
 document.querySelectorAll('[data-transit-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.transitView===mode)));
 for(const kind of ['bus','train'])for(const layer of Object.values(layers[kind])){
  const show=mode==='all'||mode===kind;if(show&&!map.hasLayer(layer))layer.addTo(map);if(!show&&map.hasLayer(layer))map.removeLayer(layer);
 }
 el('stationArrivals').hidden=mode==='bus';
 document.querySelectorAll('[data-transit-kind]').forEach(n=>n.hidden=mode!=='all'&&n.dataset.transitKind!==mode);
 renderNearby();
 if(gps)frameSelected(mode==='train'?'train':'bus');
 requestRefresh();
}
function selectStop(kind,id,pan=true){
 const s=stops[kind].find(x=>x.id===id);if(!s)return;
 for(const [other,m] of markers[kind])if(other!==id&&m.isPopupOpen?.())m.closePopup();
 selected[kind]=id;requestVersion++;
 highlightStops(kind);
 if(pan||gps)frameSelected(kind);
 renderNearby();refreshArrivals(kind);
}
function locate(){
 if(!navigator.geolocation){status.textContent='Location is unavailable. Tap any stop on the map instead.';return}
 const button=el('transitLocate');button.disabled=true;status.textContent='Finding your location…';
 const success=p=>{
  const {latitude,longitude,accuracy}=p.coords;gps={point:[latitude,longitude],accuracy};
  gpsLayer.clearLayers();
  L.circle(gps.point,{radius:Math.max(accuracy||0,5),color:'#178747',weight:1,fillColor:'#22a85b',fillOpacity:.12}).addTo(gpsLayer);
  L.circleMarker(gps.point,{pane:'transitGpsDot',radius:7,color:'#fff',weight:2,fillColor:'#178747',fillOpacity:1}).bindTooltip('Your location').addTo(gpsLayer);
  map.setView(gps.point,16);selected={bus:null,train:null};for(const k of ['bus','train'])chooseNearby(k);
  frameSelected(mode==='train'?'train':'bus');
  status.textContent='Location found · accuracy approximately '+distanceLabel(accuracy||0)+'. Choose a stop below.';
  button.disabled=false;requestVersion++;renderNearby();
  for(const k of visibleKinds()){staticData(k);refreshArrivals(k)}
 };
 const failure=e=>{button.disabled=false;status.textContent=(e.code===1?'Location permission was not granted.':'Could not find your location.')+' Tap a stop on the map instead.';};
 // A recent/network-based fix usually arrives much faster than waiting for GPS.
 // Show its accuracy and three choices; retry with high accuracy only if the quick fix fails.
 navigator.geolocation.getCurrentPosition(success,e=>{
  if(e.code===1){failure(e);return}
  status.textContent='Trying GPS for a more precise location…';
  navigator.geolocation.getCurrentPosition(success,failure,{enableHighAccuracy:true,timeout:12000,maximumAge:0});
 },{enableHighAccuracy:false,timeout:4500,maximumAge:60000});
}
function timeOf(x){return Date.parse(x.attributes?.departure_time||x.attributes?.arrival_time||'')}
function times(items){return (items||[]).filter(x=>Number.isFinite(timeOf(x))&&timeOf(x)>=Date.now()-60000&&x.attributes?.schedule_relationship!=='CANCELLED'&&x.attributes?.schedule_relationship!=='SKIPPED').sort((a,b)=>timeOf(a)-timeOf(b))}
function scheduled(kind,ids){
 const key=kind+':'+ids.join(','), cached=scheduleCache.get(key);
 if(cached?.promise)return cached.promise;
 if(cached&&Date.now()-cached.at<120000)return Promise.resolve(cached.data);
 const promise=paged('schedules?filter[route]='+modes[kind]+'&filter[stop]='+encodeURIComponent(ids.join(','))+'&page[limit]=100')
 .then(data=>{scheduleCache.set(key,{at:Date.now(),data});return data})
 .catch(e=>{scheduleCache.delete(key);throw e});
 scheduleCache.set(key,{promise});return promise;
}
function stopMatches(item,id,kind){
 const sid=item.relationships?.stop?.data?.id;
 if(sid===id)return true;
 // Parent station queries may return a platform. Map by the station's child stop IDs when included.
 return kind==='train'&&stops.train.find(s=>s.id===id)?.relationships?.child_stops?.data?.some(x=>x.id===sid);
}
function etaMarkup(ms,live){
 const mins=Math.ceil((ms-Date.now())/60000);
 const clock=new Date(ms).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
 const day=new Date(ms).toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric'});
 const sameDay=new Date(ms).toLocaleDateString('en-US',{timeZone:'America/New_York'})===new Date().toLocaleDateString('en-US',{timeZone:'America/New_York'});
 if(!live)return '<span class="transit-scheduled">Scheduled '+(sameDay?'':esc(day)+' ')+esc(clock)+'</span>';
 if(mins>120)return '<span class="transit-countdown" data-arrival="'+ms+'" data-clock="'+esc((sameDay?'':day+' ')+clock)+'">Est. '+esc((sameDay?'':day+' ')+clock)+'</span>';
 return '<strong class="transit-countdown" data-arrival="'+ms+'" data-clock="'+esc(clock)+'">'+(mins<=0?'Due':mins+' min')+'</strong> <small>Live · '+esc(clock)+'</small>';
}
function liveArrivalMarkup(kind,pred){
 const eta=etaMarkup(timeOf(pred),true), near=locationForPrediction(kind,pred);
 return '<span class="transit-live-arrival">'+eta+(near?'<small class="transit-vehicle-location">Last reported near '+esc(near)+'</small>':'')+'</span>';
}
function arrivalRows(kind,id){
 const state=predictionState[kind];if(!state||!state.ids.includes(id))return '<span class="transit-muted">Loading arrivals…</span>';
 const fresh=Date.now()-state.at<90000;
 return directionOrder(kind).map(dir=>{
 const live=fresh&&state.predOK?times(state.pred).filter(x=>stopMatches(x,id,kind)&&Number(x.attributes.direction_id)===dir).slice(0,2):[];
 const scheduledRows=times(state.sched).filter(x=>stopMatches(x,id,kind)&&Number(x.attributes.direction_id)===dir).slice(0,2);
 const value=live.length?live.map(x=>liveArrivalMarkup(kind,x)).join(''):scheduledRows.length?scheduledRows.map(x=>etaMarkup(timeOf(x),false)).join(' <span aria-hidden="true">·</span> '):state.pending?'Checking live arrivals…':state.predOK&&fresh?'No live prediction': 'Live predictions unavailable';
 return '<div class="transit-arrival-row"><span>'+esc(dirName(kind,dir))+'</span><span>'+value+'</span></div>';
 }).join('');
}
function renderNearby(){
 if(!panel)return;
 for(const kind of ['bus','train']){
  const section=el('nearby-'+kind);section.hidden=mode!=='all'&&mode!==kind;
  const sel=selected[kind], list=candidates[kind].slice();
  if(sel&&!list.some(c=>c.stop.id===sel)){const s=stops[kind].find(x=>x.id===sel);if(s)list.unshift({stop:s,distance:gps?distance(gps.point,coords(s)):null})}
  if(!list.length){section.innerHTML='<p class="transit-muted">'+(gps?'Loading nearby '+(kind==='bus'?'stops':'stations')+'…':'Use My Location or tap a '+(kind==='bus'?'bus stop':'train station')+' on the map.')+'</p>';continue}
  const previousFocus=document.activeElement?.dataset?.stopId;
  section.innerHTML='<h3>'+(kind==='bus'?'34E bus stops':'Commuter rail stations')+'</h3><div class="transit-stop-choices">'+list.map(({stop:s,distance:m})=>'<button class="transit-stop-choice" type="button" data-stop-id="'+esc(s.id)+'" aria-pressed="'+(s.id===sel)+'"><span>'+esc(formatStopName(s.attributes.name))+'</span><small>'+((m===null?'':esc(distanceLabel(m))+' from you · '))+'Stop '+esc(s.id)+'</small></button>').join('')+'</div>'+list.filter(({stop:s})=>s.id===sel).map(({stop:s})=>'<div class="transit-stop-arrivals is-selected"><b>'+esc(formatStopName(s.attributes.name))+'</b>'+arrivalRows(kind,s.id)+'</div>').join('');
  section.querySelectorAll('[data-stop-id]').forEach(b=>{b.addEventListener('click',()=>selectStop(kind,b.dataset.stopId));if(previousFocus===b.dataset.stopId)b.focus({preventScroll:true})});
 }
 const rail=el('stationArrivals');
 if(rail&&!gps&&!selected.train)rail.innerHTML=stops.train.map(s=>'<div class="station-arrivals"><b>'+esc(formatStopName(s.attributes.name))+'</b>'+arrivalRows('train',s.id)+'</div>').join('')||'<p>Loading Norwood stations…</p>';
 else if(rail)rail.innerHTML='';
}
// Public stop metadata only: no device coordinates or location history are stored.
const stopCacheKey=kind=>'norwood-transit-stops-v3-'+kind;
function cachedStops(kind){
 try{const item=JSON.parse(localStorage.getItem(stopCacheKey(kind))||'null');
  return item&&Date.now()-item.at<86400000&&Array.isArray(item.data)?item.data:null;
 }catch{return null}
}
function saveStops(kind,data){try{localStorage.setItem(stopCacheKey(kind),JSON.stringify({at:Date.now(),data}))}catch{}}
function applyStops(kind,data){
 if(stops[kind].length||!data?.length)return;
 routeStops[kind]=data.filter(valid);
 stops[kind]=routeStops[kind].filter(kind==='bus'?localBus:x=>/^(Norwood Central|Norwood Depot|Windsor Gardens)$/i.test(x.attributes.name));
 for(const x of stops[kind]){
  const m=L.circleMarker(coords(x),{radius:kind==='bus'?5:8,color:kind==='bus'?'#003B71':'#785a91',weight:2,fillColor:'#fff',fillOpacity:1}).bindPopup(()=>'<b>'+esc(formatStopName(x.attributes.name))+'</b><br>'+arrivalRows(kind,x.id),{autoPan:false}).on('click',()=>selectStop(kind,x.id,false)).addTo(layers[kind].stops);
  markers[kind].set(x.id,m);if(kind==='train')m.bindTooltip(esc(formatStopName(x.attributes.name)),{permanent:true,direction:'top',className:'station-label',offset:[0,-8]});
 }
 chooseNearby(kind);if(gps&&(mode===kind||(mode==='all'&&kind==='bus')))frameSelected(kind);renderNearby();refreshArrivals(kind);
}
const staticLoading=new Map(), staticDone=new Set();
function staticTask(key,fn){
 if(staticDone.has(key))return;
 if(staticLoading.has(key))return staticLoading.get(key);
 const promise=Promise.resolve().then(fn).then(()=>staticDone.add(key)).catch(()=>{}).finally(()=>staticLoading.delete(key));
 staticLoading.set(key,promise);return promise;
}
function staticData(kind){
 const route=modes[kind];
 // Stop markers and nearby choices do not wait for routes/shapes/vehicles.
 if(!stops[kind].length)applyStops(kind,cachedStops(kind));
 staticTask(kind+'-stops',async()=>{
  if(stops[kind].length)return;
  const r=await staticGet('stops?filter[route]='+route+(kind==='train'?'&include=child_stops':''));
  applyStops(kind,r.data||[]);
  if(stops[kind].length)saveStops(kind,routeStops[kind]);else throw Error('No stops returned');
 });
 staticTask(kind+'-route',async()=>{const r=await staticGet('routes/'+route);routes[kind]=r.data;renderNearby()});
 staticTask(kind+'-shapes',async()=>{
  const r=await staticGet('shapes?filter[route]='+route);
  for(const x of r.data||[])if(x.attributes.polyline)L.polyline(dec(x.attributes.polyline),{color:kind==='bus'?'#003B71':'#785a91',weight:kind==='bus'?5:4,opacity:.7,dashArray:kind==='train'?'8 6':null}).addTo(layers[kind].shapes);
 });
}
async function refreshVehicles(kind){
 const result=await get('vehicles?filter[route]='+modes[kind]);
 const layer=layers[kind].vehicles;layer.clearLayers();
 const vehicles=(result.data||[]).filter(valid);vehicleReports[kind]=new Map(vehicles.map(v=>[v.id,v]));
 for(const v of vehicles){
  const a=v.attributes, dir=dirName(kind,Number(a.direction_id));
  const near=nearestVehicleStop(kind,v);
  const loc=near?'<br>Last reported near '+esc(formatStopName(near.attributes.name)):'';
  L.marker(coords(v),{icon:vehicleIcon(kind,a.bearing)}).bindPopup('<b>'+esc(kind==='bus'?'34E · '+dir:'Franklin/Foxboro · '+dir)+'</b>'+loc+'<br>'+esc(String(a.current_status||'Live vehicle').replaceAll('_',' '))+'<br>Last report: '+esc(new Date(a.updated_at).toLocaleTimeString()) ).addTo(layer);
 }
 renderNearby();
 for(const [id,m] of markers[kind])if(m.isPopupOpen?.()){const stop=stops[kind].find(s=>s.id===id);m.setPopupContent('<b>'+esc(formatStopName(stop?.attributes.name||id))+'</b><br>'+arrivalRows(kind,id))}
 return result.data?.length||0;
}
function idsFor(kind){
 if(selected[kind])return [selected[kind]];
 if(kind==='train'&&!gps)return stops.train.map(s=>s.id).sort();
 return [];
}
function visibleKinds(){return mode==='all'?['bus','train']:[mode]}
function refreshArrivals(kind){
 if(!visibleKinds().includes(kind))return;
 const ids=idsFor(kind);if(!ids.length)return;
 const key=ids.join(','), prior=arrivalRequests.get(kind);
 if(prior?.key===key)return prior.promise;
 const state=predictionState[kind];
 const same=state?.ids.join(',')===key;
 // Keep the last valid arrival rows on screen while the next request is in flight.
 const next={ids,pred:same?state.pred:[],sched:same?state.sched:[],predOK:same?state.predOK:false,at:same?state.at:0,pending:true};
 predictionState[kind]=next;
 const token={key,promise:null};arrivalRequests.set(kind,token);
 const current=()=>predictionState[kind]===next;
 const draw=()=>{if(!current())return;renderNearby();for(const [id,m] of markers[kind])if(m.isPopupOpen?.()){const stop=stops[kind].find(s=>s.id===id);m.setPopupContent('<b>'+esc(formatStopName(stop?.attributes.name||id))+'</b><br>'+arrivalRows(kind,id))}};
 // Predictions render as soon as they arrive; slow schedule fallback never blocks them.
 const live=paged('predictions?filter[route]='+modes[kind]+'&filter[stop]='+encodeURIComponent(key)+'&page[limit]=100')
 .then(pred=>{if(current()){next.pred=pred;next.predOK=true;next.at=Date.now();next.pending=false;draw()}})
 .catch(()=>{if(current()){next.predOK=false;next.pending=false;draw()}});
 scheduled(kind,ids).then(sched=>{if(current()){next.sched=sched;draw()}}).catch(()=>{});
 token.promise=live.finally(()=>{if(arrivalRequests.get(kind)===token)arrivalRequests.delete(kind)});
 return token.promise;
}
async function runRefresh(){
 const kinds=visibleKinds();
 // Start independent data paths immediately; arrival and stop rendering never wait on map overlays.
 for(const k of kinds){staticData(k);refreshArrivals(k)}
 if(running){refreshQueued=true;return}running=true;
 try{
  const results=await Promise.allSettled(kinds.map(refreshVehicles));
  if(kinds.join(',')===visibleKinds().join(',')){
   const counts=results.map((r,i)=>r.status==='fulfilled'?r.value+' '+(kinds[i]==='bus'?'bus(es)':'train(s)'): (kinds[i]==='bus'?'Bus':'Train')+' live connection unavailable');
   el('detailUpdated').textContent=counts.join(' · ')+' · checked '+new Date().toLocaleTimeString();
  }
 }catch(e){el('detailUpdated').textContent='Transit data temporarily unavailable; retrying.'}
 finally{running=false;if(refreshQueued){refreshQueued=false;runRefresh()}}
}
function requestRefresh(){runRefresh()}
function countdown(){document.querySelectorAll('[data-arrival]').forEach(n=>{const m=Math.ceil((Number(n.dataset.arrival)-Date.now())/60000);n.textContent=m< -1?'Refresh pending':m<=0?'Due':m>120?'Est. '+n.dataset.clock:m+' min'})}
document.querySelectorAll('[data-transit-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.transitView)));
el('transitLocate').addEventListener('click',locate);
setView(mode,{write:false});
setInterval(()=>{if(!document.hidden)requestRefresh()},20000);setInterval(countdown,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestRefresh()});
// v0.11.23 — expanded time-sensitive alerts use the same MBTA alert endpoint as the homepage header.
function alertDateTime(value){if(!value)return'';const d=new Date(value);return Number.isNaN(d.getTime())?'':d.toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});}
function alertWindow(periods){const now=Date.now()/1000;const active=(periods||[]).find(p=>(!p.start||p.start<=now)&&(!p.end||p.end>=now))||(periods||[])[0];if(!active)return'';const a=active.start?alertDateTime(active.start*1000):'Now';const b=active.end?alertDateTime(active.end*1000):'until further notice';return `${a} – ${b}`;}
async function updateTransitAlerts(){const panel=document.querySelector('#service-alerts'),box=document.querySelector('#transitAlertDetails'),verified=document.querySelector('#transitAlertVerified');if(!panel||!box)return;try{const r=await fetch('https://api-v3.mbta.com/alerts?filter[route]=34E,CR-Franklin',{cache:'no-store'});if(!r.ok)throw Error(r.status);const j=await r.json(),alerts=j.data||[];if(!alerts.length){panel.hidden=false;box.innerHTML='<p class="transit-alert-empty">No current MBTA service alerts for the 34E or Franklin/Foxboro Line.</p>';verified.textContent='No active alerts · MBTA';const title=panel.querySelector('#service-alerts-title');if(title)title.textContent='Service alerts';return;}box.innerHTML=alerts.map(x=>{const a=x.attributes||{};const title=a.header||a.short_header||a.effect||'MBTA service alert';const desc=a.description||a.service_effect||'';const window=alertWindow(a.active_period);const updated=a.updated_at?alertDateTime(a.updated_at):'';const source=a.url||'https://www.mbta.com/alerts';return `<article class="transit-alert-item"><h3>${esc(title)}</h3>${window?`<p class="alert-window"><b>When:</b> ${esc(window)}</p>`:''}${desc?`<p>${esc(desc)}</p>`:''}<div class="alert-meta">${updated?`Last updated by MBTA ${esc(updated)} · `:''}<a href="${esc(source)}" target="_blank" rel="noopener">View official MBTA alert ↗</a></div></article>`}).join('');verified.textContent=`${alerts.length} active alert${alerts.length===1?'':'s'} · MBTA`;const title=panel.querySelector('#service-alerts-title');if(title)title.textContent=`Service alerts (${alerts.length})`;panel.hidden=false;}catch(e){panel.hidden=false;box.innerHTML='<p class="transit-alert-empty">Live MBTA alert status is temporarily unavailable. <a href="https://www.mbta.com/alerts" target="_blank" rel="noopener">Check MBTA alerts ↗</a></p>';verified.textContent='Status unavailable';const title=panel.querySelector('#service-alerts-title');if(title)title.textContent='Service alerts';}}updateTransitAlerts();setInterval(updateTransitAlerts,60000);




