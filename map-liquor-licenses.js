/* Massachusetts ABCC active retail licenses; Norwood only. Coordinates geocoded on demand. */
(()=>{'use strict';
const toggle=document.getElementById('liquorLicensesToggle');
const map=window.norwoodTrailMap;
if(!toggle||!map||!window.L)return;
const group=L.layerGroup();
const cacheKey='norwood-liquor-geocode-v1';
let cache={};
try{cache=JSON.parse(localStorage.getItem(cacheKey)||'{}')}catch{}
let records=[],sourceChecked='',loaded=false,loading=false;
const legend=document.createElement('div');
legend.className='map-layer-status';
legend.style.margin='6px 0';
legend.hidden=true;
toggle.closest('label').insertAdjacentElement('afterend',legend);
function escapeHTML(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function sourceDateLabel(value){
 const date=new Date(value+'T12:00:00');
 return Number.isNaN(date.getTime())?value:date.toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'});
}
async function locate(address){
 const key=address.toLowerCase();
 if(cache[key])return cache[key];
 const url='https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&maxLocations=1&outFields=Match_addr,Addr_type&countryCode=USA&searchExtent=-71.27,42.14,-71.12,42.25&singleLine='+encodeURIComponent(address+', Norwood, MA 02062');
 try{
  const response=await fetch(url);
  if(!response.ok)return null;
  const data=await response.json(),candidate=data.candidates?.[0];
  if(!candidate||candidate.score<75)return null;
  const point=[candidate.location.y,candidate.location.x];
  if(point[0]<42.14||point[0]>42.25||point[1]<-71.27||point[1]>-71.12)return null;
  cache[key]=point;
  localStorage.setItem(cacheKey,JSON.stringify(cache));
  return point;
 }catch{return null}
}
async function load(){
 if(loaded||loading)return;
 loading=true;
 legend.textContent='Loading active Norwood liquor licenses…';
 try{
  const response=await fetch(new URL('data/liquor-licenses.json',window.location.href),{cache:'no-store'});
  if(!response.ok)throw new Error('License list unavailable');
  const data=await response.json();
  if(!Array.isArray(data.licenses)||data.licenses.length<30||!data.source_checked)throw new Error('License list could not be verified');
  records=data.licenses;
  sourceChecked=data.source_checked;
  const onCount=records.filter(record=>record[3]==='on').length;
  const offCount=records.filter(record=>record[3]==='off').length;
  const checked=sourceDateLabel(sourceChecked);
  legend.innerHTML='<span style="color:#2563eb">●</span> On-premises ('+onCount+') &nbsp; <span style="color:#e67e22">●</span> Off-premises ('+offCount+')<br><small>Source: <a href="https://www.mass.gov/info-details/abcc-active-licenses" target="_blank" rel="noopener">Massachusetts ABCC active retail licenses</a>; checked '+escapeHTML(checked)+'. Marker positions are approximate; no violation history included.</small>';
  let index=0;
  await Promise.all(Array.from({length:5},async()=>{
   while(index<records.length){
    const [name,address,license,type]=records[index++];
    const point=await locate(address);
    if(!point)continue;
    const color=type==='on'?'#2563eb':'#e67e22';
    const marker=L.circleMarker(point,{radius:7,color:'#fff',weight:1.5,fillColor:color,fillOpacity:.95});
    marker.bindPopup('<strong>'+escapeHTML(name)+'</strong><br>'+escapeHTML(address)+'<br><b>'+(type==='on'?'On-premises':'Off-premises')+'</b><br>License: '+escapeHTML(license)+'<br><a href="https://elicensing21.mass.gov/CitizenAccess/GeneralProperty/PropertyLookUp.aspx?TabName=APO&isLicensee=Y" target="_blank" rel="noopener">Look up license with Massachusetts ABCC</a><br><small>Enter license number '+escapeHTML(license)+' in the official search. State active-license list checked '+escapeHTML(checked)+'; verify current status with ABCC.</small>');
    marker.addTo(group);
   }
  }));
  loaded=true;
 }catch{
  legend.textContent='Liquor-license locations are temporarily unavailable. Turn the layer off and on again to retry.';
 }finally{loading=false}
}
toggle.addEventListener('change',()=>{
 legend.hidden=!toggle.checked;
 if(toggle.checked){group.addTo(map);load()}
 else map.removeLayer(group);
});
})();