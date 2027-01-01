(()=>{
'use strict';
// Norwood municipal polygon extent from MassGIS, rounded outward.
const NORWOOD_BOUNDS=L.latLngBounds([[42.14980,-71.23848],[42.21399,-71.15476]]);
const map=L.map('prototypeMap',{scrollWheelZoom:false,zoomSnap:0.1}).fitBounds(NORWOOD_BOUNDS,{padding:[8,8]});
window.norwoodTrailMap=map; // Expose only to unlinked experimental trail workspace.
window.norwoodTrailBasemap=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
const cluster=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:48,spiderfyOnMaxZoom:true});
// Make small nearby groups (such as neighboring tenants) fan out as soon as tapped.
cluster.on('clusterclick',e=>{if(e.layer.getChildCount()<=8)e.layer.spiderfy();});
map.addLayer(cluster);
const list=document.querySelector('#placeList'),count=document.querySelector('#placeCount'),status=document.querySelector('#mapStatus'),search=document.querySelector('#mapSearch'),category=document.querySelector('#mapCategory'),searchHelp=document.querySelector('#mapSearchHelp');
let filter=category?.value??'',userMarker=null,renderToken=0,activePlaceKey='';
let selectedCategories=new Set();
const params=new URLSearchParams(location.search),requestedPlace=params.get('place')||'',requestedBusiness=params.get('business')||'',requestedBusinessGroup=params.get('businessGroup')||'',requestedBusinessSub=params.get('businessSub')||'',requestedCategory=params.get('category')||'';
if(requestedCategory&&category&&[...category.options].some(o=>o.value===requestedCategory)){filter=requestedCategory;category.value=requestedCategory;}
if((requestedBusinessGroup||requestedBusinessSub)&&category){filter='business';category.value='business';if(search)search.value='';}
else if(requestedBusiness&&search){search.value=requestedBusiness;filter='business';if(category)category.value='business';}
else if(requestedPlace&&search){search.value=requestedPlace;filter='all';if(category)category.value='all';}
// Start ordinary page loads with no location categories active, so the map does not
// geocode every place before the visitor chooses what to see.
// Explicit deep-link categories, business searches and place searches take precedence.
if(!requestedCategory&&!requestedBusinessGroup&&!requestedBusinessSub&&!requestedBusiness&&!requestedPlace&&category){filter='';category.value='';}
if(filter&&filter!=='all')selectedCategories.add(filter);
const boundaryLayers={town:null,precincts:null};
const geocodeCache=JSON.parse(localStorage.getItem('norwood-map-geocode-v2')||'{}');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const eventFilter=document.getElementById('mapEventDateFilter');
const eventDays=document.getElementById('mapEventDays');
const eventThrough=document.getElementById('mapEventThrough');
const dayMs=86400000;
const todayMs=Date.parse(today);
const venueAddresses={
 'morrill memorial library':'33 Walpole St, Norwood, MA 02062',
 'norwood civic center':'165 Nahatan St, Norwood, MA 02062',
 'norwood town common':'Washington St at Nahatan St, Norwood, MA 02062',
 'town common':'Washington St at Nahatan St, Norwood, MA 02062',
 'norwood high school':'245 Nichols St, Norwood, MA 02062',
 'coakley middle school':'1315 Washington St, Norwood, MA 02062',
 'norwood food pantry':'150 Chapel St, Norwood, MA 02062',
 'norwood theatre':'109 Central St, Norwood, MA 02062'
};
const staticPlaces=[
 // Nearby urgent care clinics are intentionally included beyond Norwood town boundaries.
 {name:"AFC Urgent Care Norwood",category:'health',address:"956 Boston Providence Hwy, Norwood, MA 02062",details:"Walk-in urgent care · 617-395-4400 · Mon–Fri 8am–8pm; Sat–Sun 8am–5pm",url:"https://www.afcurgentcare.com/norwood/",also:['care:urgent']},
 {name:"Norwood Urgent Care (East Walpole)",category:'health',address:"103 Providence Hwy, East Walpole, MA 02032",details:"Walk-in urgent care · 781-255-0500 · Mon–Fri 8am–7pm; Sat–Sun 8am–4pm",url:"https://norwoodurgentcare.com/",also:['care:urgent']},
 {name:"AFC Urgent Care Dedham",category:'health',address:"370 Boston Providence Hwy, Dedham, MA 02026",details:"Walk-in urgent care · 781-461-0200 · Mon–Fri 8am–8pm; Sat–Sun 8am–5pm",url:"https://www.afcurgentcare.com/ma/westwood/",also:['care:urgent']},
 {name:"ConvenientMD Urgent Care Dedham",category:'health',address:"983 Providence Hwy, Dedham, MA 02026",details:"Walk-in urgent care · 781-819-6400 · Daily 8am–8pm",url:"https://www.convenientmd.com/",also:['care:urgent']},
 {name:"Canton Urgent Care",category:'health',address:"95 Washington St Suite 204A, Canton, MA 02021",details:"Walk-in urgent care · 339-502-9889 · Mon–Fri 8am–8pm; Sat–Sun 10am–4pm",url:"https://www.actonuc.com/urgent-care-near-canton/",also:['care:urgent']},
 {name:"Atrius Health Norwood Urgent Care",category:'health',address:"1177 Providence Hwy, Norwood, MA 02062",details:"Urgent care for Atrius patients · Appointment required; no walk-ins · Call your Atrius primary care office",url:"https://www.atriushealth.org/locations/norwood",also:['care:urgent']},

 {name:'Little Library / Book Box — First Congregational Church',category:'little-library',address:'100 Winter St, Norwood, MA 02062',lat:42.1914797,lng:-71.2058033,details:'Neighborhood book-sharing box beside the church driveway near the sidewalk · location confirmed by local observation',url:'resources.html'},
 {name:'Little Library / Book Box — 8 Bonney Lane',category:'little-library',address:'8 Bonney Lane, Norwood, MA 02062',details:'Neighborhood book-sharing box · reported by local resident',url:'resources.html'},
 {name:'Little Library / Book Box — 69 Longwood Terrace',category:'little-library',address:'69 Longwood Terrace, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — 44 Blossom St',category:'little-library',address:'44 Blossom St, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — 19 Crestwood Cir',category:'little-library',address:'19 Crestwood Cir, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — 28 Wilson St',category:'little-library',address:'28 Wilson St, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — 12 Westview Dr',category:'little-library',address:'12 Westview Dr, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — 68 Elm St',category:'little-library',address:'68 Elm St, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — 310 Railroad Ave',category:'little-library',address:'310 Railroad Ave, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — 22 Shaw St',category:'little-library',address:'22 Shaw St, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — 80 Highland St',category:'little-library',address:'80 Highland St, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — Meadow St & Azalea Dr',category:'little-library',address:'Meadow St at Azalea Dr, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — East Cross & First',category:'little-library',address:'East Cross St at First St, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — Callahan School',category:'little-library',address:'116 Garfield Ave, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — Washington Street',category:'little-library',address:'169 Washington St, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — Roosevelt Avenue',category:'little-library',address:'82 Roosevelt Ave, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — Belnap & Cranmore',category:'little-library',address:'Belnap Rd at Cranmore Rd, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — Father McAleer Playground',category:'little-library',address:'Father McAleer Playground, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Little Library / Book Box — Savage Center / Senior Center property',category:'little-library',address:'275 Prospect St, Norwood, MA 02062',details:'Neighborhood book-sharing box · exact location on the property to be confirmed',url:'resources.html'},
 {name:'Little Library / Book Box — Dean & Pellana',category:'little-library',address:'Dean St at Pellana Rd, Norwood, MA 02062',details:'Neighborhood book-sharing box',url:'resources.html'},
 {name:'Norwood Town Common',category:'civic',address:'Washington St at Nahatan St, Norwood, MA 02062',lat:42.19455,lng:-71.19955,details:'Town green · gazebo · community events',url:'parks-trails.html'},
 {name:'Bernie Cooper Park',category:'park',address:'Bernie Cooper Park, Norwood, MA 02062',details:'Neponset River · accessible riverfront walking',url:'parks-trails.html'},
 {name:'Endean Park & Hawes Brook',category:'park',address:'Endean Conservation Land, Norwood, MA 02062',details:'Wooded trails · pond · brook · conservation land',url:'parks-trails.html'},
 {name:'Ellis Pond & Alevizos Park',category:'park',address:'Ellis Pond, Norwood, MA 02062',details:'Pond · fishing · boating · passive recreation · trail',url:'parks-trails.html'},
 {name:'Germany Brook',category:'park',address:'Germany Brook, Norwood, MA 02062',details:'Woodland conservation trail',url:'parks-trails.html'},
 {name:'Hennessey Field & Murphy Park',category:'park',address:'Murphy Park, Pleasant St, Norwood, MA 02062',details:'Neighborhood woods · walking connection',url:'parks-trails.html'},
 {name:'Meadow Street Conservation Land',category:'park',address:'Meadow St, Norwood, MA 02062',details:'Conservation land · walking route',url:'parks-trails.html'},
 {name:'Shattuck Park',category:'park',address:'Shattuck Park, Norwood, MA 02062',details:'Wooded walking trails',url:'parks-trails.html'},
 {name:'Vanderbilt / Pine Tree Forest',category:'park',address:'Vanderbilt Ave, Norwood, MA 02062',details:'Trail loops · mapped 5K route',url:'parks-trails.html'},
 {name:'Willett / Tiot Trail',category:'park',address:'100 Westover Pkwy, Norwood, MA 02062',details:'School-area trail connection · preliminary Tiot Trail',url:'parks-trails.html'},
 {name:'Ledgeview Drive',category:'park',address:'Ledgeview Dr, Norwood, MA 02062',details:'Preliminary trail route',url:'parks-trails.html'},
 {name:'Senior Center walking route',category:'park',address:'275 Prospect St, Norwood, MA 02062',details:'Mapped neighborhood walking loop',url:'parks-trails.html'},
 {name:'Old Parish Cemetery',category:'historic',address:'Washington St near Town Hall, Norwood, MA 02062',details:'Established 1741 · early South Dedham/Norwood burial ground · historic gravestones',url:'https://norwoodhistoricalsociety.org/happy-birthday-norwood-massachusetts/'},
 {name:'F. Holland Day House / Norwood Historical Society',category:'historic',address:'93 Day St, Norwood, MA 02062',details:'1859 house · remodeled 1890–1893 · home of photographer and publisher F. Holland Day · National Register site',url:'https://norwoodhistoricalsociety.org/93-day-street-f-holland-day-house/'},
 {name:'Oakview Mansion',category:'historic',address:'289 Walpole St, Norwood, MA 02062',details:'1868 Second Empire mansion · F.O. Winslow and Governor Frank Allen associations',url:'https://norwoodhistoricalsociety.org/oakview-mansion/'},
 {name:'Little Red Brick Schoolhouse',category:'historic',address:'93 Day St, Norwood, MA 02062',details:'Former Schoolhouse No. 7 · moved and reconstructed on the historical society grounds',url:'https://norwoodhistoricalsociety.org/a-brief-history-of-norwood-massachusetts/'},
 {name:'St. Gabriel the Archangel Chapel',category:'historic',address:'320 Winter St, Norwood, MA 02062',details:'Historic 1903 mortuary chapel in Highland Cemetery',url:'https://norwoodhistoricalsociety.org/this-day-in-norwood-history-may-29-1903-highst-gabriels-chapel/'},
 {name:'Historic Day Street',category:'historic',address:'Day St, Norwood, MA 02062',details:'Historic residential corridor with architecturally significant 19th- and early-20th-century homes',url:'https://norwoodhistoricalsociety.org/day-street/'},
 {name:'Norwood Memorial Municipal Building / Town Hall',category:'civic',also:['historic'],address:'566 Washington St, Norwood, MA 02062',details:'Historic municipal building · carillon tower · Town Hall offices',url:'https://www.norwoodma.gov/'},
 {name:'Norwood Public Safety Building',category:'civic',address:'135–137 Nahatan St, Norwood, MA 02062',details:'Police Department · Fire Department · public safety services',url:'https://www.norwoodma.gov/'},
 {name:'Norwood Civic Center',category:'civic',address:'165 Nahatan St, Norwood, MA 02062',lat:42.19443,lng:-71.19893,details:'Recreation Department · gym · programs · community activities',url:'sports-recreation.html'},
 {name:'Norwood Senior Center',category:'civic',address:'275 Prospect St, Norwood, MA 02062',details:'Council on Aging · senior programs · transportation and support services',url:'resources.html'},
 {name:'Norwood Public Schools Administration',category:'civic',address:'275 Prospect St, Norwood, MA 02062',details:'School district administration offices',url:'https://www.norwood.k12.ma.us/'},
 {name:'Norwood Department of Public Works / Engineering',category:'civic',address:'1 Lyman Pl, Norwood, MA 02062',details:'Public Works · engineering · roads · water · sewer · trash and recycling',url:'https://www.norwoodma.gov/departments/public_works/index.php'},
 {name:'Norwood Light & Broadband',category:'civic',address:'136 Access Rd, Norwood, MA 02062',details:'Municipal electric utility · broadband · billing and customer service',url:'https://norwoodlight.com/'},
 {name:'Norwood Housing Authority — Administration',category:'civic',address:'40 William Shyne Cir, Norwood, MA 02062',details:'Municipal housing authority administrative offices',url:'https://www.norwoodha.org/'},
 {name:'Highland Cemetery / Cemetery Department',category:'civic',also:['historic'],address:'320 Winter St, Norwood, MA 02062',details:'Historic town cemetery · cemetery office · St. Gabriel’s Chapel',url:'https://www.norwoodma.gov/'},
 {name:'Norwood High School',category:'school',publicSchool:true,also:['civic'],address:'245 Nichols St, Norwood, MA 02062',lat:42.19917,lng:-71.20972,details:'Athletic fields · tennis courts · track',url:'https://www.norwood.k12.ma.us/nhs'},
 {name:'FINE Mortuary College',category:'school',address:'150 Kerry Pl, Norwood, MA 02062',details:'Postsecondary funeral-service education · Associate in Applied Science · distance and part-time options',url:'https://fmc.edu/'},
 {name:'Saint Catherine of Siena School',category:'school',address:'249 Nahatan St, Norwood, MA 02062',details:'Private Catholic school · preschool through grade 8',url:'https://www.scsnorwood.org/'},
 {name:'Norwood Montessori School',category:'school',address:'462 Walpole St, Norwood, MA 02062',details:'Private Montessori school · toddler through secondary/high school programs',url:'https://www.norwoodmontessorischool.com/'},
 {name:'Blue Hills Regional Technical School',category:'school',address:'800 Randolph St, Canton, MA 02021',details:'Regional vocational-technical high school serving Norwood and neighboring towns',url:'https://www.bluehills.org/'},
 {name:'Norfolk County Agricultural High School',category:'school',address:'400 Main St, Walpole, MA 02081',details:'Public vocational agricultural high school · career and technical education',url:'https://www.norfolkaggie.org/'},
 {name:'Xaverian Brothers High School',category:'school',address:'800 Clapboardtree St, Westwood, MA 02090',details:'Private Catholic college-preparatory school for boys · grades 7–12',url:'https://www.xbhs.com/'},
 {name:'Tri-County Regional Vocational Technical High School',category:'school',address:'147 Pond St, Franklin, MA 02038',details:'Regional vocational-technical high school · career programs and adult/postsecondary education',url:'https://www.tri-county.us/'},
 {name:'Coakley Middle School / Ivatts',category:'school',publicSchool:true,also:['civic'],address:'1315 Washington St, Norwood, MA 02062',lat:42.17445,lng:-71.20085,details:'Tennis · baseball · softball · rectangular fields · school recreation facilities',url:'https://www.norwood.k12.ma.us/cms'},
 {name:'Balch Elementary School',category:'school',publicSchool:true,also:['civic'],address:'1170 Washington St, Norwood, MA 02062',details:'Playground · outdoor play areas · adjoining athletic fields',url:'https://www.norwood.k12.ma.us/balch'},
 {name:'Callahan Elementary School',category:'school',publicSchool:true,also:['civic'],address:'116 Garfield Ave, Norwood, MA 02062',details:'Playground · outdoor recreation · athletic field',url:'https://www.norwood.k12.ma.us/callahan'},
 {name:'Cleveland Elementary School',category:'school',publicSchool:true,also:['civic'],address:'33 George Willett Pkwy, Norwood, MA 02062',details:'Playground · outdoor recreation · Jean Brown Field and back field',url:'https://www.norwood.k12.ma.us/cleveland'},
 {name:'Oldham Elementary School',category:'school',publicSchool:true,also:['civic'],address:'165 Prospect St, Norwood, MA 02062',details:'Playground · outdoor recreation · Little League and rectangular fields',url:'https://www.norwood.k12.ma.us/oldham/'},
 {name:'Prescott Elementary School',category:'school',publicSchool:true,also:['civic'],address:'66 Richland Rd, Norwood, MA 02062',details:'Playground · basketball · Little League baseball · softball field',url:'https://www.norwood.k12.ma.us/prescott'},
 {name:'Willett Elementary School',category:'school',publicSchool:true,also:['civic'],address:'100 Westover Pkwy, Norwood, MA 02062',details:'Playground · baseball field · outdoor recreation area',url:'https://www.norwood.k12.ma.us/willett/index'},
 {name:'Norwood High School Athletic Complex',category:'athletic',address:'245 Nichols St, Norwood, MA 02062',details:'Athletic fields · tennis courts · track',url:'parks-trails.html#tennis-courts'},
 {name:'Coakley / Ivatts Athletic Complex',category:'athletic',address:'1315 Washington St, Norwood, MA 02062',details:'Tennis · baseball · softball · rectangular fields · walking/cross-country route · disc golf',url:'parks-trails.html'},
 {name:'Balch Fields & Playground',category:'athletic',address:'1170 Washington St, Norwood, MA 02062',details:'Playground · baseball · softball · basketball',url:'parks-trails.html'},
 {name:'Callahan Fields & Playground',category:'athletic',address:'116 Garfield Ave, Norwood, MA 02062',details:'Playground · rectangular athletic field · basketball',url:'parks-trails.html'},
 {name:'Cleveland Fields & Playground',category:'athletic',address:'33 George Willett Pkwy, Norwood, MA 02062',details:'Playground · Jean Brown Field · back field · basketball',url:'parks-trails.html'},
 {name:'Oldham Fields & Playground',category:'athletic',address:'165 Prospect St, Norwood, MA 02062',details:'Playground · Little League baseball · rectangular field',url:'parks-trails.html'},
 {name:'Prescott Fields & Playground',category:'athletic',address:'66 Richland Rd, Norwood, MA 02062',details:'Playground · basketball · Little League baseball · softball',url:'parks-trails.html'},
 {name:'Willett Field & Playground',category:'athletic',address:'100 Westover Pkwy, Norwood, MA 02062',details:'Playground · baseball field · outdoor recreation area',url:'parks-trails.html'},
 {name:'Hawes Recreation Area',category:'athletic',also:['park'],address:'1305 Washington St, Norwood, MA 02062',details:'Pool · spray park · playground · tennis · fishing · trails',url:'parks-trails.html'},
 {name:'Father Mac’s / Father McAleer Recreation Area',category:'athletic',also:['park'],address:'295 Vernon St, Norwood, MA 02062',details:'Pool · playground · Little League baseball · soccer',url:'parks-trails.html'},
 {name:'Doherty Park / Doherty Field',category:'athletic',also:['park'],address:'Brewster Dr, Norwood, MA 02062',details:'Playground · Little League baseball',url:'parks-trails.html'},
 {name:'Ellis Playground & Fields',category:'athletic',also:['park'],address:'Ellis Playground, Codman Road, Norwood, MA 02062',details:'Playground · baseball · softball · soccer · pond access',url:'parks-trails.html'},
 {name:'Murphy Park & Playground',category:'athletic',also:['park'],address:'Pleasant St at Lenox St, Norwood, MA 02062',details:'Playground · Little League baseball · basketball · walking connection',url:'parks-trails.html'},
 {name:'Morrill Memorial Library',category:'culture',also:['civic','historic'],address:'33 Walpole St, Norwood, MA 02062',lat:42.19107,lng:-71.20408,details:'Library · events · museum passes · Library of Things · study spaces',accessibility:{note:'The side of the building has an accessible entrance ramp and accessible parking. Inside, the library has an elevator and accessible restrooms.',sources:[['Library accessibility and directions','https://norwoodlibrary.org/directions-and-contact/']]},url:'resources.html'},
 {name:'The Norwood Theatre',category:'culture',also:['historic'],address:'109 Central St, Norwood, MA 02062',lat:42.19386,lng:-71.19976,details:'Restored 1927 theatre · live music · theatre · comedy · films',url:'things.html'},
 {name:'First Congregational Church — Blessings Box',category:'mini-food-pantry',address:'100 Winter St, Norwood, MA 02062',details:'Little food pantry · shelf-stable meal kits · no registration required',url:'resources.html'},
 {name:'Little Free Food Pantry — Railroad Avenue',category:'mini-food-pantry',address:'280 Railroad Ave, Norwood, MA 02062',details:'Little food pantry · outdoor pickup available at any time · no eligibility requirement',url:'resources.html'},
 {name:'Norwood Food Pantry',category:'resource',address:'150 Chapel St, Norwood, MA 02062',lat:42.18262,lng:-71.21230,details:'Food assistance · Saturday pantry hours',url:'resources.html'},
 {name:'Norwood Central',category:'transit',address:'164 Broadway, Norwood, MA 02062',lat:42.18873,lng:-71.19991,details:'MBTA Franklin/Foxboro Line',url:'transit.html'},
 {name:'Norwood Depot',category:'transit',address:'Railroad Ave, Norwood, MA 02062',lat:42.19675,lng:-71.19665,details:'MBTA Franklin/Foxboro Line',url:'transit.html'},
 {name:'Windsor Gardens',category:'transit',address:'Engamore Ln at Buckminster Dr, Norwood, MA 02062',lat:42.17189,lng:-71.21973,details:'MBTA Franklin/Foxboro Line',url:'transit.html'},
 {name:'Norwood Memorial Airport',category:'landmark',also:['civic','historic','park'],address:'111 Access Rd, Norwood, MA 02062',lat:42.19052,lng:-71.17293,details:'Public-use municipal airport · playground · aviation businesses',accessibility:{note:'The playground opened in 2025. The Town’s project plan called for inclusive play equipment and a poured rubber surface.',sources:[['Town playground plan','https://cms5.revize.com/revize/norwoodma/02.09.22%20CPC%20Minutes_FINAL.pdf'],['Town opening record','https://cms5.revize.com/revize/norwoodma/05.21.25%20CPC%20Minutes_FINAL.pdf']]},url:'things.html'},
 {name:'Town Hall Public Parking',category:'parking',address:'566 Washington St, Norwood, MA 02062',lat:42.194918632598,lng:-71.199780642614,details:'Public municipal parking serving Town Hall and the town-center area',url:'https://www.norwoodma.gov/'},
 {name:'Senior Center Public Parking',category:'parking',address:'275 Prospect St, Norwood, MA 02062',lat:42.199018640536,lng:-71.209590654452,details:'Public municipal parking at the Senior Center / municipal complex',url:'https://www.norwoodma.gov/'},
 {name:'Talbot / Babel’s Municipal Lot',category:'parking',address:'Talbot Lot, Maple St, Norwood, MA 02062',lat:42.1947497,lng:-71.2020598,details:'Downtown municipal public parking lot',url:'https://www.norwoodma.gov/'},
 {name:'Central Street / Day Street Municipal Lot',category:'parking',address:'Central St at Day St, Norwood, MA 02062',lat:42.191959988415,lng:-71.200669962541,details:'Downtown municipal public parking lot',url:'https://www.norwoodma.gov/'},
 {name:'Nahatan Street / Broadway Municipal Lot',category:'parking',address:'Nahatan St at Broadway, Norwood, MA 02062',lat:42.193746004344,lng:-71.198565015196,details:'Downtown municipal public parking lot',url:'https://www.norwoodma.gov/'},
 {name:'Post Office Municipal Lot',category:'parking',address:'Post Office Parking Lot, Guild St, Norwood, MA 02062',lat:42.1908078,lng:-71.2016524,details:'Municipal public parking in the Norwood Center area',url:'https://www.norwoodma.gov/'},
];
function resourceCategory(r){
 const dedicated=staticPlaces.find(p=>(p.category==='little-library'||p.category==='mini-food-pantry')&&norm(p.name)===norm(r.name));
 if(dedicated)return dedicated.category;
 const t=norm([r.category,r.tags,(r.topics||[]).join(' ')].join(' '));
 // Legal and immigration providers are community resources, even when their
 // metadata also mentions family education or school-related guidance.
 if(/immigration|immigrant|refugee|asylum|attorney|lawyer|legal|uscis|deportation|detention/.test(t))return'resource';
 if(/health|medical|mental health|physical therapy|disability|senior|older/.test(t))return'health';
 if(/town government|town services|town &|police|fire|veteran|board|commission|clerk|assessor|building department/.test(t))return'civic';
 if(/houses of worship|\bworship\b|\bchurch\b|\bmosque\b|\bsynagogue\b|\btemple\b|\bmandir\b/.test(t))return'worship';
 if(/library|history|museum|arts|music|theatre/.test(t))return'culture';
 if(/clothing|clothes|closet/.test(t))return'resource';
 if(/^driving schools?$/.test(norm(r.category)))return'business';
 if(/school|youth sports|tutoring|college|university/.test(t))return'school';
 return'resource';
}
function cleanAddress(a){
 a=String(a||'').trim();
 if(!a||/^norwood,? ma( 02062)?$/i.test(a))return'';
 if(!/(,\s*(?:norwood|westwood|walpole|dedham|canton|sharon|foxborough|boston|needham|medfield|dover|millis|medway|massachusetts|ma)\b)/i.test(a))a+=', Norwood, MA 02062';
 return a;
}
// A landmark is a recognizable physical destination, not an arbitrary business.
// Reuse verified local map records instead of inventing new pins or coordinates.
const landmarkNames=new Set(['norwood town common','norwood memorial municipal building norwood town hall','morrill memorial library','the norwood theatre','f holland day house norwood historical society','oakview mansion','old parish cemetery','little red brick schoolhouse','st gabriel the archangel chapel','highland cemetery cemetery department','norwood memorial airport','norwood civic center','ellis pond alevizos park']);
for(const p of staticPlaces){if(landmarkNames.has(norm(p.name)))p.also=[...new Set([...(p.also||[]),'landmark'])];}
const places=[];
let gasPlaces=[];
function syncGasPlaces(rows){gasPlaces=Object.entries(rows||{}).map(([key,row])=>({name:row.display_name||key,priceKey:key,category:'gas',also:['business'],address:row.map_address||'',details:row.map_details||'Gas station · fuel',url:'gas-prices.html'})).filter(place=>place.address);}
function rebuildPlaces(){
const dynamic=[];
gasPlaces.forEach(p=>dynamic.push(p));
(window.NORWOOD_RESTAURANTS||[]).forEach(r=>{const a=cleanAddress(r.address);if(a)dynamic.push({name:r.name,category:'food',address:a,details:r.cuisine||r.category||'Restaurant',url:r.url||'restaurants.html'});});
(window.NORWOOD_BUSINESSES||[]).forEach(b=>{const a=cleanAddress(b.address);if(!a)return;
 // The legacy Launch Trampoline Park entry duplicates the current Launch Family Entertainment listing.
 if(norm(b.name)==='launch trampoline park')return;
 const gasAddress=gasPlaces.some(p=>norm(p.address)===norm(a));if(gasAddress)return;dynamic.push({name:b.name,category:'business',businessText:norm([b.category,b.labels,b.tags].flat().filter(Boolean).join(' ')),businessTaxonomy:(window.NORWOOD_BUSINESS_TAXONOMY||{})[String(b.name||'').toLowerCase()]||[],address:a,details:(b.labels||b.tags||[b.category]).filter(Boolean).join(' · ')||'Local business',url:b.website||'businesses.html'});});
(window.NORWOOD_RESOURCES||[]).forEach(r=>{const a=cleanAddress(r.address);if(!a)return;const specific=resourceCategory(r);if(specific==='business'&&dynamic.some(p=>p.category==='business'&&norm(p.name)===norm(r.name)))return;dynamic.push({name:r.name,category:specific,also:['resource',...(specific==='resource'?[]:[specific]),...(Array.isArray(r.topics)?r.topics.map(t=>'resource:'+t):[])],address:a,details:r.description||r.category||'Community resource',url:r.url||'resources.html',resourceCoverage:r.coverage||''});});
(window.NORWOOD_EVENTS||[]).forEach(e=>{
 if(e.publish_candidate===false)return;
 const end=e.end?.date||e.start?.date||''; if(end&&end<today)return;
 let a=cleanAddress(e.address);
 if(!a&&e.venue)a=venueAddresses[norm(e.venue)]||'';
 if(a)dynamic.push({name:e.title,category:'event',eventStart:e.start?.date||end,address:a,details:[e.start?.date,e.start?.time,e.venue,e.cost].filter(Boolean).join(' · '),url:e.registration_url||e.source_url||'events.html'});
});
const seen=new Set(),nextPlaces=[...staticPlaces,...dynamic].filter(p=>{const k=norm(p.name)+'|'+norm(p.address)+(p.category==='event'?'|'+p.details:'');if(seen.has(k))return false;seen.add(k);return true});
places.splice(0,places.length,...nextPlaces);
for(const place of places){
 if(!['business','health','resource'].includes(place.category))continue;
 const types=classifyCare(place);
 if(types.length)place.also=[...new Set([...(place.also||[]),'health',...types.map(type=>'care:'+type)])];
}
// A page may deep-link a named park/facility before it has a dedicated static map record.
// Keep that interface functional by geocoding the named Norwood place instead of returning an empty map.
if(requestedPlace&&!places.some(p=>norm(p.name)===norm(requestedPlace))){
 places.push({name:requestedPlace,category:'park',address:requestedPlace+', Norwood, MA 02062',details:'Norwood park, trail or recreation facility',url:'parks-trails.html'});
}
applyResourceTopics();
}
const healthTypes={
 doctor:'Doctor offices', hospital:'Hospitals', urgent:'Urgent care', psychiatry:'Psychiatry',
 therapy:'Therapy & counseling', rehab:'Physical therapy & rehabilitation', other:'Other health & support'
};
window.norwoodHealthTypes=healthTypes;
function classifyCare(place){
 const labels=norm(place.businessText||place.details);
 const info=norm(place.name)+' '+labels;
 if(/veterinary|animal hospital|medical equipment|medical technology/.test(info))return [];
 if(/^norwood hospital$/.test(norm(place.name)))return [];
 const types=[];
 if(/urgent care/.test(info))types.push('urgent');
 if(/\bhospitals?\b/.test(norm(place.name))||labels.startsWith('hospitals '))types.push('hospital');
 if(/psychiatr|pmhcn|pmhnp/.test(info))types.push('psychiatry');
 if(/psychotherap|counseling|psycholog|\blmhc\b|\blicsw\b/.test(info))types.push('therapy');
 if(/physical therapy|occupational therapy|injury rehabilitation/.test(info))types.push('rehab');
 if(/primary care|internal medicine|family medicine|physicians|specialty medical care|multi specialty medical care|ophthalmology|orthopedics/.test(labels))types.push('doctor');
 if(!types.length&&(place.category==='health'||/mental health services/.test(labels)))types.push('other');
 return types;
}
function publicSchoolMark(p){return p.publicSchool?'<img src="https://upload.wikimedia.org/wikipedia/commons/5/5f/Seal_of_Norwood%2C_Massachusetts.png" alt="Official Norwood Public Schools" title="Norwood Public Schools" style="width:14px;height:14px;object-fit:contain;vertical-align:-2px;margin-left:5px">':''}
function popup(p){
 const access=p.accessibility;
 const accessDetails=access?'<p><strong>Accessibility:</strong> '+esc(access.note)+'</p><p>'+access.sources.map(([label,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(label)+' ↗</a>').join('<br>')+'</p>':'';
 return '<div class="map-popup"><h3>'+esc(p.name)+publicSchoolMark(p)+'</h3><p>'+esc(p.address)+'</p><p>'+esc(p.details||'')+'</p>'+accessDetails+'<p><a href="'+esc(p.url||'#')+'"'+(/^https?:/i.test(p.url||'')?' target="_blank" rel="noopener"':'')+'>Open details →</a></p></div>'}

const directoryGroups={
 food:{label:'Restaurants & Food',match:/restaurants?|dining|\bcaf[eé]s?\b|coffee|juice bars|deli|bakery|\bpizza\b|\bsushi\b/i,subs:[]},
 automotive:{label:'Automotive',match:/car.{0,12}rental|van rental|auto|automotive|car wash|vehicle|towing|roadside|collision|tire|truck repair/i,subs:[
  ['sales','Sales & Dealers',/dealer|sales/i],['repair','Repair & Mechanics',/repair|mechanic/i],['collision','Collision, Body & Detailing',/collision|auto body|detail/i],['tires','Tires',/tire/i],['inspection','Inspections & Car Wash',/inspection|car wash/i],['towing','Towing & Roadside',/towing|roadside/i],['rental','Car, Van & Truck Rental',/(car|van|truck).*rental|rental.*(car|van|truck)/i]
 ]},
 home:{label:'Home Services & Contractors',match:/construction|carpentry|handyman|residential.*cleaning|commercial.*cleaning|vacuum|appliance|hvac|plumb|heating|electric|contractor|home improvement|home repair|house cleaning|painting|remodel|garage door|roof|landscap|tree service|pest|pool service|masonry|chimney|gutter|flooring|fence|interior design|hardscap|cabinet|fireplace|glass|mirror|window repair|drywall|plaster|stucco|tile|marble|excavation|paving|restoration/i,subs:[
  ['emergency-restoration','Water, Fire & Mold Restoration',/water.*restoration|fire.*restoration|mold.*restoration|restoration.*construction/i],['hvac','HVAC & Heating',/hvac|heating|refrigeration/i],['plumbing','Plumbing',/plumb/i],['electrical','Electrical',/electric/i],['roofing','Roofing & Siding',/roof|siding/i],['masonry','Masonry, Chimneys & Hardscaping',/masonry|chimney|hardscap/i],['gutters','Gutters & Gutter Cleaning',/gutter/i],['garage-doors','Garage Doors',/garage door/i],['painting','Painting',/painting|painter/i],['flooring','Flooring',/flooring/i],['tile','Tile & Marble',/tile|marble/i],['drywall','Drywall, Plaster & Stucco',/drywall|plaster|stucco/i],['glass','Glass, Mirrors & Window Repair',/glass|mirror|window repair/i],['excavation','Excavation, Paving & Site Work',/excavation|site work|paving/i],['contractors','General Contracting & Remodeling',/contractor|remodel|home improvement|home repair|construction/i],['cleaning','House Cleaning',/house cleaning|residential.*cleaning/i],['landscape','Landscaping & Tree Services',/landscap|tree service|garden design/i],['pest','Pest Control',/pest/i],['interior','Interior Design & Home Staging',/interior design|home staging/i],['cabinets','Cabinets & Custom Woodwork',/cabinet|custom woodwork/i],['fireplaces','Fireplaces & Outdoor Living',/fireplace|grill|outdoor living/i]
 ]},
 health:{label:'Health, Dental & Wellness',match:/dental|orthodont|oral surgery|endodont|physical therapy|rehabilitation|optometr|eye care|ophthalm|eyewear|audiology|hearing|chiropractic|acupuncture|pharmac|medical|physician|neurolog|psychiatr|mental health|counsel|urgent care|primary care|internal medicine|orthopedic|occupational health|wellness|massage/i,subs:[
  ['dental','Dental & Orthodontics',/dental|orthodont|oral surgery|endodont/i],['rehab','Physical Therapy & Rehabilitation',/physical therapy|rehabilitation/i],['vision','Vision & Eye Care',/optometr|ophthalm|eye care|eyewear|vision/i],['hearing','Audiology & Hearing',/audiology|hearing/i],['chiropractic','Chiropractic',/chiropractic/i],['acupuncture','Acupuncture & Holistic Wellness',/acupuncture|holistic/i],['mental-health','Mental Health & Psychiatry',/mental health|psychiatr|counsel|psycholog/i],['primary','Primary & Urgent Care',/primary care|internal medicine|urgent care|family medicine|occupational health/i],['specialty','Specialty Medical Care',/orthopedic|neurolog|physician|specialty medical|ENT/i],['senior','Nursing & Rehabilitation',/nursing|skilled nursing/i],['pharmacy','Pharmacies, Labs & Medical Supplies',/pharmac|medical supplies|medical equipment|laboratory|diagnostic/i]
 ]},
 pets:{label:'Pets & Veterinary',match:/pet|veterinar|animal hospital|groom|dog walk|pet sit|pet board|dog train/i,subs:[['veterinary','Veterinary & Animal Hospitals',/veterinar|animal hospital/i],['grooming','Pet Grooming',/groom/i],['walking','Dog Walking & Pet Sitting',/dog walk|pet sit/i],['boarding','Boarding, Daycare & Training',/pet board|dog daycare|dog train|pet daycare/i]]},
 professional:{label:'Professional & Financial Services',match:/attorney|legal|account|tax|bookkeep|bank|financial|insurance|notary|real estate|mortgage|appraisal|valuation|mediation|benefit consulting/i,subs:[['legal','Attorneys & Legal Services',/attorney|legal/i],['accounting','Accounting & Tax',/account|tax|bookkeep|CPA/i],['banking','Banks & Financial Services',/bank|financial planning|investment/i],['mortgage','Mortgage Services',/mortgage/i],['insurance','Insurance & Benefits',/insurance|benefit consulting/i],['notary','Notary Services',/notary/i],['real-estate','Real Estate & Property Management',/real estate|property management/i],['appraisal','Appraisal & Valuation',/appraisal|valuation/i],['mediation','Mediation & Conflict Resolution',/mediation|conflict resolution/i]]},
 personal:{label:'Personal Care',match:/tattoo|laser services|barber|salon|beauty|spa|massage|personal care|tailor|alteration|dry clean|laundry|nail|lash|wax|skin care|aesthetic/i,subs:[['hair','Barbers & Salons',/barber|hair salon|salon/i],['nails','Nails, Lashes & Brows',/nail|lash|brow/i],['skin','Skin Care & Aesthetics',/skin care|aesthetic|laser|wax/i],['massage','Massage & Wellness',/massage|body work/i],['tailoring','Tailoring & Alterations',/tailor|alteration/i],['laundry','Laundry & Dry Cleaning',/laundry|dry clean/i]]},
 fitness:{label:'Fitness, Sports & Lessons',match:/sports|recreation|adventure|fitness|personal training|martial arts|gymnast|swim|cheer|tumbling|music school|music.*lesson|dance school|dance.*lesson|yoga|barre|sports training|weightlifting|tutoring|education/i,subs:[['fitness','Fitness & Personal Training',/fitness|personal training|weightlifting/i],['martial','Martial Arts',/martial arts|karate|taekwondo|jiu-jitsu/i],['gymnastics','Gymnastics, Cheer & Tumbling',/gymnast|cheer|tumbling/i],['swim','Swim Schools',/swim/i],['dance','Dance, Yoga & Barre',/dance|yoga|barre/i],['music','Music Schools & Lessons',/music school|music.*lesson/i],['tutoring','Tutoring & Education',/tutoring|education|college consulting/i],['sports','Sports Training',/sports training|sports performance/i]]},
 training:{label:'Training & Instruction',match:/driving schools?|driver education|driving lessons|truck[ -]?driving|truck driver training|\bcdl\b|music schools?|music.*lesson|(?:piano|guitar|voice|violin|drum) lessons/i,subs:[['driving','Driving Schools',/driving schools?|driver education|driving lessons/i],['cdl','Truck Driving & CDL Training',/truck[ -]?driving|truck driver training|\bcdl\b/i],['music','Music Lessons',/music schools?|music.*lesson|(?:piano|guitar|voice|violin|drum) lessons/i]]},
 creative:{label:'Arts, Creative & Events',match:/performing arts|theatre|handmade goods|wood burning|artist|creative|photograph|design|gallery|glassblow|media|music|event|wedding|party|function hall|ballroom|conference.*venue|craft|maker|makerspace|workshop|audio production|film production|video production/i,subs:[
  ['venues','Party & Event Venues',/party.*venue|event venue|function hall|ballroom|conference.*venue|wedding.*venue/i],
  ['kids-parties','Kids & Activity Parties',/kids party|birthday part|children.*part|indoor play|family entertainment|arcade|mini golf/i],
  ['event-services','Event Services, Catering & Entertainment',/event service|catering|DJ|entertainment|event planning/i],
  ['artists','Artists & Studios',/artist|art studio|creative studio/i],['photography','Photography',/photograph/i],['design','Design & Creative Services',/design|graphic/i],['media','Media, Audio & Video',/media|audio production|film production|video production/i],['makers','Makerspaces, Crafts & Workshops',/maker|makerspace|craft|glassblow|workshop/i]
 ]},
 lodging:{label:'Hotels & Lodging',match:/hotel|lodging|marriott|sheraton|hampton inn|residence inn|holiday inn/i,subs:[['hotels','Hotels & Lodging',/hotel|lodging|marriott|sheraton|hampton inn|residence inn|holiday inn/i]]},
 family:{label:'Children & Family Services',match:/childcare|preschool|indoor play|children.*party|family entertainment/i,subs:[['childcare','Childcare & Preschools',/childcare|preschool/i],['parties','Kids Parties & Indoor Play',/indoor play|children.*party|family entertainment/i]]},
 housing:{label:'Housing & Senior Living',match:/apartment|rental housing|assisted living|memory care|home care|senior services|adult day/i,subs:[['apartments','Apartments & Rental Housing',/apartment|rental housing/i],['senior-living','Assisted Living & Memory Care',/assisted living|memory care/i],['home-care','Home Care & Senior Services',/home care|senior services|adult day/i]]},
 shopping:{label:'Shopping & Specialty Retail',match:/discount|variety|hardware|tool supplies|furniture|appliance|estate sales|butcher|specialty food|food retail|grocer|supermarket|produce|warehouse club|international grocer|garden center|nurser|florist|books|shopping|plants|gifts|bicycles|specialty retail|antiques|vintage|jewelry|collectibles|clothing|apparel|sporting goods|department store|beauty supply|musical instrument|home decor|candy|chocolate|convenience store|thrift|wine.*spirit|liquor/i,subs:[['supermarkets','Supermarkets & Groceries',/grocer|supermarket/i],['international','International Grocers',/international grocer/i],['produce','Produce & Specialty Food Retail',/produce|butcher|specialty food|candy|chocolate|deli/i],['convenience','Convenience Stores',/convenience store/i],['garden','Garden, Plants & Florists',/garden|nurser|florist|plants/i],['gifts','Books, Gifts & Specialty Shopping',/books|shopping|gifts/i],['bikes','Bicycles & Sporting Goods',/bicycle|sporting goods/i],['jewelry','Jewelry, Coins & Collectibles',/jewelry|coins|stamps|collectibles/i],['vintage','Antiques, Vintage, Thrift & Home Decor',/antiques|vintage|thrift|home decor|salvage/i],['apparel','Clothing, Apparel & Beauty Supply',/clothing|apparel|beauty supply|dancewear/i],['spirits','Wine & Spirits',/wine.*spirit|liquor/i],['specialty','Other Specialty Retail',/specialty retail|department store|musical instrument/i]]},
 'business-services':{label:'Business & Technology Services',match:/recruit|employment|career|promotional products|commercial supply|printing|shipping|office|computer|technology|telecom|digital marketing|aviation|flight|aircraft|industrial|building materials|sign|manufactur|fabrication|testing|engineering|architecture|automation|aerospace|composite|electronics|sensor|thermal|machinery|equipment|biotechnology|pharmaceutical|collection services|business services|business consulting|semiconductor|materials testing|distribution|logistics|wholesale|corporate|scientific|environmental|marketing|commercial space|office space|food distribution/i,subs:[['print','Printing, Signs & Promotional Products',/printing|shipping|sign|promotional/i],['tech','Computer, IT & Telecommunications',/computer|technology|telecom|digital/i],['consulting','Business & Professional Consulting',/business consulting|business services/i],['aviation','Aviation Services',/aviation|flight|aircraft|fixed-base/i],['industrial','Industrial & Commercial Supply',/industrial supply|building materials|rigging|commercial supply/i],['engineering','Engineering, Architecture & Manufacturing',/manufactur|fabrication|testing|engineering|architecture|automation|aerospace|composite|electronics|semiconductor|sensor|thermal|machinery|scientific|materials testing|biotechnology|pharmaceutical|environmental/i],['logistics','Distribution, Wholesale & Logistics',/distribution|logistics|wholesale|food distribution/i],['media','Marketing & Media',/marketing|media/i],['space','Office & Commercial Space',/commercial space|office space|office park/i],['equipment','Equipment & Tool Services',/equipment|tool rental/i]]},
 other:{label:'Other Local Services',match:/self storage|moving|funeral|cremation|monument|memorial|headstone|grave marker|cemetery lettering|bronze plaque|florist|sympathy flower|funeral flower|locksmith|security|taxi|shuttle|transportation|truck rental|gas station|cleanout|junk removal/i,subs:[['gas','Gas Stations',/gas station/i],['storage','Storage & Moving',/self storage|storage & moving|moving/i],['funeral','Funeral, Cremation, Memorials & Flowers',/funeral|cremation|monument|memorial|headstone|grave marker|cemetery lettering|bronze plaque|engraving|florist|sympathy flower|funeral flower/i],['security','Locksmiths & Security',/locksmith|security/i],['junk','Junk Removal & Cleanouts',/junk removal|cleanout/i],['transportation','Taxi, Shuttle & Transportation',/taxi|shuttle|transportation|truck rental/i]]}
}
function businessTaxonomyMatch(p){
 if(!requestedBusinessGroup)return true;
 if(p.category!=='business'&&p.category!=='gas')return false;
 const g=directoryGroups[requestedBusinessGroup];if(!g)return false;
 const t=[p.name,p.businessText,p.details].filter(Boolean).join(' ');
 const sub=g.subs.find(s=>s[0]===requestedBusinessSub);
 return g.match.test(t)&&(!requestedBusinessSub||Boolean(sub&&sub[2].test(t)));
}
function searchMatch(p,q){
 if(!q)return true;
 const hay=norm([p.name,p.details,p.address,p.category,p.labels,p.tags].join(' '));
 if(/\blgbtq\b|\bgay\b|\blesbian\b|\btrans\b|\btransgender\b|\bqueer\b|\bnonbinary\b/.test(q)){
   return /\blgbtq\b|\bgay\b|\blesbian\b|\btrans\b|\btransgender\b|\bqueer\b|\bnonbinary\b/.test(hay);
 }
 return hay.includes(q);
}
// Use the directory's published membership, including resources in several topics.
let resourceTopics=[];
const resourceTopicAvailability=new Map();
function applyResourceTopics(){
 const topicsByName=new Map();
 for(const {key,names} of resourceTopics){for(const name of names){const id=norm(name);if(!topicsByName.has(id))topicsByName.set(id,new Set());topicsByName.get(id).add(key);}}
 for(const place of places){if(['little-library','mini-food-pantry'].includes(place.category))continue;const topics=topicsByName.get(norm(place.name));if(topics)place.also=[...new Set([...(place.also||[]),...topics])];}
}
// Use the same underlying place inventory as render(), not the number of
// directory cards (many directory resources are phone/online services).
window.norwoodAvailableResourceTopics=async function(topics){
 await Promise.all(['business','resource'].map(loadDirectory));
 resourceTopics=topics;
 rebuildPlaces();
 const byTopic=new Map();
 for(const place of places){
  for(const key of [place.category,...(place.also||[])]){
   if(!key.startsWith('resource:'))continue;
   if(!byTopic.has(key))byTopic.set(key,new Set());
   byTopic.get(key).add(norm(place.name));
  }
 }
 resourceTopicAvailability.clear();
 for(const topic of topics){
  const mapped=byTopic.get(topic.key)||new Set();
  const directoryOnly=[...new Set((topic.directoryNames||[]).map(norm))].filter(name=>name&&!mapped.has(name));
  if(mapped.size||directoryOnly.length)resourceTopicAvailability.set(topic.key,{...topic,mappedCount:mapped.size,directoryOnlyCount:directoryOnly.length});
 }
 return [...resourceTopicAvailability.values()];
};
const directorySources={
 business:['NORWOOD_BUSINESSES','data/businesses-data.js?v=20261120-directory-category-fix'],
 resource:['NORWOOD_RESOURCES','data/resources-data.js?v=20270101-advocacy'],
 food:['NORWOOD_RESTAURANTS','data/restaurants-data.js?v=20261111-expanded']
};
const directoryPending=new Map();
function loadDirectory(key){
 const [global,src]=directorySources[key];
 if(Array.isArray(window[global]))return Promise.resolve();
 if(directoryPending.has(key))return directoryPending.get(key);
 const promise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=src;
  script.onload=()=>{if(Array.isArray(window[global]))resolve();else{script.remove();reject(Error('Directory unavailable: '+key));}};
  script.onerror=()=>{script.remove();reject(Error('Directory unavailable: '+key));};
  document.head.append(script);
 }).catch(err=>{directoryPending.delete(key);throw err;});
 directoryPending.set(key,promise);return promise;
}
function neededDirectories(q){
 if((!selectedCategories.size&&(q||requestedCategory==='all'))||requestedPlace)return ['business','resource','food'];
 const keys=new Set();
 for(const c of selectedCategories){
  if(c==='food')keys.add('food');
  if(['business','health','resource','civic','culture','school','worship','little-library','mini-food-pantry'].includes(c)||c.startsWith('resource:')||c.startsWith('care:')){keys.add('business');keys.add('resource');}
 }
 return [...keys];
}
rebuildPlaces();
if(eventDays){
 const latest=places.reduce((max,p)=>Math.max(max,Date.parse(p.eventStart)||todayMs),todayMs);
 eventDays.max=String(Math.ceil((latest-todayMs)/dayMs));
 eventDays.value=eventDays.max;
 eventDays.addEventListener('input',()=>render());
}
function currentPlaces(){
 const q=norm(search.value);
 const filterEvents=Boolean(eventDays&&selectedCategories.has('event'));
 const limit=todayMs+Number(eventDays?.value||0)*dayMs;
 if(eventFilter){
  eventFilter.hidden=!filterEvents;
  if(filterEvents){
   const label=new Date(limit).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'});
   eventThrough.value=label;
   eventDays.setAttribute('aria-valuetext',label);
  }
 }
 return places.filter(p=>(!selectedCategories.size||selectedCategories.has(p.category)||(Array.isArray(p.also)&&p.also.some(c=>selectedCategories.has(c))))
  &&(!filterEvents||p.category!=='event'||!p.eventStart||Date.parse(p.eventStart)<=limit)
  &&businessTaxonomyMatch(p)&&searchMatch(p,q));
}
async function geocode(p){
 if(Number.isFinite(p.lat)&&Number.isFinite(p.lng))return [p.lat,p.lng];
 const key=norm(p.address);
 if(geocodeCache[key])return geocodeCache[key];
 const u='https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&maxLocations=1&outFields=Match_addr,Addr_type&countryCode=USA&searchExtent=-71.27,42.14,-71.12,42.25&singleLine='+encodeURIComponent(p.address);
 try{
   const r=await fetch(u); if(!r.ok)throw Error(r.status);
   const j=await r.json(),c=j.candidates&&j.candidates[0];
   if(c&&c.location){const v=[c.location.y,c.location.x];geocodeCache[key]=v;localStorage.setItem('norwood-map-geocode-v2',JSON.stringify(geocodeCache));return v}
 }catch(e){}
 return null;
}
async function pooled(items,worker,limit=5){
 let i=0;const runners=Array.from({length:Math.min(limit,items.length)},async()=>{while(i<items.length){const idx=i++;await worker(items[idx],idx)}});await Promise.all(runners);
}
let gasReportsRequest;
function loadGasReports(){
 return gasReportsRequest ||= fetch('data/gas-prices.json',{cache:'no-store'})
  .then(r=>r.ok?r.json():Promise.reject()).then(data=>data.stations)
  .catch(()=>{gasReportsRequest=null;return null});
}
function gasPriceSummary(row){
 const price=Number(row?.regular);
 if(!(price>0))return 'No regular price recorded';
 const grade=row.fuel_reports?.regular;
 const date=new Date(grade?(grade.observed_at||grade.updated||grade.estimated_reported_at||''):(row.observed_at||row.updated||''));
 const when=Number.isFinite(date.getTime())?date.toLocaleString('en-US',{timeZone:'America/New_York',dateStyle:'medium',timeStyle:'short'}):'date unavailable';
 return 'Regular $'+price.toFixed(2)+'/gal · '+(grade?.observed_at?'Checked ':grade?.estimated_reported_at?'Reported around ':'Reported ')+when;
}
async function render(){
 const token=++renderToken,q=norm(search.value);
 cluster.clearLayers();list.innerHTML='';
 if(!selectedCategories.size&&!q&&requestedCategory!=='all'){
  count.textContent='Choose map layers';
  status.textContent='Select one or more categories, or search for a place. Only matching locations will load.';
  if(searchHelp)searchHelp.hidden=true;
  return;
 }
 const needed=neededDirectories(q);
 if(needed.some(key=>!Array.isArray(window[directorySources[key][0]]))){
  status.textContent='Loading directory locations…';count.textContent='Loading locations';
  try{await Promise.all(needed.map(loadDirectory));}catch(err){if(token===renderToken)status.textContent='Directory locations could not load. Change the selection or search to retry.';return;}
  if(token!==renderToken)return;
 }
 let gasReports=null;
 if(selectedCategories.has('gas')||selectedCategories.has('business')||q){gasReports=await loadGasReports();if(token!==renderToken)return;syncGasPlaces(gasReports||{});}
 rebuildPlaces();
 const shown=currentPlaces();
 if(searchHelp){
   const lgbtq=/\blgbtq\b|\bgay\b|\blesbian\b|\btrans\b|\btransgender\b|\bqueer\b|\bnonbinary\b/.test(q);
   const employment=selectedCategories.has('resource:employment');
   const directoryOnlyTopics=[...selectedCategories].map(key=>resourceTopicAvailability.get(key)).filter(topic=>topic?.directoryOnlyCount);
   searchHelp.hidden=!lgbtq&&!employment&&!directoryOnlyTopics.length;
   searchHelp.innerHTML=lgbtq?'<strong>Looking for LGBTQ+ support?</strong><br>Most LGBTQ+ services in the directory are regional, statewide, or online and do not have a Norwood street address, so they cannot be shown accurately as map pins. <a href="resources.html#lgbtq">See LGBTQ+ Support resources →</a>':'';
   if(employment)searchHelp.innerHTML += '<div><strong>Employment services</strong><ul><li><a href="https://www.mass.gov/info-details/massability-career-services">MassAbility vocational rehabilitation</a></li><li><a href="https://www.mass.gov/locations/masshire-norwood-career-center">MassHire Norwood career coaching and training</a></li><li><a href="https://www.jvs-boston.org/">JVS Boston job training</a></li><li><a href="https://www.mass.gov/how-to/apply-for-unemployment-insurance-benefits">Apply for Massachusetts unemployment benefits</a></li></ul><a href="resources.html#employment">All employment resources →</a></div>';
   if(directoryOnlyTopics.length){
    const section=document.createElement('div'),heading=document.createElement('strong');
    heading.textContent='More community resources';section.append(heading);
    const note=document.createElement('p');note.textContent='Some services are available without a public physical location listed on this map.';section.append(note);
    const links=document.createElement('ul');
    for(const topic of directoryOnlyTopics){
     const li=document.createElement('li'),link=document.createElement('a');
     link.href='resources.html#'+encodeURIComponent(topic.key.slice('resource:'.length));link.textContent=topic.label+' →';
     li.append(link);links.append(li);
    }
    section.append(links);searchHelp.append(section);
   }
 }
 if(shown.some(p=>p.category==='gas'))for(const p of shown.filter(p=>p.category==='gas'))p.details=gasReports?gasPriceSummary(gasReports[p.priceKey]):'Gas prices temporarily unavailable';
 if(!shown.length&&[...selectedCategories].some(key=>resourceTopicAvailability.get(key)?.directoryOnlyCount)){
  count.textContent='No mapped locations in this view';
  status.textContent='See the resource directory links below for services without mapped locations.';
  return;
 }
 count.textContent=shown.length+' place'+(shown.length===1?'':'s')+' in this view';
 status.innerHTML='Plotting locations… <span class="map-progress" id="mapProgress">0 of '+shown.length+' mapped</span>';
 const cards=new Map(),markers=[],progress=document.querySelector('#mapProgress');
 let previousGroup='';shown.sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name));shown.forEach((p,i)=>{if(p.category!==previousGroup){previousGroup=p.category;const heading=document.createElement('div');heading.className='map-results-group';heading.textContent=({park:'Parks & recreation',food:'Restaurants & food',athletic:'Athletic fields & playgrounds',resource:'Community resources',civic:'Government & municipal',historic:'Historic sites',school:'Schools',business:'Local businesses',gas:'Gas stations',health:'Health & support',event:'Upcoming events',transit:'Transit','little-library':'Little Libraries','mini-food-pantry':'Little Food Pantries'}[p.category]||p.category);list.appendChild(heading)}
  const b=document.createElement('button');b.className='place-card';b.setAttribute('aria-pressed','false');b.innerHTML='<b>'+esc(p.name)+publicSchoolMark(p)+'</b><span>'+esc(p.address)+'</span><small>'+esc(p.details||p.category)+'</small>';list.appendChild(b);cards.set(p,b);
 });
 let done=0,mapped=0;
 await pooled(shown,async p=>{
   const ll=await geocode(p);done++;if(token!==renderToken)return;
   if(ll){
     mapped++;const m=L.marker(ll).bindPopup(popup(p));if(p.category==='gas'&&p.details.startsWith('Regular $'))m.bindTooltip(p.details.split(' · ')[0],{permanent:selectedCategories.has('gas'),direction:'top'});cluster.addLayer(m);markers.push(m);
     cards.get(p)?.addEventListener('click',()=>{activePlaceKey=norm(p.name+' '+p.address);document.querySelectorAll('.place-card').forEach(card=>{const active=card===cards.get(p);card.classList.toggle('is-selected',active);card.setAttribute('aria-pressed',String(active))});map.setView(ll,16);m.openPopup()});if(activePlaceKey===norm(p.name+' '+p.address)){cards.get(p)?.classList.add('is-selected');cards.get(p)?.setAttribute('aria-pressed','true')}
   }else cards.get(p)?.classList.add('unmapped');
   if(progress)progress.textContent=done+' of '+shown.length+' checked · '+mapped+' mapped';
 },6);
 if(token!==renderToken)return;
 status.textContent=mapped+' mapped'+(shown.length-mapped?' · '+(shown.length-mapped)+' could not be located automatically':'')+' · click a place to center the map.';
 if((!selectedCategories.size&&!q)||(selectedCategories.has('gas')&&requestedCategory==='gas'&&!q)){map.fitBounds(NORWOOD_BOUNDS,{padding:[8,8]});}
 else if(markers.length>1){const g=L.featureGroup(markers);map.fitBounds(g.getBounds().pad(.08),{maxZoom:14})}
 else if(markers.length===1)map.setView(markers[0].getLatLng(),16);
}
category?.addEventListener('change',()=>{filter=category.value;selectedCategories=new Set(filter&&filter!=='all'?[filter]:[]);render();});
window.addEventListener('norwood:map-categories',e=>{selectedCategories=new Set(e.detail?.categories||[]);filter=selectedCategories.size===1?[...selectedCategories][0]:'all';render();});
let searchTimer;search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(render,180)});

async function fetchGeoJSON(url){const r=await fetch(url);if(!r.ok)throw Error(r.status);return r.json()}
function boundaryStyle(kind){return kind==='town'?{color:'#003B71',weight:4,fill:false,opacity:.9}:{color:'#a36d00',weight:2,fillColor:'#f2c100',fillOpacity:.08,opacity:.85}}
// Shared precinct edges occur twice. Join the remaining edges into perimeter rings.
function electionPerimeter(data){
 const edges=new Map(), points=new Map();
 for(const feature of data.features){
  const {type,coordinates}=feature.geometry;
  const polygons=type==='Polygon'?[coordinates]:coordinates;
  for(const polygon of polygons)for(const ring of polygon){
   for(let i=1;i<ring.length;i++){
    const a=ring[i-1].slice(0,2), b=ring[i].slice(0,2);
    const first=a.join(','), second=b.join(',');
    if(first===second)continue;
    const key=[first,second].sort().join('|');
    if(edges.has(key))edges.delete(key);
    else edges.set(key,[first,second]);
    points.set(first,[a[1],a[0]]);points.set(second,[b[1],b[0]]);
   }
  }
 }
 const neighbors=new Map();
 for(const [a,b] of edges.values()){
  if(!neighbors.has(a))neighbors.set(a,new Set());
  if(!neighbors.has(b))neighbors.set(b,new Set());
  neighbors.get(a).add(b);neighbors.get(b).add(a);
 }
 const rings=[];
 while(neighbors.size){
  let point=neighbors.keys().next().value;
  const ring=[points.get(point)];
  while(neighbors.has(point)){
   const next=neighbors.get(point).values().next().value;
   neighbors.get(point).delete(next);neighbors.get(next).delete(point);
   if(!neighbors.get(point).size)neighbors.delete(point);
   if(!neighbors.get(next).size)neighbors.delete(next);
   point=next;ring.push(points.get(point));
  }
  rings.push(ring);
 }
 return L.polyline(rings,{...boundaryStyle('town'),interactive:false,smoothFactor:0});
}
let votingOutline;
function syncOutline(){
 const selected=document.querySelector('#townBoundary').checked;
 const electoral=boundaryLayers.precincts&&map.hasLayer(boundaryLayers.precincts);
 for(const layer of [boundaryLayers.town,votingOutline])if(layer)map.removeLayer(layer);
 const outline=electoral?votingOutline:boundaryLayers.town;
 if(selected&&outline)outline.addTo(map);
}
async function toggleTownBoundary(on){
 const box=document.querySelector('#boundaryStatus');
 if(!on||boundaryLayers.town||(votingOutline&&boundaryLayers.precincts)){syncOutline();return}
 if(box)box.textContent='Loading Norwood town boundary…';
 try{
  const url="https://services1.arcgis.com/hGdibHYSPO59RG1h/ArcGIS/rest/services/Massachusetts_Municipalities_Hosted/FeatureServer/0/query?where="+encodeURIComponent("TOWN='NORWOOD'")+"&outFields=TOWN&returnGeometry=true&outSR=4326&f=geojson";
  const gj=await fetchGeoJSON(url);
  boundaryLayers.town=L.geoJSON(gj,{style:boundaryStyle('town'),onEachFeature:(f,l)=>l.bindPopup('<b>Town of Norwood boundary</b><br>MassGIS municipal boundary')});
  syncOutline();
  if(box)box.textContent='Town boundary shown from MassGIS.';
 }catch(e){if(box)box.textContent='The town boundary could not be loaded right now.'}
}
// Norwood Town Clerk polling-location directory, checked November 5, 2026.
const precinctPollingPlaces = {
  1: 'Oldham School, 165 Prospect St.',
  2: 'Oldham School, 165 Prospect St.',
  3: 'Civic Center, 165 Nahatan St.',
  4: 'Cleveland School, 33 George F. Willet Pkwy.',
  5: 'Civic Center, 165 Nahatan St.',
  6: 'Balch School, 1168 Washington St.',
  7: 'Balch School, 1168 Washington St.',
  8: 'Callahan School, 90 Garfield Ave.',
  9: 'Prescott School, 66 Richland Rd.'
};
function precinctPopup(number) {
  const members = typeof currentTownMeetingMembers === 'undefined' ? [] : currentTownMeetingMembers[number] || [];
  const location = precinctPollingPlaces[number];
  return '<strong>Norwood Precinct ' + esc(number) + '</strong><p><b>Polling place</b><br>' +
    esc(location || 'See official lookup') + '<br><a href="https://www.norwoodma.gov/departments/town_clerk_and_accountant/voting_and_elections/departments/town_clerk_and_accountant/voting.php" target="_blank" rel="noopener">Town Clerk polling locations ↗</a><br><a href="https://www.sec.state.ma.us/WhereDoIVoteMA/" target="_blank" rel="noopener">Confirm your current polling place ↗</a></p>' +
    '<b>District ' + esc(number) + ' Town Meeting representatives</b><br>' +
    '<a href="town-meeting-archive.html?district=' + encodeURIComponent(number) + '#repDistrict">' +
    (members.length ? 'View all ' + members.length + ' members' : 'View district roster') + '</a>';
}
// Keep the normal label center if its badge clears every edge. Otherwise use
// the nearest clear interior sample, or the roomiest one in a narrow precinct.
function precinctLabelPosition(feature, layer) {
  const center = layer.getCenter();
  const origin = map.project(center);
  const geometry = feature.geometry;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let best = origin, bestClearance = -Infinity, bestMove = Infinity;
  const clearanceNeeded = 26;
  for (const polygon of polygons) {
    const rings = polygon.map(ring => ring.map(([lng, lat]) => map.project([lat, lng])));
    const bounds = L.bounds(rings[0]);
    function consider(point) {
      let inside = false, clearance = Infinity;
      for (const ring of rings) {
        for (let i = 1; i < ring.length; i++) {
          const a = ring[i - 1], b = ring[i];
          if ((a.y > point.y) !== (b.y > point.y) &&
              point.x < a.x + (point.y - a.y) * (b.x - a.x) / (b.y - a.y)) inside = !inside;
          clearance = Math.min(clearance, L.LineUtil.pointToSegmentDistance(point, a, b));
        }
      }
      if (!inside) return;
      const score = Math.min(clearance, clearanceNeeded);
      const move = point.distanceTo(origin);
      if (score > bestClearance || (score === bestClearance && move < bestMove)) {
        best = point; bestClearance = score; bestMove = move;
      }
    }
    consider(origin);
    if (bestClearance === clearanceNeeded && bestMove === 0) return center;
    const size = bounds.getSize();
    for (let row = 0; row < 24; row++) {
      for (let col = 0; col < 24; col++) {
        consider(L.point(bounds.min.x + size.x * (col + 0.5) / 24,
                         bounds.min.y + size.y * (row + 0.5) / 24));
      }
    }
  }
  return map.unproject(best);
}
let precinctRequest;
async function togglePrecincts(on){
 const box=document.querySelector('#boundaryStatus');
 if(!on){if(boundaryLayers.precincts){map.removeLayer(boundaryLayers.precincts)}syncOutline();if(document.querySelector('#townBoundary').checked&&!boundaryLayers.town)toggleTownBoundary(true);return}
 if(boundaryLayers.precincts){boundaryLayers.precincts.addTo(map);syncOutline();if(box)box.textContent='Norwood voting precincts';return}
 if(box)box.textContent='Loading Norwood voting precincts…';
 try{
  const url="https://services1.arcgis.com/hGdibHYSPO59RG1h/ArcGIS/rest/services/All_Legislative_Layers_and_combined_for_popups_WFL1/FeatureServer/3/query?where="+encodeURIComponent("UPPER(TOWN)='NORWOOD'")+"&outFields=PRECINCT,WP_NAME,TOWN&returnGeometry=true&outSR=4326&f=geojson";
  precinctRequest ||= fetchGeoJSON('data/norwood-voting-precincts.geojson').catch(()=>fetchGeoJSON(url));
  const gj=await precinctRequest;
  if(boundaryLayers.precincts)return;
  if(!gj?.features?.length)throw Error('No Norwood precincts returned');
  if(!document.querySelector('#votingPrecincts').checked)return;
  votingOutline=electionPerimeter(gj);
  const precinctKeys=[...new Set(gj.features.map(f=>String(f.properties?.PRECINCT??f.properties?.WP_NAME??'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  const precinctPalette=['#e76f51','#2a9d8f','#e9c46a','#6c63a8','#4c9f70','#d45b8c','#3f88c5','#b7791f','#7a9e35','#a85570','#0f8b8d','#e07a5f'];
  const precinctColors=new Map(precinctKeys.map((key,i)=>[key,precinctPalette[i%precinctPalette.length]]));
  boundaryLayers.precincts=L.geoJSON(gj,{style:f=>{const a=f.properties||{},key=String(a.PRECINCT??a.WP_NAME??'').trim();return{smoothFactor:0,color:'#17384d',weight:3,opacity:1,fillColor:precinctColors.get(key)||'#6b7280',fillOpacity:.58}},onEachFeature:(f,l)=>{const a=f.properties||{},number=String(a.PRECINCT||'').trim();if(number){
    const positionLabel = () => l.getTooltip().setLatLng(precinctLabelPosition(f,l));
    l.on('tooltipopen',positionLabel);
    l.on('add',()=>map.on('zoomend',positionLabel));
    l.on('remove',()=>map.off('zoomend',positionLabel));
    l.bindTooltip(number,{permanent:true,direction:'center',className:'precinct-number-label',opacity:1});
  }l.bindPopup(()=>precinctPopup(String(Number(number)) || number),{maxHeight:230,maxWidth:290})}}).addTo(map);
  syncOutline();
  if(box)box.textContent='Norwood voting precincts · Town outline follows the perimeter of the 2022 voting districts in this view.';
 }catch(e){
  precinctRequest=null;
  const toggle=document.querySelector('#votingPrecincts');
  if(toggle.checked){toggle.checked=false;if(box)box.textContent='Could not load precincts. Select Voting precincts to retry.'}
 }
}


let alprLayer=null,alprLoadPromise=null;
const alprToggle=document.querySelector('#alprToggle'),alprStatus=document.querySelector('#alprStatus'),alprHelp=document.querySelector('#alprHelp');
async function ensureAlprLayer(){
 if(alprLayer)return alprLayer;
 if(!alprLoadPromise){
  alprLoadPromise=(async()=>{
   if(!L.vectorGrid?.protobuf)throw Error('The map layer renderer did not load');
   const tileJson=await fetchGeoJSON('https://tiles.dontgetflocked.com/cameras-us-hourly.json');
   const tileUrl=tileJson.tiles?.[0];
   if(!tileUrl)throw Error('The camera feed did not provide a tile URL');
   const layer=L.vectorGrid.protobuf(tileUrl,{
    vectorTileLayerStyles:{cameras:()=>({fill:true,fillColor:'#cf3d36',fillOpacity:.95,stroke:true,color:'#fff',weight:1.5,radius:6})},
    interactive:true,
    maxNativeZoom:14,
    attribution:'ALPR camera locations &copy; OpenStreetMap contributors via DeFlock',
    getFeatureId:f=>f.properties?.osmId
   });
   layer.on('click',e=>{
    const p=e.layer?.properties||{},details=[];
    if(p.brand)details.push('<b>Brand:</b> '+esc(p.brand));
    if(p.operator)details.push('<b>Operator:</b> '+esc(p.operator));
    if(p.directionCardinal)details.push('<b>Direction:</b> '+esc(p.directionCardinal));
    const osmType=p.osmType==='way'?'way':'node';
    const osmId=Number(p.osmId);
    if(Number.isSafeInteger(osmId)&&osmId>0)details.push('<a href="https://www.openstreetmap.org/'+osmType+'/'+osmId+'" target="_blank" rel="noopener">Open this map record in OpenStreetMap ↗</a>');
    const body='<div class="map-popup"><h3>ALPR camera</h3><p>Community-mapped location from OpenStreetMap.</p>'+(details.length?'<p>'+details.join('<br>')+'</p>':'')+'</div>';
    L.popup().setLatLng(e.latlng).setContent(body).openOn(map);
   });
   alprLayer=layer;
   return layer;
  })().catch(err=>{alprLoadPromise=null;throw err});
 }
 return alprLoadPromise;
}
async function toggleAlpr(on){
 if(!on){if(alprLayer)map.removeLayer(alprLayer);if(alprStatus)alprStatus.textContent='ALPR camera layer is off. Community-mapped coverage may be incomplete.';return}
 if(alprStatus)alprStatus.textContent='Loading community-mapped ALPR camera locations…';
 try{
  const layer=await ensureAlprLayer();
  if(alprToggle?.checked)layer.addTo(map);
  if(alprStatus)alprStatus.textContent='Showing community-mapped ALPR cameras. Coverage may be incomplete; select a marker for available details.';
 }catch(err){
  if(alprStatus)alprStatus.textContent='ALPR camera locations could not be loaded right now. Please try again later.';
  console.warn('ALPR camera layer failed to load',err);
 }
}
alprToggle?.addEventListener('change',e=>toggleAlpr(e.target.checked));
alprHelp?.addEventListener('click',()=>{
 const open=alprHelp.getAttribute('aria-expanded')==='true';
 alprHelp.setAttribute('aria-expanded',String(!open));
});
document.querySelector('#locateMe')?.addEventListener('click',()=>{
 if(!navigator.geolocation){alert('Location is not available in this browser.');return}
 navigator.geolocation.getCurrentPosition(pos=>{
  const ll=[pos.coords.latitude,pos.coords.longitude];
  if(userMarker)map.removeLayer(userMarker);
  userMarker=L.circleMarker(ll,{radius:9,weight:3,color:'#003B71',fillColor:'#F2C100',fillOpacity:1}).addTo(map).bindPopup('<b>Your approximate location</b>').openPopup();map.setView(ll,15);
 },()=>alert('Your location was not shared. You can still browse the map normally.'),{enableHighAccuracy:false,timeout:8000});
});
const townBoundaryToggle=document.querySelector('#townBoundary');
townBoundaryToggle?.addEventListener('change',e=>toggleTownBoundary(e.target.checked));
if(townBoundaryToggle?.checked)toggleTownBoundary(true);
document.querySelector('#votingPrecincts')?.addEventListener('change',e=>togglePrecincts(e.target.checked));
render().then(async()=>{if(!requestedPlace)return;const target=places.find(p=>norm(p.name)===norm(requestedPlace))||currentPlaces()[0];if(!target)return;const ll=await geocode(target);if(!ll)return;map.setView(ll,16);for(const layer of cluster.getLayers()){if(layer.getLatLng&&layer.getLatLng().distanceTo(L.latLng(ll))<5){layer.openPopup();break;}}});
})();