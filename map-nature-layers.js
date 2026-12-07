(()=>{
'use strict';
const map=window.norwoodTrailMap,L=window.L;
const checks=[...document.querySelectorAll('[data-inat-taxon]')];
const status=document.getElementById('inatStatus');
if(!map||!L||!checks.length||!status)return;
const CENTER={lat:42.1945,lng:-71.1995};
const RADIUS_KM=16.1,MAX_RESULTS=100,REFRESH_MS=30*60*1000;
const palette={Plantae:'#2c7a4b',Fungi:'#7d4e9b',Aves:'#24734e',Actinopterygii:'#147d8c',Amphibia:'#458b3c',Reptilia:'#996515',Mammalia:'#a44848',Insecta:'#c87916',Arachnida:'#7557a5',Mollusca:'#4171a1'};
const layers=new Map(),lastLoaded=new Map(),loading=new Set();
let lastRequest=0;
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
const localDate=d=>new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'short',day:'numeric'}).format(d);
function popupFor(obs){
 const box=document.createElement('div');
 const taxon=obs.taxon||{};
 box.append(el('strong',taxon.preferred_common_name||taxon.name||'Nature observation'));
 if(taxon.preferred_common_name&&taxon.name)box.append(el('div',taxon.name));
 box.append(el('div','Observed '+(obs.observed_on?localDate(new Date(obs.observed_on+'T12:00:00')):'date unavailable')));
 box.append(el('div',obs.quality_grade==='research'?'Research grade':'Identification in progress'));
 if(obs.place_guess)box.append(el('div',obs.place_guess));
 if(obs.geoprivacy==='obscured'||obs.positional_accuracy>1000)box.append(el('div','Location may be approximate'));
 const a=el('a','View observation on iNaturalist ↗');a.href=obs.uri||('https://www.inaturalist.org/observations/'+obs.id);a.target='_blank';a.rel='noopener';box.append(a);
 return box;
}
async function fetchCategory(taxon){
 const now=Date.now();if(now-(lastLoaded.get(taxon)||0)<REFRESH_MS)return;
 if(loading.has(taxon))return;
 loading.add(taxon);
 try{
  const delay=Math.max(0,1100-(Date.now()-lastRequest));if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
  const d1=new Date();d1.setFullYear(d1.getFullYear()-5);
  const params=new URLSearchParams({lat:String(CENTER.lat),lng:String(CENTER.lng),radius:String(RADIUS_KM),iconic_taxa:taxon,per_page:String(MAX_RESULTS),order_by:'observed_on',order:'desc',d1:d1.toISOString().slice(0,10),geo:'true'});
  lastRequest=Date.now();
  const response=await fetch('https://api.inaturalist.org/v1/observations?'+params,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error('iNaturalist unavailable');
  const data=await response.json();
  if(!Array.isArray(data.results))throw new Error('Invalid iNaturalist response');
  const group=layers.get(taxon)||L.markerClusterGroup?.({maxClusterRadius:40,showCoverageOnHover:false,spiderfyOnMaxZoom:true})||L.layerGroup();
  group.clearLayers();
  for(const obs of data.results){
   const lat=Number(obs.geojson?.coordinates?.[1]??obs.latitude),lng=Number(obs.geojson?.coordinates?.[0]??obs.longitude);
   if(!Number.isFinite(lat)||!Number.isFinite(lng))continue;
   const marker=L.circleMarker([lat,lng],{radius:7,color:'#fff',weight:1.5,fillColor:palette[taxon]||'#357',fillOpacity:.95});
   marker.bindPopup(popupFor(obs),{maxWidth:280});group.addLayer(marker);
  }
  layers.set(taxon,group);lastLoaded.set(taxon,Date.now());
  if(checks.some(c=>c.checked&&c.dataset.inatTaxon===taxon))group.addTo(map);
  status.textContent=data.results.length?taxonLabel(taxon)+': '+data.results.length+' public observations in the past five years (latest '+MAX_RESULTS+' shown).':'No public '+taxonLabel(taxon).toLowerCase()+' observations found within 10 miles in the past five years.';
 }catch{status.textContent='iNaturalist observations are temporarily unavailable. Try again later.';}
 finally{loading.delete(taxon);}
}
function taxonLabel(taxon){return checks.find(c=>c.dataset.inatTaxon===taxon)?.parentElement?.querySelector('span')?.textContent||taxon;}
function update(check){const taxon=check.dataset.inatTaxon;let group=layers.get(taxon);if(check.checked){status.textContent='Loading public '+taxonLabel(taxon).toLowerCase()+' observations…';if(group)group.addTo(map);fetchCategory(taxon);}else if(group){map.removeLayer(group);}}
for(const check of checks)check.addEventListener('change',()=>update(check));
})();