(()=>{'use strict';
const map=window.norwoodTrailMap,L=window.L,legend=document.getElementById('regionalTransportationLegend');
if(!map||!L||!legend)return;
const definitions=[
  {
    "id": "bikeRoutesToggle",
    "label": "Bicycle routes & trails",
    "color": "#16803d",
    "symbol": "━",
    "url": "https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/Bike_Trails/FeatureServer/0",
    "source": "MassGIS / MassDOT bicycle trails",
    "sourceLink": "https://www.mass.gov/info-details/massgis-data-bicycle-trails",
    "where": "1=1",
    "fields": "LOCAL_NAME,ALT_NAME,FAC_TYPE_NAME,SURFACE_TYPE,OBJECTID",
    "title": [
      "LOCAL_NAME",
      "ALT_NAME"
    ],
    "rows": [
      [
        "Facility type",
        "FAC_TYPE_NAME"
      ],
      [
        "Surface",
        "SURFACE_TYPE"
      ]
    ],
    "note": "Mapped bicycle facilities and shared-use paths in the surrounding region. Not a complete network of bike lanes or a guarantee of suitable cycling conditions."
  },
  {
    "id": "parkRideToggle",
    "label": "Park & ride lots",
    "color": "#245aa1",
    "symbol": "P",
    "url": "https://gis.massdot.state.ma.us/arcgis/rest/services/Multimodal/ParkandRideLots/FeatureServer/0",
    "source": "MassDOT park and ride lots",
    "where": "1=1",
    "fields": "Municipali,Address,Lot_Owner,Lot_Operat,Total_Spac,Total_Hand,Lights,Bus_Servic,RTA_Route_,OBJECTID",
    "title": [
      "Address",
      "Municipali"
    ],
    "rows": [
      [
        "Town",
        "Municipali"
      ],
      [
        "Operator",
        "Lot_Operat"
      ],
      [
        "Total spaces",
        "Total_Spac"
      ],
      [
        "Accessible spaces",
        "Total_Hand"
      ],
      [
        "Lighting",
        "Lights"
      ],
      [
        "Bus service",
        "Bus_Servic"
      ],
      [
        "Transit route",
        "RTA_Route_"
      ]
    ],
    "note": "Inventory locations and reported capacity; not live parking availability."
  },
  {
    "id": "restAreasToggle",
    "label": "Highway rest areas",
    "color": "#0e7490",
    "symbol": "R",
    "url": "https://gis.massdot.state.ma.us/arcgis/rest/services/Roads/RestAreas/MapServer/0",
    "source": "MassDOT rest areas",
    "where": "1=1",
    "fields": "FacilityName,FacilityType,STATUS,LOCATION,TOWN,F__of_Total_Parking__ALL_VEHICL,F__of_TRUCK_Parking_Spaces,OBJECTID",
    "title": [
      "FacilityName",
      "LOCATION"
    ],
    "rows": [
      [
        "Type",
        "FacilityType"
      ],
      [
        "Road",
        "LOCATION"
      ],
      [
        "Town",
        "TOWN"
      ],
      [
        "Reported status",
        "STATUS"
      ],
      [
        "Parking",
        "F__of_Total_Parking__ALL_VEHICL"
      ],
      [
        "Truck parking",
        "F__of_TRUCK_Parking_Spaces"
      ]
    ],
    "note": "Inventory, reported status and parking capacity, not live occupancy or a confirmation of current operating hours."
  },
  {
    "id": "mileMarkersToggle",
    "label": "Highway mile markers",
    "color": "#475569",
    "symbol": "M",
    "url": "https://gis.massdot.state.ma.us/arcgis/rest/services/Assets/Mileposts/FeatureServer/0",
    "source": "MassDOT mileposts",
    "where": "Signed = 1 AND To_Date IS NULL",
    "fields": "Milepoint_Route,Mile_Point,OBJECTID",
    "title": [
      "Milepoint_Route"
    ],
    "rows": [
      [
        "Mile marker",
        "Mile_Point"
      ]
    ],
    "note": "Signed highway mileposts in MassDOT inventory. Use roadway signs to confirm location."
  },
  {
    "id": "bridgeRestrictionsToggle",
    "label": "Posted bridge restrictions",
    "color": "#b91c1c",
    "symbol": "!",
    "url": "https://gis.massdot.state.ma.us/arcgis/rest/services/Roads/Bridges/FeatureServer/0",
    "source": "MassDOT bridge inventory",
    "where": "posted <> 'Open' AND posted IS NOT NULL",
    "fields": "bridgeDepartmentNumber,bridgeName,facilityCarried,featureIntersected,town,posted,OBJECTID",
    "title": [
      "bridgeName",
      "facilityCarried"
    ],
    "rows": [
      [
        "Town",
        "town"
      ],
      [
        "Road carried",
        "facilityCarried"
      ],
      [
        "Crosses",
        "featureIntersected"
      ],
      [
        "Reported posting",
        "posted"
      ],
      [
        "Bridge ID",
        "bridgeDepartmentNumber"
      ]
    ],
    "note": "Bridge inventory posting status only, not a truck routing or legal clearance tool. Obey current signs. Use MassDOT Truck Check for route height and restrictions.",
    "extraLink": "https://truckcheck.mass.gov/height",
    "extraLabel": "Official MassDOT truck height check"
  },
  {
    "id": "highwayProjectsToggle",
    "label": "Long-term highway projects",
    "color": "#7c3aed",
    "symbol": "▰",
    "url": "https://gisstg.massdot.state.ma.us/arcgis/rest/services/Projects/HighwayProjectList/FeatureServer/0",
    "source": "MassDOT ProjectInfo GIS",
    "sourceLink": "https://www.mass.gov/info-details/massdot-highway-project-information-projectinfo",
    "where": "1=1",
    "fields": "Project,Location,Descriptn,Proj_Type,Status,DesignStatus,Program,ScheduledAdDate,OBJECTID",
    "title": [
      "Descriptn",
      "Location"
    ],
    "rows": [
      [
        "Location",
        "Location"
      ],
      [
        "Project number",
        "Project"
      ],
      [
        "Type",
        "Proj_Type"
      ],
      [
        "Status",
        "Status"
      ],
      [
        "Design status",
        "DesignStatus"
      ],
      [
        "Program",
        "Program"
      ]
    ],
    "note": "Mapped highway projects reported by MassDOT ProjectInfo, excluding records explicitly marked complete or canceled. Project footprints are approximate and schedules can change. Not live construction closures."
  }
];
const region='-71.49,41.97,-70.91,42.41',pageSize=500,maxPages=20;
function value(v){return v===null||v===undefined?'':String(v).trim();}
function name(d,p){let title=d.title.map(k=>value(p[k])).find(Boolean)||d.label;if(d.id==='mileMarkersToggle')title+=' — mile '+value(p.Mile_Point);return title;}
function link(root,label,href){const a=document.createElement('a');a.href=href;a.textContent=label+' ↗';a.target='_blank';a.rel='noopener noreferrer';const p=document.createElement('p');p.append(a);root.append(p);}
function popup(d,p){const root=document.createElement('div');root.className='map-popup';const h=document.createElement('h3');h.textContent=name(d,p);root.append(h);for(const [label,key] of d.rows){let v=value(p[key]);if(!v)continue;const row=document.createElement('p');row.textContent=label+': '+v;root.append(row);}if(d.id==='highwayProjectsToggle'&&/^\d+$/.test(value(p.Project)))link(root,'Official project details','https://hwy.massdot.state.ma.us/projectinfo/projectinfo.asp?num='+encodeURIComponent(value(p.Project)));if(d.extraLink)link(root,d.extraLabel,d.extraLink);const note=document.createElement('p');note.textContent=d.note;root.append(note);link(root,d.source,d.sourceLink||d.url);return root;}
async function request(d){const all=[],seen=new Set();for(let page=0;page<maxPages;page++){const q=new URLSearchParams({where:d.where,geometry:region,geometryType:'esriGeometryEnvelope',inSR:'4326',outSR:'4326',spatialRel:'esriSpatialRelIntersects',outFields:d.fields,returnGeometry:'true',orderByFields:'OBJECTID ASC',resultOffset:String(page*pageSize),resultRecordCount:String(pageSize),f:'geojson'});const res=await fetch(d.url+'/query?'+q,{signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error('Request failed');const data=await res.json();if(data.error||!Array.isArray(data.features))throw Error('Invalid response');let added=0;for(const f of data.features){const key=f.properties?.OBJECTID;if(key!=null&&seen.has(key))continue;if(key!=null)seen.add(key);if(f.geometry)all.push(f);added++;}if(!data.features.length||(!data.exceededTransferLimit&&data.features.length<pageSize))return {features:all,partial:false};if(!added)throw Error('Source pagination failed');}return {features:all,partial:true};}
const states=definitions.map(d=>{const input=document.getElementById(d.id);if(!input)return null;const status=document.createElement('div');status.hidden=true;status.style.margin='4px 0';const dot=document.createElement('span');dot.style.cssText='display:inline-block;min-width:1.3em;font-weight:bold;color:'+d.color;dot.textContent=d.symbol;const message=document.createElement('span');status.append(dot,message);legend.append(status);return {d,input,status,message,layer:null,pending:null};}).filter(Boolean);
function visible(){legend.hidden=!states.some(s=>s.input.checked);}
function add(s){if(s.input.checked&&!map.hasLayer(s.layer))s.layer.addTo(map);}
function sync(s){s.status.hidden=!s.input.checked;visible();if(!s.input.checked){if(s.layer&&map.hasLayer(s.layer))map.removeLayer(s.layer);return;}if(s.layer){add(s);return;}if(s.pending)return;const {d}=s;s.message.textContent=d.label+' — loading…';s.pending=request(d).then(({features,partial})=>{if(d.id==='highwayProjectsToggle')features=features.filter(f=>!/\b(?:complete(?:d)?|cancel(?:led|ed)?|closed)\b/i.test(value(f.properties?.Status)));s.layer=L.geoJSON(features,{style:()=>({color:d.color,weight:d.id==='bikeRoutesToggle'?4:2,opacity:.9,fillColor:d.color,fillOpacity:.18}),pointToLayer:(f,ll)=>L.circleMarker(ll,{radius:d.id==='mileMarkersToggle'?4:7,color:'#fff',weight:1.6,fillColor:d.color,fillOpacity:.95}),onEachFeature:(f,layer)=>{const p=f.properties||{};layer.bindPopup(()=>popup(d,p));const tip=document.createElement('span');tip.textContent=name(d,p);layer.bindTooltip(tip);}});s.message.textContent=d.label+(features.length?'': ' — no records reported in this region')+(partial?' (partial results)':'');add(s);}).catch(()=>{s.message.textContent=d.label+' — source unavailable; turn the layer off and on to retry.';}).finally(()=>{s.pending=null;});}
for(const s of states){s.input.addEventListener('change',()=>sync(s));sync(s);}
})();