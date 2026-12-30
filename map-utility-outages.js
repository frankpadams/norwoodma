(function(){
'use strict';
const home=document.getElementById('heyNorwoodOutageNotice');
const banner=document.getElementById('norwoodOutageBanner');
const toggle=document.getElementById('norwoodNativeOutagesToggle');
const status=document.getElementById('norwoodNativeOutagesStatus');
const map=window.norwoodTrailMap;
const mapReady=Boolean(toggle&&status&&map&&window.L);
if(!home&&!mapReady)return;
const source='https://norwood-outage-feed.frankpadams.workers.dev/outages';
const fallback='/data/norwood-utility-outages.geojson';
const panel=document.getElementById('utilityOutages');
const mapLink=new URLSearchParams(location.search).get('outages')==='1';
let layer=null;
if(mapReady){
layer=L.geoJSON(null,{
 pointToLayer:(feature,latlng)=>L.circleMarker(latlng,{radius:9,color:'#8d2b19',weight:2,fillColor:'#ed633f',fillOpacity:.8}),
 style:()=>({color:'#c44b2c',weight:2,fillColor:'#e97048',fillOpacity:.23}),
 onEachFeature:(feature,item)=>{
 const p=feature.properties||{}, el=document.createElement('div');
 const heading=document.createElement('strong');heading.textContent=p.title||'Utility service interruption';el.append(heading);
 for(const [label,key] of [['Provider','provider'],['Service','service'],['Customers affected','customers_affected'],['Reported','reported_at'],['Estimated restoration','estimated_restoration'],['Last updated','updated_at']]){
 if(p[key]===undefined||p[key]===null||p[key]==='')continue;
 const line=document.createElement('p');line.style.margin='4px 0';line.textContent=label+': '+p[key];el.append(line);
 }
 if(p.source_url&&/^https:\/\//i.test(p.source_url)){const a=document.createElement('a');a.href=p.source_url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Official outage details';el.append(a);}
 item.bindPopup(el);
 }
});

 toggle.checked=true;
 if(mapLink&&panel)panel.open=true;
 map.addLayer(layer);
 toggle.addEventListener('change',()=>{
  if(toggle.checked){map.addLayer(layer);showMapStatus();refresh();}
  else{map.removeLayer(layer);status.textContent='Outage markers off. Outage monitoring continues.';}
  updateBanner();
 });
}
const enableButton=banner?.querySelector('button');
if(mapReady&&enableButton)enableButton.addEventListener('click',()=>{toggle.checked=true;if(panel)panel.open=true;toggle.dispatchEvent(new Event('change'));});
let lastFeatures=[], lastUpdated=null, knownActive=false, feedState='waiting', busy=false;
function validFeatures(features,now){
 return features.filter(f=>f&&f.geometry&&f.properties&&(!f.properties.expires_at||Date.parse(f.properties.expires_at)>now));
}
function activeText(){
 return feedState==='current'?'Power outage reported in Norwood':'Last reported power outage in Norwood — current status unconfirmed';
}
function updateBanner(){
 if(!banner)return;
 banner.hidden=!lastFeatures.length;
 const label=banner.querySelector('strong');
 if(label)label.textContent=activeText();
 const detail=banner.querySelector('[data-outage-detail]');
 if(detail)detail.textContent=feedState==='current'?(toggle?.checked?' — View affected areas on the map.':' — Enable the outage layer to view affected areas.'):' — The outage feed is unavailable or stale; check Norwood Light for current information.';
 if(enableButton)enableButton.hidden=Boolean(toggle?.checked);
}
function render(){
 const active=lastFeatures.length>0;
 if(home){
  home.hidden=!active;
  const label=home.querySelector('strong');
  if(label)label.textContent='Power outage reported';
  home.title=feedState==='current'?'':'Last reported outage; see the map for current status.';
 }
 updateBanner();
 if(mapReady){
  if(active&&!knownActive&&toggle.checked&&panel)panel.open=true;
  layer.clearLayers();
  if(active)layer.addData({type:'FeatureCollection',features:lastFeatures});
  showMapStatus();
 }
 knownActive=active;
}
function showMapStatus(){
 if(!mapReady||!toggle.checked)return;
 if(feedState==='waiting'){status.textContent='Checking Norwood Light outage data…';return;}
 if(feedState!=='current'){status.textContent=lastFeatures.length?'Showing last reported outage locations; current status is unconfirmed. Check Norwood Light directly.':'Live outage data unavailable or stale. Check Norwood Light directly; outage status is unknown.';return;}
 const time=new Date(lastUpdated).toLocaleTimeString();
 status.textContent=lastFeatures.length?'Power outage locations shown. Updated '+time+'.':'No mapped power outages reported in the latest provider feed. Updated '+time+'.';
}
function isCurrent(data,now){
 const meta=data.metadata||{},age=now-Date.parse(meta.updated_at);
 return meta.status==='connected'&&Number.isFinite(age)&&age>=-120000&&age<30*60000;
}
async function getSnapshot(url){
 const response=await fetch(url+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Outage feed unavailable');
 const data=await response.json();
 if(data.type!=='FeatureCollection'||!Array.isArray(data.features))throw Error('Invalid outage data');
 return data;
}
async function refresh(){
 if(busy)return;
 busy=true;
 try{
  let primary=null,backup=null,now=Date.now();
  try{primary=await getSnapshot(source);}catch(e){}
  if(!primary||!isCurrent(primary,Date.now())){
   try{backup=await getSnapshot(fallback);}catch(e){}
  }
  now=Date.now();
  const candidates=[primary,backup].filter(Boolean).filter(data=>Number.isFinite(Date.parse(data.metadata?.updated_at))).sort((a,b)=>Date.parse(b.metadata.updated_at)-Date.parse(a.metadata.updated_at));
  const data=candidates.find(d=>isCurrent(d,now))||candidates[0];
  if(data&&isCurrent(data,now)&&(!lastUpdated||Date.parse(data.metadata.updated_at)>=lastUpdated)){
   lastFeatures=validFeatures(data.features,now);lastUpdated=Date.parse(data.metadata.updated_at);feedState='current';
  }else if(lastUpdated&&now-lastUpdated<30*60000&&feedState==='current'){
   // Keep a recently verified snapshot if the request briefly fails.
  }else{
   if(data&&(!lastUpdated||Date.parse(data.metadata.updated_at)>=lastUpdated)){
    const features=validFeatures(data.features,now);
    if(features.length){lastFeatures=features;lastUpdated=Date.parse(data.metadata.updated_at);}
   }
   feedState='unavailable';
  }
 }catch(e){feedState='unavailable';}
 finally{busy=false;render();}
}
showMapStatus();refresh();setInterval(refresh,60000);
})();
