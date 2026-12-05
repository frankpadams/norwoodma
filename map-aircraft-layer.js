/* Optional live aircraft positions from the ADSB.lol open ADS-B network. */
(()=>{
'use strict';
const map=window.norwoodTrailMap,L=window.L;
const toggle=document.getElementById('aircraftToggle');
const status=document.getElementById('aircraftStatus');
if(!map||!L||!toggle||!status)return;

const RADIUS_NM=15,DEFAULT_POLL_MS=180000;
const API='aircraft-feed.php';
const aircraftLayer=L.layerGroup();
const sourceCredit='Aircraft data © <a href="https://adsb.lol/docs/open-data/api" target="_blank" rel="noopener">ADSB.lol</a> (ODbL 1.0)';
let timer=null,generation=0,refreshing=false,nextAllowed=0,lastUpdated=null,pollDelayMs=DEFAULT_POLL_MS;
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
 return '<div style="max-height:300px;overflow:auto;min-width:240px">'+
  '<strong>'+esc(String(a.flight||'').trim()||'Aircraft details')+'</strong>'+
  '<p style="margin:5px 0 9px"><a href="'+mapLink+'" target="_blank" rel="noopener">View this aircraft on the ADSB.lol live map ↗</a></p>'+
  '<dl style="margin:0">'+(details||'<dd>Aircraft details are unavailable.</dd>')+'</dl></div>';
}
function aircraftIcon(track){
 const bearing=isNum(track)?Number(track):0;
 const html='<div role="img" aria-label="Aircraft, heading '+Math.round(bearing)+' degrees" style="width:30px;height:30px;display:grid;place-items:center;background:#fff;border:1px solid #315a73;border-radius:50%;box-shadow:0 1px 4px #0005">'+
  '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:22px;height:22px;transform:rotate('+bearing+'deg);fill:#075985"><path d="M12 1.5 15 9.4 22.5 12 15 14.6 12 22.5 9 14.6 1.5 12 9 9.4z"/></svg></div>';
 return L.divIcon({className:'aircraft-div-icon',html,iconSize:[30,30],iconAnchor:[15,15],popupAnchor:[0,-13]});
}
function retryDelay(response){
 const value=response.headers.get('Retry-After');
 if(!value)return 30*60*1000;
 const seconds=Number(value);
 if(Number.isFinite(seconds))return Math.max(60000,seconds*1000);
 const date=Date.parse(value);
 return Number.isFinite(date)?Math.max(60000,date-Date.now()):30*60*1000;
}
async function refresh(token){
 if(refreshing||!toggle.checked||token!==generation)return;
 if(document.visibilityState==='hidden')return;
 if(Date.now()<nextAllowed){
  pollDelayMs=Math.max(60000,nextAllowed-Date.now());
  status.textContent='ADSB.lol has temporarily rate-limited this browser. The layer will retry at '+timeLabel(nextAllowed)+'.';
  return;
 }
 refreshing=true;
 status.textContent='Loading aircraft reported near Norwood…';
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await fetch(API,{signal:controller.signal,cache:'no-store'});
  if(response.status===429){
   pollDelayMs=retryDelay(response);
   nextAllowed=Date.now()+pollDelayMs;
   status.textContent='The shared free ADSB.lol request limit was reached. The layer will retry at '+timeLabel(nextAllowed)+'.';
   return;
  }
  if(!response.ok)throw new Error('HTTP '+response.status);
  const suggestedDelay=Number(response.headers.get('X-Aircraft-Refresh-After'));
  if(Number.isFinite(suggestedDelay)&&suggestedDelay>0)pollDelayMs=Math.max(60000,suggestedDelay*1000);
  const data=await response.json();
  if(token!==generation||!toggle.checked)return;
  const received=Array.isArray(data.ac)?data.ac:[];
  const visible=received.filter(a=>isNum(a.lat)&&isNum(a.lon)&&
    Number(a.lat)>=-90&&Number(a.lat)<=90&&Number(a.lon)>=-180&&Number(a.lon)<=180&&
    (!isNum(a.seen_pos)||Number(a.seen_pos)<=180));
  aircraftLayer.clearLayers();
  visible.forEach(a=>{
   const marker=L.marker([Number(a.lat),Number(a.lon)],{icon:aircraftIcon(a.track),title:String(a.flight||a.hex||'Aircraft position').trim()})
    .bindPopup(aircraftPopup(a));
   aircraftLayer.addLayer(marker);
  });
  lastUpdated=Date.now();
  status.textContent=visible.length
   ?visible.length+' aircraft position(s) within 15 nautical miles · updated '+timeLabel(lastUpdated)+'.'
   :'No current/recently reported aircraft positions within 15 nautical miles · updated '+timeLabel(lastUpdated)+'.';
 }catch(error){
  if(token===generation&&toggle.checked){
   pollDelayMs=Math.max(pollDelayMs,300000);
   status.textContent=lastUpdated
    ?'Aircraft refresh is temporarily unavailable; showing the last reported positions from '+timeLabel(lastUpdated)+'.'
    :'Aircraft positions are temporarily unavailable. The layer will retry in three minutes.';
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
  aircraftLayer.clearLayers();
  map.removeLayer(aircraftLayer);
  map.attributionControl?.removeAttribution(sourceCredit);
  status.textContent='Live aircraft layer is off. Positions load only while this layer is on.';
  return;
 }
 aircraftLayer.addTo(map);
 map.attributionControl?.addAttribution(sourceCredit);
 await refresh(token);
 if(toggle.checked&&token===generation)schedulePoll(token,pollDelayMs);
});
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&toggle.checked)poll();
});
status.textContent='Aircraft positions refresh faster during busy daytime periods and more slowly overnight or when few are reported. This is not a flight schedule.';
})();