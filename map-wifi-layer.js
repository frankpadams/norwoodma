/* Visitor-accessible Wi-Fi locations from OpenStreetMap. */
(()=>{
 'use strict';
 const map=window.norwoodTrailMap, L=window.L;
 const toggle=document.getElementById('wifiHotspotsToggle'),status=document.getElementById('wifiHotspotsStatus');
 if(!map||!L||!toggle||!status)return;
 const bbox='42.14,-71.26,42.23,-71.15';
 const endpoints=['https://overpass.private.coffee/api/interpreter','https://ovp.dresel.systems/api-na/interpreter','https://overpass-api.de/api/interpreter'];
 const query='[out:json][timeout:20];(nwr["internet_access"~"^(wlan|yes|terminal|wired;wlan)$"]('+bbox+');nwr["wifi"~"^(yes|free)$"]('+bbox+'););out center;';
 let layer,loaded=false,loading=false;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const point=e=>{
  if(e.type==='node'&&Number.isFinite(e.lat)&&Number.isFinite(e.lon))return [e.lat,e.lon];
  if(e.center&&Number.isFinite(e.center.lat)&&Number.isFinite(e.center.lon))return [e.center.lat,e.center.lon];
  return null;
 };
 const access=t=>{
  const fee=String(t['internet_access:fee']||'').toLowerCase();
  if(fee==='no'||String(t.wifi||'').toLowerCase()==='free')return {label:'Free public Wi-Fi',color:'#087f5b'};
  if(fee==='customers')return {label:'Customer Wi-Fi',color:'#2769a7'};
  if(fee==='yes')return {label:'Wi-Fi may require payment',color:'#b36912'};
  return {label:'Visitor Wi-Fi reported',color:'#637380'};
 };
 async function fetchPlaces(){
  let last;
  for(const endpoint of endpoints){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
   try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:new URLSearchParams({data:query}),signal:controller.signal});
    clearTimeout(timer);
    if(!response.ok)throw Error('OpenStreetMap query returned '+response.status);
    const data=await response.json();
    if(!Array.isArray(data.elements))throw Error('Unexpected OpenStreetMap response');
    return data.elements;
   }catch(error){clearTimeout(timer);last=error;}
  }
  throw last||Error('OpenStreetMap data unavailable');
 }
 function build(elements){
  layer=L.layerGroup(); let count=0;
  for(const element of elements){
   const coords=point(element),tags=element.tags||{};
   if(!coords)continue;
   const kind=tags.amenity||tags.shop||tags.tourism||tags.office||'location';
   const info=access(tags);
   const osm='https://www.openstreetmap.org/edit?editor=id&'+element.type+'='+encodeURIComponent(element.id);
   const body='<strong>'+esc(tags.name||'Mapped Wi-Fi location')+'</strong><p><strong>'+info.label+'</strong><br>'+esc(kind)+'</p><small>Access, passwords and purchase requirements can change. Confirm with the location before relying on it.</small><br><a href="'+osm+'" target="_blank" rel="noopener">Suggest a correction in OpenStreetMap ↗</a>';
   L.circleMarker(coords,{radius:8,color:'#fff',weight:2,fillColor:info.color,fillOpacity:.95}).bindPopup(body).bindTooltip(tags.name||info.label).addTo(layer);
   count++;
  }
  return count;
 }
 async function update(){
  if(!toggle.checked){layer?.remove();return;}
  if(layer){layer.addTo(map);return;}
  if(loading)return;
  loading=true;status.textContent='Loading visitor-accessible Wi-Fi locations from OpenStreetMap…';
  try{
   const count=build(await fetchPlaces());
   loaded=true;layer.addTo(map);
   status.textContent=count+' mapped Wi-Fi location'+(count===1?'':'s')+'. Green: free public; blue: customer Wi-Fi; gold: payment may be required. Coverage is community-contributed and incomplete.';
  }catch(error){
   toggle.checked=false;
   status.textContent='Wi-Fi locations are temporarily unavailable from OpenStreetMap. Please try again later.';
   console.warn('Norwood Wi-Fi layer',error);
  }finally{loading=false;}
 }
 toggle.addEventListener('change',update);
})();