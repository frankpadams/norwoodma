(()=>{
'use strict';
const map=window.norwoodTrailMap;
const L=window.L;
const toggle=document.getElementById('ebirdToggle');
const status=document.getElementById('ebirdMapStatus');
if(!map||!L||!toggle||!status)return;

const FEED='https://norwood-ebird-feed.frankpadams.workers.dev/recent';
const REFRESH_MS=15*60*1000;
const cluster=L.markerClusterGroup
  ? L.markerClusterGroup({maxClusterRadius:42,showCoverageOnHover:false,spiderfyOnMaxZoom:true})
  : L.layerGroup();
let timer=null,controller=null,lastLoaded=0,loading=false;

const el=(tag,text)=>{
 const node=document.createElement(tag);
 node.textContent=text;
 return node;
};
const timeLabel=value=>{
 const date=new Date(value);
 return Number.isNaN(date.getTime())?'Date unavailable':date.toLocaleString('en-US',{
  timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'
 });
};
function popupFor(item){
 const box=document.createElement('div');
 const title=el('strong',item.commonName||'Bird observation');
 box.append(title);
 if(item.scientificName)box.append(el('div',item.scientificName));
 box.append(el('div','Observed '+timeLabel(item.observedAt)));
 if(Number.isFinite(item.count))box.append(el('div',item.count===1?'1 bird reported':item.count+' birds reported'));
 if(item.locationName)box.append(el('div',item.locationName));
 if(item.checklistId){
  const link=el('a','View eBird checklist ↗');
  link.href='https://ebird.org/checklist/'+encodeURIComponent(item.checklistId);
  link.target='_blank';
  link.rel='noopener';
  box.append(link);
 }
 return box;
}
async function load(){
 if(loading||document.hidden||!toggle.checked)return;
 loading=true;
 controller?.abort();
 controller=new AbortController();
 status.textContent='Loading recent bird observations…';
 try{
  const response=await fetch(FEED,{
   headers:{Accept:'application/json'},
   cache:'no-store',
   signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])
  });
  if(!response.ok)throw new Error('Feed unavailable');
  const data=await response.json();
  if(!Array.isArray(data.observations))throw new Error('Invalid feed');
  cluster.clearLayers();
  for(const item of data.observations){
   if(!Number.isFinite(item.lat)||!Number.isFinite(item.lng))continue;
   const marker=L.circleMarker([item.lat,item.lng],{
    radius:7,color:'#fff',weight:2,fillColor:'#24734e',fillOpacity:1
   });
   marker.bindPopup(popupFor(item),{maxWidth:260});
   cluster.addLayer(marker);
  }
  if(toggle.checked)cluster.addTo(map);
  lastLoaded=Date.now();
  const fetched=data.fetchedAt?timeLabel(data.fetchedAt):timeLabel(lastLoaded);
  status.textContent=data.observations.length
   ? data.observations.length+' recent public observations within 10 miles. Source: eBird. Updated '+fetched+'.'
   : 'No recent public observations were returned for the Norwood area. Source: eBird. Updated '+fetched+'.';
 }catch(error){
  if(!controller?.signal.aborted){
   status.textContent='Bird sightings are temporarily unavailable. Please try again later.';
  }
 }finally{
  loading=false;
 }
}
function update(){
 clearInterval(timer);
 controller?.abort();
 if(!toggle.checked){
  map.removeLayer(cluster);
  status.hidden=true;
  status.textContent='Recent public bird observations from eBird. Sensitive species locations are withheld by eBird; sightings do not guarantee a bird is still present.';
  return;
 }
 status.hidden=false;
 status.textContent='Loading recent bird observations…';
 load();
 timer=setInterval(()=>{
  if(Date.now()-lastLoaded>=REFRESH_MS)load();
 },60000);
}
toggle.addEventListener('change',update);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&toggle.checked&&Date.now()-lastLoaded>=REFRESH_MS)load();});
update();
})();