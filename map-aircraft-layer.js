/* Optional live aircraft positions from the ADSB.lol open ADS-B network. */
(()=>{
'use strict';
const map=window.norwoodTrailMap,L=window.L;
const toggle=document.getElementById('aircraftToggle');
const status=document.getElementById('aircraftStatus');
if(!map||!L||!toggle||!status)return;

const NEARBY_RADIUS_NM=15,DEFAULT_POLL_MS=60000,MIN_POLL_MS=60000;
const NORWOOD_CENTER=L.latLng(42.1945,-71.1990);
const API='https://norwood-aircraft-feed.frankpadams.workers.dev/aircraft';
const DETAILS_API='https://norwood-aircraft-feed.frankpadams.workers.dev/details';
const aircraftPane=map.createPane('norwoodAircraftMarkers');
aircraftPane.style.zIndex='640';
aircraftPane.style.pointerEvents='auto';
const aircraftLayer=L.markerClusterGroup({maxClusterRadius:42,showCoverageOnHover:false,spiderfyOnMaxZoom:true,clusterPane:'norwoodAircraftMarkers'});
const sourceCredit='Aircraft data © <a href="https://adsb.lol/docs/open-data/api" target="_blank" rel="noopener">ADSB.lol</a> (ODbL 1.0)';
let timer=null,generation=0,refreshing=false,nextAllowed=0,lastUpdated=null,pollDelayMs=DEFAULT_POLL_MS;
let savedMapView=null,regionalModeActive=false;
let expiryTimer=null;
const markerExpiries=new Map();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const timeLabel=d=>new Date(d).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit',second:'2-digit'});
const isNum=n=>n!==null&&n!==undefined&&n!==''&&Number.isFinite(Number(n));
const numberLabel=(n,digits=0)=>isNum(n)?Number(n).toLocaleString('en-US',{maximumFractionDigits:digits}):'';
function altitudeLabel(a){
 const altitude=a.alt_baro==='ground'?'On the ground':isNum(a.alt_baro)?numberLabel(a.alt_baro)+' ft (barometric)':isNum(a.alt_geom)?numberLabel(a.alt_geom)+' ft (geometric)':'Unavailable';
 return altitude;
}
const aircraftFieldLabels={
 hex:'ICAO address',
 type:'Position source',
 flight:'Callsign',
 t:'Aircraft type code',
 r:'Registration',
 dbFlags:'Database flags',
 seen:'Report age',
 seen_pos:'Position age',
 lat:'Latitude',
 lon:'Longitude',
 baro_rate:'Vertical rate (barometric)',
 geom_rate:'Vertical rate (geometric)',
 squawk:'Transponder code',
 emergency:'Emergency status',
 spi:'Special position identification',
 gs:'Ground speed',
 track:'Track',
 baro_altitude:'Altitude (barometric)',
 alt_baro:'Altitude (barometric)',
 alt_geom:'Altitude (geometric)',
 category:'Emitter category',
 nav_altitude_mcp:'Selected altitude (MCP)',
 nav_altitude_fms:'Selected altitude (FMS)',
 nav_heading:'Selected heading',
 nav_modes:'Autopilot modes',
 mag_heading:'Magnetic heading',
 true_heading:'True heading',
 wd:'Wind direction',
 ws:'Wind speed',
 oat:'Outside air temperature',
 tat:'Total air temperature',
 messages:'Messages received',
 rssi:'Signal strength',
 nic:'Navigation integrity category',
 nac_p:'Position accuracy category',
 nac_v:'Velocity accuracy category',
 sil:'Surveillance integrity level',
 sil_type:'Integrity level type',
 gva:'Geometric vertical accuracy',
 sda:'System design assurance',
 version:'ADS-B version',
 mlat:'MLAT-derived fields',
 tisb:'TIS-B-derived fields'
};
function aircraftFieldLabel(key){
 return aircraftFieldLabels[key]||key.replace(/_/g,' ').replace(/\\b[a-z]/g,letter=>letter.toUpperCase());
}
function aircraftFieldValue(key,value){
 if(value===null||value===undefined||value==='')return '';
 if(Array.isArray(value))value=value.join(', ');
 else if(typeof value==='object')value=JSON.stringify(value);
 if(typeof value==='boolean')value=value?'Yes':'No';
 if(key==='alt_baro'&&value==='ground')return 'On the ground';
 if(['lat','lon'].includes(key)&&isNum(value))return Number(value).toFixed(5)+'°';
 if(['alt_baro','alt_geom','baro_altitude','nav_altitude_mcp','nav_altitude_fms'].includes(key)&&isNum(value))return numberLabel(value)+' ft';
 if(key==='gs'&&isNum(value))return numberLabel(value,1)+' kt';
 if(['track','nav_heading','mag_heading','true_heading','wd'].includes(key)&&isNum(value))return numberLabel(value,1)+'°';
 if(['baro_rate','geom_rate','ws'].includes(key)&&isNum(value))return numberLabel(value)+' '+(key==='ws'?'kt':'ft/min');
 if(['seen','seen_pos'].includes(key)&&isNum(value))return numberLabel(value,1)+' seconds ago';
 if(key==='rssi'&&isNum(value))return numberLabel(value,1)+' dBFS';
 return String(value);
}
function aircraftPopup(a){
 const hex=String(a.hex||'').trim().toUpperCase();
 const mapLink=hex?'https://globe.adsb.lol/?icao='+encodeURIComponent(hex):'https://globe.adsb.lol/';
 const details=Object.entries(a)
  .filter(([,value])=>value!==null&&value!==undefined&&value!=='')
  .map(([key,value])=>'<div style="display:grid;grid-template-columns:minmax(120px,auto) 1fr;gap:8px;padding:3px 0;border-bottom:1px solid #e5edf1"><dt style="font-weight:750">'+esc(aircraftFieldLabel(key))+'</dt><dd style="margin:0;overflow-wrap:anywhere">'+esc(aircraftFieldValue(key,value))+'</dd></div>')
  .join('');
 return '<div style="max-height:340px;overflow:auto;min-width:240px">'+
  '<strong>'+esc(String(a.flight||'').trim()||'Aircraft details')+'</strong>'+
  '<p style="margin:5px 0 9px"><a href="'+mapLink+'" target="_blank" rel="noopener">View this aircraft on the ADSB.lol live map ↗</a></p>'+
  '<div data-aircraft-enrichment style="margin:0 0 9px;padding:8px;border-radius:6px;background:#f2f6f8;font-size:.8rem">Looking up airline, aircraft model, and likely route…</div>'+
  '<dl style="margin:0">'+(details||'<dd>Aircraft details are unavailable.</dd>')+'</dl></div>';
}
function airportLabel(airport){
 if(!airport)return '';
 const city=airport.municipality||airport.location||'';
 const code=airport.iata_code||airport.icao_code||'';
 const name=airport.name||'Airport';
 return [city,code,name].filter(Boolean).join(' · ');
}
function loadAircraftEnrichment(marker,a){
 marker.on('popupopen',async event=>{
  const box=event.popup.getElement()?.querySelector('[data-aircraft-enrichment]');
  if(!box||box.dataset.loaded)return;
  box.dataset.loaded='true';
  const params=new URLSearchParams({hex:String(a.hex||'').trim(),callsign:String(a.flight||'').trim()});
  try{
   const response=await fetch(DETAILS_API+'?'+params,{cache:'force-cache',signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw new Error('Lookup unavailable');
   const data=await response.json();
   const aircraft=data.aircraft,route=data.route;
   const model=aircraft?[aircraft.manufacturer,aircraft.type].filter(Boolean).join(' '):'';
   const airline=route?.airline?.name||route?.airline?.icao||route?.airline?.iata||'';
   const origin=airportLabel(route?.origin),destination=airportLabel(route?.destination);
   const rows=[];
   if(airline)rows.push('<div><strong>Airline:</strong> '+esc(airline)+'</div>');
   if(model)rows.push('<div><strong>Aircraft model:</strong> '+esc(model)+'</div>');
   if(aircraft?.registered_owner)rows.push('<div><strong>Registered operator:</strong> '+esc(aircraft.registered_owner)+'</div>');
   if(origin&&destination){
    rows.push('<div style="margin-top:4px"><strong>Likely route:</strong><br>'+esc(origin)+' → '+esc(destination)+'</div>');
    rows.push('<small>Route is matched by callsign and may not reflect this aircraft’s actual trip.</small>');
   }else if(!airline){
    rows.push('<div>Airline and route details are not available for this callsign.</div>');
   }else{
    rows.push('<div>Origin or destination is not available.</div>');
   }
   rows.push('<small>Aircraft identification and route data via <a href="https://www.adsbdb.com/" target="_blank" rel="noopener">ADSBDB</a>.</small>');
   if(box.isConnected)box.innerHTML=rows.join('');
  }catch{
   if(box.isConnected)box.textContent='Airline, aircraft model, and route details are unavailable right now.';
  }
 });
}
function aircraftIcon(track){
 const bearing=isNum(track)?Number(track):0;
 const html='<div role="img" aria-label="Aircraft, heading '+Math.round(bearing)+' degrees" style="width:36px;height:36px;display:grid;place-items:center;background:#ffd43b;border:2px solid #003b71;border-radius:50%;box-shadow:0 2px 7px #0009">'+
  '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:25px;height:25px;transform:rotate('+bearing+'deg);fill:#003b71"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg></div>';
 return L.divIcon({className:'aircraft-div-icon',html,iconSize:[36,36],iconAnchor:[18,18],popupAnchor:[0,-16]});
}
function retryDelay(response){
 const value=response.headers.get('Retry-After');
 if(!value)return 30*60*1000;
 const seconds=Number(value);
 if(Number.isFinite(seconds))return Math.max(60000,seconds*1000);
 const date=Date.parse(value);
 return Number.isFinite(date)?Math.max(60000,date-Date.now()):30*60*1000;
}
function clearPositions(){
 if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}
 markerExpiries.clear();
 aircraftLayer.clearLayers();
}
function expirePositions(){
 if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}
 if(!toggle.checked)return;
 const now=Date.now();
 let removed=0,next=Infinity;
 for(const [marker,deadline] of markerExpiries){
  if(deadline<=now){
   aircraftLayer.removeLayer(marker);
   markerExpiries.delete(marker);
   removed++;
  }else next=Math.min(next,deadline);
 }
 if(removed){
  // Expiry is entirely local, even if the next shared refresh is hours away.
  status.textContent=(markerExpiries.size?markerExpiries.size+' recent aircraft position(s) remain.':'No recent aircraft positions remain.')+' Older positions hidden; waiting for the next shared feed refresh.';
 }
 if(Number.isFinite(next))expiryTimer=setTimeout(expirePositions,Math.max(1,next-now));
}
async function refresh(token){
 if(refreshing||!toggle.checked||token!==generation)return;
 if(document.visibilityState==='hidden')return;
 if(Date.now()<nextAllowed){
  pollDelayMs=Math.max(MIN_POLL_MS,nextAllowed-Date.now());
  status.textContent='The shared aircraft feed is temporarily rate-limited. The layer will retry at '+timeLabel(nextAllowed)+'.';
  return;
 }
 refreshing=true;
 status.textContent='Loading aircraft reported near Norwood…';
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await fetch(API,{signal:controller.signal,cache:'no-store'});
  if(token!==generation||!toggle.checked)return;
  if(response.status===429){
   pollDelayMs=retryDelay(response);
   nextAllowed=Date.now()+pollDelayMs;
   status.textContent='The shared free ADSB.lol request limit was reached. The layer will retry at '+timeLabel(nextAllowed)+'.';
   return;
  }
  const suggestedDelay=Number(response.headers.get('X-Aircraft-Refresh-After'));
  if(Number.isFinite(suggestedDelay)&&suggestedDelay>0)pollDelayMs=Math.max(MIN_POLL_MS,suggestedDelay*1000);
  else pollDelayMs=DEFAULT_POLL_MS;
  if(!response.ok)throw new Error('HTTP '+response.status);
  const data=await response.json();
  if(token!==generation||!toggle.checked)return;
  const rawTime=Number(data.now||data.ctime||response.headers.get('X-Aircraft-Snapshot-Received'));
  const sourceTime=Number.isFinite(rawTime)&&rawTime>0?(rawTime<1e12?rawTime*1000:rawTime):0;
  const sourceAge=sourceTime?Math.max(0,(Date.now()-sourceTime)/1000):Infinity;
  const feedState=response.headers.get('X-Aircraft-State')||'ok';
  const received=Array.isArray(data.ac)?data.ac:[];
  const positionDeadline=a=>sourceTime+180000-Math.max(0,isNum(a.seen_pos)?Number(a.seen_pos):0)*1000;
  const visible=received.filter(a=>isNum(a.lat)&&isNum(a.lon)&&
    Number(a.lat)>=-90&&Number(a.lat)<=90&&Number(a.lon)>=-180&&Number(a.lon)<=180&&
    sourceTime>0&&positionDeadline(a)>Date.now());
  const nearby=visible.some(a=>NORWOOD_CENTER.distanceTo([Number(a.lat),Number(a.lon)])<=NEARBY_RADIUS_NM*1852);
  if(nearby&&!regionalModeActive){
   regionalModeActive=true;
   const closest=visible
    .map(a=>({aircraft:a,distance:NORWOOD_CENTER.distanceTo([Number(a.lat),Number(a.lon)])}))
    .filter(item=>item.distance<=NEARBY_RADIUS_NM*1852)
    .sort((a,b)=>a.distance-b.distance)[0];
   if(closest){
    const bounds=L.latLngBounds([
     [NORWOOD_CENTER.lat,NORWOOD_CENTER.lng],
     [Number(closest.aircraft.lat),Number(closest.aircraft.lon)]
    ]);
    map.fitBounds(bounds.pad(0.45),{padding:[48,48],maxZoom:10});
   }
  }
  clearPositions();
  if(regionalModeActive){
   visible.forEach(a=>{
    const marker=L.marker([Number(a.lat),Number(a.lon)],{pane:'norwoodAircraftMarkers',icon:aircraftIcon(a.track),title:String(a.flight||a.hex||'Aircraft position').trim()})
     .bindPopup(aircraftPopup(a));
    loadAircraftEnrichment(marker,a);
    aircraftLayer.addLayer(marker);
    markerExpiries.set(marker,positionDeadline(a));
   });
  }
  lastUpdated=sourceTime||null;
  const ageLabel=Number.isFinite(sourceAge)?(sourceAge<60?Math.floor(sourceAge)+' sec':Math.floor(sourceAge/60)+' min')+' old':'unknown age';
  const pace=' · shared feed · '+Math.round(pollDelayMs/60000)+' min refresh';
  if(feedState==='quota-paused'||feedState==='backoff'){
   status.textContent=(feedState==='quota-paused'?'Daily free aircraft-data allowance reached.':'Aircraft source temporarily paused.')+' '+(visible.length?'Showing '+visible.length+' recent positions.':'Older positions hidden.')+' Next refresh attempt '+timeLabel(Date.now()+pollDelayMs)+'.';
  }else if(!Number.isFinite(sourceAge)||sourceAge>180){
   status.textContent='Aircraft snapshot is '+ageLabel+'; older positions are hidden. Waiting for a fresh report.';
  }else status.textContent=(regionalModeActive
   ?visible.length+' current/recent aircraft position(s) in the regional view'
   :'No aircraft reported within 15 nautical miles of Norwood')+' · snapshot '+ageLabel+pace+'.';
  expirePositions();
 }catch(error){
  if(token===generation&&toggle.checked){
   pollDelayMs=Math.max(pollDelayMs,MIN_POLL_MS);
   expirePositions();
   status.textContent=markerExpiries.size&&lastUpdated
    ?'Aircraft refresh unavailable; showing recent positions from '+timeLabel(lastUpdated)+'.'
    :'Aircraft positions are temporarily unavailable. The shared feed will retry.';
   console.warn('Live aircraft map layer failed',error);
  }
 }finally{
  clearTimeout(timeout);
  refreshing=false;
  if(toggle.checked&&token!==generation)refresh(generation);
 }
}
function stopTimer(){
 if(timer){clearTimeout(timer);timer=null}
}
function schedulePoll(token,delay=pollDelayMs){
 stopTimer();
 timer=setTimeout(()=>{
  timer=null;
  if(!toggle.checked||token!==generation)return;
  refresh(token).finally(()=>{if(toggle.checked&&token===generation)schedulePoll(token,pollDelayMs)});
 },Math.max(1000,delay));
}
function poll(){
 if(!toggle.checked)return;
 const token=generation;
 stopTimer();
 refresh(token).finally(()=>{if(toggle.checked&&token===generation)schedulePoll(token,pollDelayMs)});
}
toggle.addEventListener('change',async()=>{
 generation++;
 const token=generation;
 nextAllowed=0;
 stopTimer();
 if(!toggle.checked){
  clearPositions();
  lastUpdated=null;
  map.removeLayer(aircraftLayer);
  map.attributionControl?.removeAttribution(sourceCredit);
  regionalModeActive=false;
  if(savedMapView){map.setView(savedMapView.center,savedMapView.zoom);savedMapView=null;}
  status.textContent='Live aircraft layer is off. Positions load only while this layer is on.';
  return;
 }
 savedMapView={center:map.getCenter(),zoom:map.getZoom()};
 regionalModeActive=false;
 aircraftLayer.addTo(map);
 map.attributionControl?.addAttribution(sourceCredit);
 await refresh(token);
 if(toggle.checked&&token===generation)schedulePoll(token,pollDelayMs);
});
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&toggle.checked){expirePositions();poll();}
});
status.textContent='When a current aircraft is reported near Norwood, the map shows recent aircraft positions across the wider region. Receiver coverage may be incomplete; this is not a flight schedule.';
})();