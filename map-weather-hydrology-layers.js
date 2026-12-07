(()=>{
'use strict';
const map=window.norwoodTrailMap,L=window.L;
if(!map||!L)return;
const radarToggle=document.getElementById('weatherRadarToggle'),radarStatus=document.getElementById('weatherRadarStatus'),radarLegend=document.getElementById('weatherRadarLegend');
if(radarToggle&&radarStatus&&radarLegend){
 const pane=map.createPane('norwoodWeatherRadar');pane.style.zIndex='380';pane.style.pointerEvents='none';
 const radar=L.tileLayer.wms('https://opengeo.ncep.noaa.gov/geoserver/conus/conus_bref_qcd/wms',{
  layers:'conus_bref_qcd',format:'image/png',transparent:true,version:'1.1.1',opacity:.58,pane:'norwoodWeatherRadar',
  attribution:'Radar © <a href="https://www.weather.gov/">NOAA/NWS</a>'
 });
 let timer;
 radar.on('tileerror',()=>{radarStatus.textContent='NOAA radar tiles are temporarily unavailable.';});
 function refresh(){if(document.hidden||!radarToggle.checked)return;radar.setParams({refresh:Math.floor(Date.now()/60000)});}
 function update(){clearInterval(timer);radarStatus.hidden=!radarToggle.checked;radarLegend.hidden=!radarToggle.checked;if(!radarToggle.checked){radar.remove();radarStatus.textContent='NOAA/NWS quality-controlled composite radar. Updates about every 5 minutes.';return;}radarStatus.textContent='NOAA/NWS composite radar enabled; the source updates about every 5 minutes.';radar.addTo(map);timer=setInterval(refresh,5*60*1000);}
 radarToggle.addEventListener('change',update);document.addEventListener('visibilitychange',refresh);update();
}
const gaugeToggle=document.getElementById('usgsGaugeToggle'),gaugeStatus=document.getElementById('usgsGaugeStatus');
if(gaugeToggle&&gaugeStatus){
 const stations=[
  {id:'USGS-01105000',label:'Neponset River at Norwood',lat:42.1775987,lng:-71.2008863,url:'https://waterdata.usgs.gov/monitoring-location/USGS-01105000/'},
  {id:'USGS-01105554',label:'Neponset River at Greenlodge Street near Canton',lat:42.2092655,lng:-71.1458851,url:'https://waterdata.usgs.gov/monitoring-location/USGS-01105554/'}
 ];
 const gaugeLayer=L.layerGroup();let lastLoaded=0,timer,loading=false;
 const localTime=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?'time unavailable':d.toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});};
 const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
 function popup(station,records){
  const box=document.createElement('div');box.append(node('strong',station.label));
  const relevant=records.filter(r=>r.properties?.monitoring_location_id===station.id);
  for(const code of ['00065','00060']){
   const row=relevant.filter(r=>r.properties?.parameter_code===code).sort((a,b)=>Date.parse(b.properties?.time||0)-Date.parse(a.properties?.time||0))[0];
   const prop=row?.properties;if(!prop){box.append(node('p',code==='00065'?'Gage height: no recent reading available':'Streamflow: no recent reading available'));continue;}
   const label=code==='00065'?'Gage height':'Streamflow';
   box.append(node('p',label+': '+prop.value+' '+(prop.unit_of_measure||(code==='00065'?'ft':'ft³/s'))));
   box.append(node('small','Measured '+localTime(prop.time)+(prop.approval_status==='Provisional'?' · provisional':' · approved')));
  }
  box.append(node('p','Gage height is measured from this station’s own reference datum; values differ between stations.'));
  const link=node('a','Open USGS station details ↗');link.href=station.url;link.target='_blank';link.rel='noopener';box.append(link);return box;
 }
 async function load(){
  if(loading||!gaugeToggle.checked||Date.now()-lastLoaded<15*60*1000)return;loading=true;
  gaugeStatus.textContent='Loading current USGS stream-gauge readings…';
  try{
   const p=new URLSearchParams({monitoring_location_id:stations.map(s=>s.id).join(','),parameter_code:'00065,00060',f:'json',limit:'100'});
   const response=await fetch('https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?'+p,{headers:{Accept:'application/geo+json, application/json'},cache:'no-store',signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw new Error('USGS unavailable');const data=await response.json();const features=Array.isArray(data.features)?data.features:[];
   gaugeLayer.clearLayers();let stale=0;
   for(const station of stations){
    const records=features.filter(r=>r.properties?.monitoring_location_id===station.id);
    const newest=Math.max(0,...records.map(r=>Date.parse(r.properties?.time||0)).filter(Number.isFinite));
    if(!newest||Date.now()-newest>60*60*1000)stale++;
    const marker=L.circleMarker([station.lat,station.lng],{radius:9,color:'#fff',weight:2,fillColor:'#087c91',fillOpacity:1});
    marker.bindPopup(popup(station,features),{maxWidth:300});marker.addTo(gaugeLayer);
   }
   lastLoaded=Date.now();if(gaugeToggle.checked)gaugeLayer.addTo(map);
   gaugeStatus.textContent=stale?'Showing USGS gauge stations. '+stale+' station'+(stale===1?' has':'s have')+' no reading from the past hour; check the timestamp in its popup.':'Showing current USGS readings at the Norwood and Greenlodge stations. Each gauge is a separate river measurement.';
  }catch{gaugeStatus.textContent='USGS stream-gauge readings are temporarily unavailable. The station links remain available through Layer Information.';}
  finally{loading=false;}
 }
 function update(){clearInterval(timer);if(!gaugeToggle.checked){map.removeLayer(gaugeLayer);gaugeStatus.hidden=true;gaugeStatus.textContent='Gauge readings are station-specific; gage heights use different reference points and should not be compared directly between stations.';return;}gaugeStatus.hidden=false;load();timer=setInterval(load,60000);}
 gaugeToggle.addEventListener('change',update);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&gaugeToggle.checked&&Date.now()-lastLoaded>=15*60*1000)load();});update();
}
})();