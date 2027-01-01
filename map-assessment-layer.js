/* Property Cards / Assessments — shared FY2025 address records. Owner-name results are queried on demand from MassGIS. */
(()=>{
 const map=window.norwoodTrailMap;
 let records=window.norwoodAssessmentRecords, pending=null;
 function loadRecords(){
  if(Array.isArray(records))return Promise.resolve(records);
  if(!pending)pending=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='data/assessment-map-records.js?v=20261112-1948';
   script.onload=()=>{if(Array.isArray(window.norwoodAssessmentRecords)){records=window.norwoodAssessmentRecords;resolve(records);}else{script.remove();reject(new Error('Assessment records unavailable'));}};
   script.onerror=()=>{script.remove();reject(new Error('Assessment records could not be loaded'));};document.head.append(script);
  }).catch(err=>{pending=null;throw err;});
  return pending;
 }
 const toggle=document.getElementById('assessmentCardsToggle'),tools=document.getElementById('assessmentMapTools');
 const search=document.getElementById('assessmentMapSearch'),matches=document.getElementById('assessmentMapMatches'),status=document.getElementById('assessmentMapStatus');
 const searchLabel=document.getElementById('assessmentMapSearchLabel'),ownerNote=document.getElementById('assessmentOwnerSearchNote'),ownerScrollHint=document.getElementById('assessmentOwnerScrollHint');
 const modeInputs=[...document.querySelectorAll('input[name="assessmentSearchMode"]')];
 if(!map||!window.L||!toggle||!search||!matches)return;
 const group=L.layerGroup(),minimumZoom=15;
 const ownerEndpoint='https://services1.arcgis.com/hGdibHYSPO59RG1h/ArcGIS/rest/services/Massachusetts_Property_Tax_Parcels/FeatureServer/0/query';
 const maxOwnerRows=100;
 let selected=null,searchMode='address',searchGeneration=0,ownerTimer=null,ownerController=null;
 function officialUrl(pid){return 'https://gis.vgsi.com/norwoodma/Parcel.aspx?pid='+encodeURIComponent(pid)}
 function deedSearchUrl(address){return 'https://www.norfolkresearch.org/ALIS/WW400R.HTM?W9PADR='+encodeURIComponent(address).replace(/%20/g,'+')+'&W9ABR=*ALL&W9TOWN=NRWD&W9FDTA=&W9TDTA=&WSHTNM=WW414R00&WSIQTP=SY14AP&WSKYCD=T&WSWVER=2'}
 function permitSearchUrl(address){return 'https://energovweb.norwoodma.gov/EnerGov_prod/SelfService#/search?m=1&fm=1&ps=10&pn=1&em=true&st='+encodeURIComponent(address)}
 const oldPermitsUrl='https://www.norwoodma.gov/departments/building/building_records_1927_-_1991.php';
 function markerFor(r){
  const marker=L.circleMarker([r[2],r[3]],{radius:6,color:'#003b71',weight:2,fillColor:'#e6b74a',fillOpacity:1,interactive:true});
  const node=document.createElement('div'),name=document.createElement('strong'),links=document.createElement('ul');
  links.style.cssText='margin:4px 0 0;padding-left:18px;line-height:1.25';
  name.textContent=r[0];
  for(const [label,href] of [
   ['Norwood property card',officialUrl(r[1])],
   ['Deed records for this address',deedSearchUrl(r[0])],
   ['Norwood permit records for this address',permitSearchUrl(r[0])],
   ['Older building records (1927–1991)',oldPermitsUrl]
  ]){const li=document.createElement('li'),link=document.createElement('a');link.textContent=label;link.href=href;link.target='_blank';link.rel='noopener noreferrer';li.append(link);links.append(li);}
  const streetLi=document.createElement('li'),street=document.createElement('a');street.textContent='View from street (Mapillary)';street.href='https://www.mapillary.com/app/?lat='+encodeURIComponent(r[2])+'&lng='+encodeURIComponent(r[3])+'&z=17';street.target='_blank';street.rel='noopener noreferrer';street.addEventListener('click',e=>{if(window.norwoodStreetView){e.preventDefault();window.norwoodStreetView(r[2],r[3]);}});streetLi.append(street);links.append(streetLi);
  const googleLi=document.createElement('li'),google=document.createElement('a');google.textContent='Google Street View ↗';google.href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+encodeURIComponent(r[2]+','+r[3]);google.target='_blank';google.rel='noopener noreferrer';googleLi.append(google);links.append(googleLi);
  node.append(name,links);marker.bindPopup(node,{maxHeight:430,maxWidth:380});let devLoaded=false;marker.on('popupopen',()=>{if(devLoaded||!window.norwoodDevelopmentForAddress)return;devLoaded=true;window.norwoodDevelopmentForAddress(node,r,{compact:true}).then(found=>{if(found&&marker.isPopupOpen())marker.getPopup().update();});});
  return marker;
 }
 function render(){
  group.clearLayers();
  if(!toggle.checked||!Array.isArray(records))return;
  if(map.getZoom()<minimumZoom){status.textContent='Zoom in to level '+minimumZoom+' to display assessment markers. '+records.length.toLocaleString()+' records available.';return;}
  const bounds=map.getBounds();let count=0;
  for(const r of records){
   if(!bounds.contains([r[2],r[3]]))continue;
   const marker=markerFor(r).addTo(group);count++;
   if(r===selected)marker.openPopup();
  }
  status.textContent=count.toLocaleString()+' clickable property markers in view; '+records.length.toLocaleString()+' mapped townwide. Select a gold dot for its official property card.';
 }
 function addressKey(value){
  const tokens=String(value||'').toUpperCase().replace(/[^A-Z0-9#]/g,' ').split(/\s+/).filter(Boolean);
  if(tokens[0]==='OFF')tokens.shift();
  const suffix={ST:'STREET',STR:'STREET',RD:'ROAD',AVE:'AVENUE',AV:'AVENUE',LN:'LANE',DR:'DRIVE',CT:'COURT',CIR:'CIRCLE',BLVD:'BOULEVARD',PKWY:'PARKWAY',PL:'PLACE',TER:'TERRACE',TPKE:'TURNPIKE',SQ:'SQUARE',HWY:'HIGHWAY',TRL:'TRAIL',PT:'POINT',XING:'CROSSING'};
  let index=tokens.length-1;
  if(index>0&&/^#?\\d/.test(tokens[index]))index--;
  if(suffix[tokens[index]])tokens[index]=suffix[tokens[index]];
  return tokens.join(' ');
 }
 function recordForAddress(address){
  const key=addressKey(address);
  if(!key)return null;
  const exact=records.find(r=>addressKey(r[0])===key);
  if(exact)return exact;
  const candidates=records.filter(r=>{const candidate=addressKey(r[0]);return candidate.length>=6&&(candidate.includes(key)||key.includes(candidate));});
  return candidates.length===1?candidates[0]:null;
 }
 function selectRecord(r){
  selected=r;searchMode='address';searchLabel.textContent='Find a Norwood address';search.placeholder='Search street address…';ownerNote.hidden=true;
  for(const input of modeInputs)input.checked=input.value==='address';
  search.value=r[0];matches.replaceChildren();if(ownerScrollHint)ownerScrollHint.hidden=true;map.setView([r[2],r[3]],18);render();
 }
 function message(text){
  const note=document.createElement('p');note.textContent=text;note.style.cssText='margin:5px 0;padding:3px 0;font-size:.92em;color:#425466';matches.append(note);
 }
 function updateOwnerScrollHint(){
  if(!ownerScrollHint)return;
  ownerScrollHint.hidden=matches.scrollHeight<=matches.clientHeight+1;
 }
 window.addEventListener('resize',()=>requestAnimationFrame(updateOwnerScrollHint));
 function showOwnerLoading(){
  if(!document.getElementById('ownerSearchMotionStyles')){
   const style=document.createElement('style');style.id='ownerSearchMotionStyles';style.textContent='@keyframes owner-hourglass-turn{to{transform:rotate(180deg)}}@media(prefers-reduced-motion:reduce){.owner-search-hourglass{animation:none!important}}';document.head.append(style);
  }
  const note=document.createElement('p'),icon=document.createElement('span'),label=document.createElement('span');
  note.setAttribute('role','status');note.setAttribute('aria-live','polite');note.style.cssText='display:flex;align-items:center;gap:8px;margin:7px 0;padding:5px 2px;color:#425466';
  icon.className='owner-search-hourglass';icon.textContent='⏳';icon.setAttribute('aria-hidden','true');icon.style.cssText='display:inline-block;font-size:1.25em;animation:owner-hourglass-turn 1s ease-in-out infinite alternate';
  label.textContent='Please be patient while we query the MassGIS assessor records.';note.append(icon,label);matches.append(note);
 }
 function styleResultButton(button){
  button.type='button';button.style.cssText='display:block;width:100%;text-align:left;padding:5px 2px;background:transparent;border:0;cursor:pointer;color:#064f86;font:inherit';
 }
 function renderAddressMatches(q){
  matches.replaceChildren();
  if(q.length<2||!Array.isArray(records)||!toggle.checked)return;
  const found=records.filter(r=>r[0].toUpperCase().includes(q)).slice(0,30);
  for(const r of found){
   const button=document.createElement('button');styleResultButton(button);button.textContent=r[0];
   button.addEventListener('click',()=>selectRecord(r));matches.append(button);
  }
 }
 async function searchOwners(q,token){
  if(ownerController)ownerController.abort();
  const controller=new AbortController();ownerController=controller;
  matches.replaceChildren();if(ownerScrollHint)ownerScrollHint.hidden=true;showOwnerLoading();
  const safe=q.toUpperCase().replace(/[%_]/g,' ').replace(/\s+/g,' ').trim().replace(/'/g,"''");
  const params=new URLSearchParams({
   where:"CITY = 'NORWOOD' AND OWNER1 LIKE '%"+safe+"%'",
   outFields:'OWNER1,SITE_ADDR,FY',
   returnGeometry:'false',
   orderByFields:'OWNER1,SITE_ADDR',
   resultRecordCount:String(maxOwnerRows),
   f:'json'
  });
  try{
   const response=await fetch(ownerEndpoint+'?'+params.toString(),{signal:controller.signal,mode:'cors'});
   if(!response.ok)throw new Error('Owner lookup returned HTTP '+response.status);
   const data=await response.json();
   if(token!==searchGeneration||searchMode!=='owner'||!toggle.checked)return;
   if(data.error)throw new Error(data.error.message||'Owner lookup failed');
   const rows=(data.features||[]).map(feature=>feature.attributes||{}).filter(row=>row.OWNER1&&row.SITE_ADDR);
   matches.replaceChildren();
   if(!rows.length){message('No matching Norwood owner names found.');return;}
   const years=[...new Set(rows.map(row=>String(row.FY||'').trim()).filter(Boolean))];
   if(years.length)message('Owner/address records: FY '+years.join(', ')+' (MassGIS).');
   const byOwner=new Map();
   for(const row of rows){
    const owner=String(row.OWNER1).trim(),address=String(row.SITE_ADDR).trim();
    if(!owner||!address)continue;
    if(!byOwner.has(owner))byOwner.set(owner,new Map());
    byOwner.get(owner).set(address, row.FY);
   }
   for(const [owner,addresses] of byOwner){
    const section=document.createElement('div'),heading=document.createElement('strong'),list=document.createElement('ul');
    section.style.cssText='padding:5px 0 3px;border-bottom:1px solid #e5ebf0';
    heading.textContent=owner;list.style.cssText='margin:2px 0 0;padding-left:20px';
    for(const [address] of addresses){
     const item=document.createElement('li'),button=document.createElement('button');styleResultButton(button);button.textContent=address;
     button.addEventListener('click',()=>{
      const record=recordForAddress(address);
      if(record)selectRecord(record);
      else{searchMode='address';searchLabel.textContent='Find a Norwood address';search.placeholder='Search street address…';ownerNote.hidden=true;for(const input of modeInputs)input.checked=input.value==='address';search.value=address;matches.replaceChildren();message('This address appears in the owner search results but could not be matched to a property marker. Try searching the address directly.');}
     });
     item.append(button);list.append(item);
    }
    section.append(heading,list);matches.append(section);
   }
   if(data.exceededTransferLimit)message('Showing the first '+maxOwnerRows+' matching property records. Add more of the owner name to narrow the results.');
   requestAnimationFrame(()=>{if(token===searchGeneration)updateOwnerScrollHint();});
  }catch(err){
   if(err.name==='AbortError'||token!==searchGeneration)return;
   matches.replaceChildren();message('Owner search is temporarily unavailable. Please try again or search by address.');
  }
 }
 function handleSearch(){
  const token=++searchGeneration;
  if(ownerTimer){clearTimeout(ownerTimer);ownerTimer=null;}
  if(ownerController){ownerController.abort();ownerController=null;}
  matches.replaceChildren();if(ownerScrollHint)ownerScrollHint.hidden=true;
  const q=search.value.trim().toUpperCase().replace(/\s+/g,' ');
  if(searchMode==='address'){renderAddressMatches(q);return;}
  if(q.length<2||!toggle.checked)return;
  ownerTimer=setTimeout(()=>searchOwners(q,token),300);
 }
 function setSearchMode(mode){
  if(mode===searchMode)return;
  searchMode=mode;search.value='';matches.replaceChildren();selected=null;
  searchLabel.textContent=mode==='owner'?'Find a property owner':'Find a Norwood address';
  search.placeholder=mode==='owner'?'Search owner name…':'Search street address…';
  ownerNote.hidden=mode!=='owner';if(ownerScrollHint)ownerScrollHint.hidden=true;
 }
 let generation=0;
 async function toggleLayer(){
  const token=++generation;tools.hidden=!toggle.checked;
  if(!toggle.checked){group.remove();group.clearLayers();matches.replaceChildren();if(ownerScrollHint)ownerScrollHint.hidden=true;selected=null;search.disabled=false;return;}
  status.textContent='Loading property assessment records…';search.disabled=true;
  try{await loadRecords();if(token!==generation||!toggle.checked)return;search.disabled=false;group.addTo(map);render();if(search.value.trim())handleSearch();}
  catch(err){if(token!==generation||!toggle.checked)return;search.disabled=true;status.textContent='Assessment records could not be loaded. Turn the layer off and on to retry.';}
 }
 toggle.addEventListener('change',toggleLayer);
 if(toggle.checked)toggleLayer();
 map.on('moveend zoomend',render);
 search.addEventListener('input',handleSearch);
 for(const input of modeInputs)input.addEventListener('change',()=>{if(input.checked)setSearchMode(input.value);});
})();