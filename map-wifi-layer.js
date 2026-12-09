/* Visitor-accessible Wi-Fi locations from maintained local sources and OpenStreetMap. */
(()=>{
 'use strict';
 const map=window.norwoodTrailMap,L=window.L;
 const toggle=document.getElementById('wifiHotspotsToggle'),status=document.getElementById('wifiHotspotsStatus');
 if(!map||!L||!toggle||!status)return;
 const bbox='42.14,-71.26,42.23,-71.15';
 const endpoints=['https://overpass.private.coffee/api/interpreter','https://ovp.dresel.systems/api-na/interpreter','https://overpass-api.de/api/interpreter'];
 const query='[out:json][timeout:20];(nwr["internet_access"~"^(wlan|yes|terminal|wired;wlan)$"]('+bbox+');nwr["wifi"~"^(yes|free)$"]('+bbox+'););out center;';
 const verified=[
  {name:'Morrill Memorial Library',address:'33 Walpole Street',lat:42.191339,lon:-71.203851,label:'Free public Wi-Fi',color:'#087f5b',kind:'public library',source:'https://norwoodlibrary.org/mmlservices/technology/',note:'Library technology services include Wi-Fi access and Wi-Fi printing.'},
  {name:'Central Chrysler Dodge Jeep Ram Fiat of Norwood',address:'56 Boston Providence Highway',lat:42.209594,lon:-71.183143,label:'Free customer Wi-Fi',color:'#2769a7',kind:'auto dealership',source:'https://www.centralchryslerjeepdodge.net/service-department/',note:'The official service-department page lists free Wi-Fi among dealership amenities.'},
  {name:'Central GMC of Norwood',address:'70 Boston Providence Highway',lat:42.208931,lon:-71.183618,label:'Customer Wi-Fi reported',color:'#637380',kind:'auto dealership',source:'https://www.carfax.com/Reviews-Central-Buick-GMC-Of-Norwood-Norwood-MA_P85YVFGM51_p4',note:'Central Saab is no longer operating at this address; the current Central GMC dealership has a public report of free customer Wi-Fi. Confirm availability with the dealership.'},
  {name:"McDonald’s — Broadway",address:'32 Broadway',lat:42.192705,lon:-71.198697,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.mcdonalds.com/us/en-us/location/ma/norwood/32-broadway/1273.html',note:'The official restaurant page lists Wi-Fi as an amenity.'},
  {name:"McDonald’s — Providence Highway",address:'31 Providence Highway',lat:42.212388,lon:-71.183167,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.mcdonalds.com/us/en-us/location/ma/norwood/31-providence-hwy/7076.html',note:'The official restaurant page lists Wi-Fi as an amenity.'},
  {name:"McDonald’s — Route 1",address:'1600 Providence Highway',lat:42.158917,lon:-71.200844,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.mcdonalds.com/us/en-us/location/MA/NORWOOD/1600-PROVIDENCE-HWY/4396.html',note:'The official restaurant page lists Wi-Fi as an amenity.'},
  {name:'Starbucks — Providence Highway',address:'1000 Providence Highway',lat:42.177805,lon:-71.191188,label:'Free customer Wi-Fi',color:'#2769a7',kind:'coffee shop',source:'https://www.starbucks.com/store-locator/store/12538',note:'Starbucks offers Wi-Fi at participating stores; this is the Norwood Route 1 location.'},
  {name:'Norwood Space Center',address:'83 Morse Street',lat:42.172276,lon:-71.204929,label:'Visitor Wi-Fi reported',color:'#637380',kind:'coworking and retail campus',source:'https://norwoodspacecenter.com/',note:'The campus advertises free Wi-Fi, including its outdoor courtyard. Ask the host or on-site business about access.'},
  {name:'Atrius Health — Norwood',address:'1177 Providence Highway',lat:42.173189,lon:-71.194845,label:'Patient and visitor Wi-Fi',color:'#637380',kind:'medical center',source:'https://www.atriushealth.org/locations/norwood',note:'Wi-Fi has been locally confirmed; access is for patients and visitors.'},
  {name:'FedEx Office Print & Ship Center',address:'1325 Providence Highway',lat:42.167893,lon:-71.197817,label:'Free public Wi-Fi',color:'#087f5b',kind:'print and shipping center',source:'https://local.fedex.com/en-us/ma/norwood/office-0579',note:'The official location page lists free AT&T Wi-Fi access.'},
  {name:'SideDoor Cafe',address:'7 Vernon Street',lat:42.193309,lon:-71.201705,label:'Free customer Wi-Fi',color:'#2769a7',kind:'coffee shop',source:'https://www.localbean.com/shop/sidedoor-cafe-norwood-massachusetts',note:'A current coffee-shop listing reports free Wi-Fi. Confirm availability with the café.'},
  {name:'SPoT!',address:'56 Cottage Street East',lat:42.193648,lon:-71.199824,label:'Free customer Wi-Fi',color:'#2769a7',kind:'coffee shop',source:'https://www.localbean.com/shop/spot-norwood-massachusetts',note:'A current coffee-shop listing reports free Wi-Fi. Confirm availability with the café.'},
  {name:'Mizuya Asian Cuisine',address:'663 Washington Street',lat:42.193352,lon:-71.201638,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.tripadvisor.com/Restaurant_Review-g41748-d23288637-Reviews-Mizuya_Japanese_Restaurant-Norwood_Massachusetts.html',note:'A current public listing reports free Wi-Fi. Confirm availability with the restaurant.'},
  {name:'Dunkin’ — Nahatan Street',address:'141 Nahatan Street',lat:42.192834,lon:-71.195991,label:'Customer Wi-Fi reported',color:'#637380',kind:'coffee shop',source:'https://www.iexitapp.com/business/Dunkin%27%20Donuts/21502?esmid=6005',note:'A current location listing reports Wi-Fi. Confirm availability with the store.'},
  {name:'Dunkin’ — Providence Highway',address:'940 Providence Highway',lat:42.180188,lon:-71.189474,label:'Customer Wi-Fi reported',color:'#637380',kind:'coffee shop',source:'https://www.menupix.com/massachusetts/restaurants/2104763/Dunkin-Donuts-Norwood-MA',note:'A current local listing reports Wi-Fi. Confirm availability with the store.'},
  {name:'Staples Coworking',address:'991 Providence Highway',lat:42.178255,lon:-71.192318,label:'Paid coworking Wi-Fi',color:'#b36912',kind:'coworking space',source:'https://www.staplescoworking.com/norwood-ma/',note:'High-speed secure Wi-Fi is included with paid coworking access; day passes are available.'},
  {name:'Cafe Venice',address:'1088 Washington Street',lat:42.179349,lon:-71.204989,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.tripadvisor.com/Restaurant_Review-g41748-d591080-Reviews-Cafe_Venice-Norwood_Massachusetts.html',note:'A current public listing reports free Wi-Fi. Confirm availability with the restaurant.'},
  {name:'Bubbles Up Laundromat',address:'50 Central Street',lat:42.192783,lon:-71.200589,label:'Free customer Wi-Fi',color:'#2769a7',kind:'laundromat',source:'https://laundryarchive.com/laundromats/ma/norwood/664/bubbles-up-laundromat',note:'A current laundromat listing says complimentary Wi-Fi is available for customers while they wait.'},
  {name:'Cafe K Streets',address:'685 Washington Street',lat:42.192813,lon:-71.201843,label:'Customer Wi-Fi reported',color:'#637380',kind:'coffee shop',source:'https://maps.roadtrippers.com/us/norwood-ma/food-drink/cafe-k-streets-norwood-ma--0',note:'A current public listing reports Wi-Fi. Confirm availability with the café.'},
  {name:'Lewis’ Restaurant & Grille',address:'92 Central Street',lat:42.193347,lon:-71.200286,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.tripadvisor.com/Restaurant_Review-g41748-d392990-Reviews-Lewis_Restaurant_Grille-Norwood_Massachusetts.html',note:'A current public listing reports free Wi-Fi. Confirm availability with the restaurant.'},
  {name:'Sky Restaurant',address:'1369 Boston-Providence Turnpike',lat:42.166749,lon:-71.199028,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.allbiz.com/business/sky-restaurant_1v',note:'A current public listing reports free Wi-Fi. Confirm availability with the restaurant.'},
  {name:'Chipotle Mexican Grill',address:'1415 Boston Providence Highway',lat:42.164470,lon:-71.199632,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.yellowpages.com/norwood-ma/mip/chipotle-mexican-grill-15973047',note:'A current location listing reports free Wi-Fi. Confirm availability with the restaurant.'},
  {name:'One Bistro',address:'1125 Boston-Providence Turnpike',lat:42.175641,lon:-71.194332,label:'Free customer Wi-Fi',color:'#2769a7',kind:'restaurant',source:'https://www.tripadvisor.com/Restaurant_Review-g41748-d594155-Reviews-One_Bistro-Norwood_Massachusetts.html',note:'A current public listing reports free Wi-Fi at this restaurant. Confirm availability with the restaurant.'}
 ];
 let layer,loading=false;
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
 const marker=(coords,item)=>{
  const body='<strong>'+esc(item.name)+'</strong><p><strong>'+esc(item.label)+'</strong><br>'+esc(item.kind)+(item.address?'<br>'+esc(item.address):'')+'</p><small>'+esc(item.note||'Access, passwords and purchase requirements can change. Confirm with the location before relying on it.')+'</small>'+(item.source?'<br><a href="'+esc(item.source)+'" target="_blank" rel="noopener">Location information ↗</a>':'');
  return L.circleMarker(coords,{radius:8,color:'#fff',weight:2,fillColor:item.color,fillOpacity:.95}).bindPopup(body).bindTooltip(item.name);
 };
 const nearbyVerified=coords=>verified.some(place=>Math.hypot((place.lat-coords[0])*111000,(place.lon-coords[1])*82000)<45);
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
 function addVerified(){
  verified.forEach(place=>marker([place.lat,place.lon],place).addTo(layer));
  return verified.length;
 }
 function addOpenStreetMap(elements){
  let count=0;
  for(const element of elements){
   const coords=point(element),tags=element.tags||{};
   if(!coords||nearbyVerified(coords))continue;
   const kind=tags.amenity||tags.shop||tags.tourism||tags.office||'location',info=access(tags);
   marker(coords,{name:tags.name||'Mapped Wi-Fi location',label:info.label,color:info.color,kind,source:'https://www.openstreetmap.org/edit?editor=id&'+element.type+'='+encodeURIComponent(element.id)}).addTo(layer);
   count++;
  }
  return count;
 }
 async function update(){
  if(!toggle.checked){layer?.remove();return;}
  if(layer){layer.addTo(map);return;}
  if(loading)return;
  loading=true;status.textContent='Loading verified Norwood and OpenStreetMap Wi-Fi locations…';
  layer=L.layerGroup();
  const verifiedCount=addVerified();
  try{
   const osmCount=addOpenStreetMap(await fetchPlaces());
   layer.addTo(map);
   status.textContent='Wi-Fi locations loaded.';
  }catch(error){
   layer.addTo(map);
   status.textContent='Wi-Fi locations loaded; OpenStreetMap locations are temporarily unavailable.';
   console.warn('Norwood Wi-Fi layer',error);
  }finally{loading=false;}
 }
 toggle.addEventListener('change',update);
})();
