(()=>{
 const input=document.querySelector('#siteSearch'),box=document.querySelector('#siteSearchResults'),form=document.querySelector('#siteSearchForm');
 if(!input||!box||!form)return;
 window.NorwoodSiteSearch=window.NorwoodSiteSearch||{};
 const resultsPage=document.body.classList.contains('search-results-page');
 const howDoPage=document.body.classList.contains('how-do-page');
 let submitted=resultsPage;
 let archiveRequest=0, archiveTextPromise=null, visibleLimit=30;
 const archiveNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 async function archiveHasMatch(raw){
  const q=archiveNorm(raw);if(!q)return false;
  try{if(!archiveTextPromise)archiveTextPromise=fetch('town-meeting-archive.html',{cache:'default'}).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(html=>[...new DOMParser().parseFromString(html,'text/html').querySelectorAll('.meeting')].map(m=>archiveNorm([m.textContent,m.getAttribute('data-source-index')||'',...[...m.querySelectorAll('[data-videos]')].map(x=>x.getAttribute('data-videos')||'')].join(' ')))).catch(e=>{archiveTextPromise=null;throw e});return (await archiveTextPromise).some(t=>t.includes(q));}catch(e){return false;}
 }
 function insertArchiveBridge(raw){
  const request=++archiveRequest;
  archiveHasMatch(raw).then(hit=>{if(request!==archiveRequest||archiveNorm(input.value)!==archiveNorm(raw)||!hit)return;const links=[...box.querySelectorAll(':scope > a')];if(box.querySelector('.town-meeting-search-bridge'))return;const a=document.createElement('a');a.className='town-meeting-search-bridge';a.href='town-meeting-archive.html?q='+encodeURIComponent(raw);a.innerHTML='<b>📜 Town Meeting Archive — Matching records found →</b><small>View relevant archive records for “'+esc(raw)+'” →</small>';const sixth=links[5];if(sixth)box.insertBefore(a,sixth);else{const google=box.querySelector('.site-search-google');box.insertBefore(a,google||null);}});
 }
 const pages=[
  {name:'Jobs in Norwood',url:'jobs.html',type:'Jobs & employment',text:'jobs employment hiring careers full time part time openings apply local employers'},
  {name:'Fundraisers & Giving',url:'fundraising.html',type:'Fundraisers',text:'fundraising fundraisers charity donation benefit giving drives nonprofits community support'},
  {name:'Games & Shenanigans',url:'games.html',type:'Games & Shenanigans',text:'games local challenges trivia pizza passport bar crawl bingo'},
  {name:'Pizza Passport',url:'pizza-passport.html',type:'Games & Shenanigans',text:'pizza passport pizzeria stamps challenge local game'},
  {name:'Bar Crawl Bingo',url:'bar-crawl-bingo.html',type:'Games & Shenanigans',text:'bar crawl bingo local game venues certificate'},
  {name:'Town Departments & Municipal Services Directory',url:'unofficialsitemap.html',type:'Town Government',text:'unofficial town sitemap departments municipal services records permits official website'},
  {name:'The Norwood.ma Feed',url:'tv/index.html',type:'Norwood.ma TV',text:'live web feed television photos news weather events screen saver'},
  {name:'The Conflict Contraption',url:'conflict-contraption.html',type:'Games & Shenanigans',text:'conflict contraption interactive game communication disagreements perspectives Norwood game'},
  {name:'Pizza in Norwood',url:'restaurants-pizza.html',type:'Food & Drink',text:'pizza pizzeria pizza places slices takeout delivery Norwood'},
  {name:'Pizza & Italian Restaurants in Norwood',url:'restaurants-pizza-italian.html',type:'Food & Drink',text:'pizza Italian restaurant pasta pizzeria Norwood'},
  {name:'Italian Restaurants in Norwood',url:'restaurants-italian.html',type:'Food & Drink',text:'Italian restaurants pasta pizza subs Norwood'},
  {name:'Breakfast Cafes in Norwood',url:'restaurants-breakfast-cafes.html',type:'Food & Drink',text:'breakfast cafe cafes coffee brunch pancakes eggs Norwood'},
  {name:'Breakfast in Norwood',url:'restaurants-breakfast.html',type:'Food & Drink',text:'breakfast cafes coffee brunch pancakes eggs Norwood'},
  {name:'Lunch in Norwood',url:'restaurants-lunch.html',type:'Food & Drink',text:'lunch restaurants sandwiches fast casual Norwood'},
  {name:'Dinner in Norwood',url:'restaurants-dinner.html',type:'Food & Drink',text:'dinner restaurants meals takeout Norwood'},
  {name:'Indian & South Asian Restaurants in Norwood',url:'restaurants-indian-south-asian.html',type:'Food & Drink',text:'Indian South Asian restaurants curry Nepalese Pakistani Norwood'},
  {name:'Asian Restaurants in Norwood',url:'restaurants-asian.html',type:'Food & Drink',text:'Asian restaurants Chinese Japanese Thai Korean Vietnamese Norwood'},
  {name:'Gluten-Free Options in Norwood',url:'restaurants-gluten-free-options.html',type:'Food & Drink',text:'gluten free GF food restaurant dining Norwood'},
  {name:'Mexican & Latin Restaurants in Norwood',url:'restaurants-mexican-latin.html',type:'Food & Drink',text:'Mexican Latin restaurants tacos burritos Norwood'},

  {name:'Norwood Trails Map',url:'trails.html',type:'Parks & Recreation',text:'Norwood trails trail map walking hiking biking brochures trailheads Meadow Street Germany Brook Pine Forest Vanderbilt Bernie Cooper Shattuck Willett Endean Hawes Tiot Trails Advisory Committee'},
  {name:'Norwood Trading & Supply',url:'nts.html',type:'Norwood.ma Shop',text:'Norwood Trading and Supply NTS apparel shirts clothing branded collection store merchandise Norwood'},
  {name:'Norwood Town Meeting & Archive',url:'town-meeting-archive.html',type:'Town Government',text:'town meeting archive articles votes attendance representatives agendas minutes warrant videos records members historical Norwood civic meetings'},
  {name:'Explore Norwood',url:'explore.html',type:'Explore',text:'things to do restaurants live music parks trails family activities entertainment nearby destinations local favorites'},
  {name:'Norwood Opportunity Center',url:'opportunity-center.html',type:'Grants & Opportunities',text:'grant grants opportunity opportunities funding scholarship scholarships community funding local Norwood open applications resources'},

  {name:'Norwood Elections & Voter Guide',url:'elections.html',type:'Elections & Voting',text:'election elections voter voters guide voting vote ballot sample ballot polling place polls precinct early voting absentee mail in ballot registration voter registration election day November 3 2026 Norwood town clerk Massachusetts state election where do I vote election protection'},
  {name:'Understanding Norwood Town Government',url:'government-guide.html',type:'Town Government',text:'government guide departments boards committees members contacts FAQs bylaws charter budgets annual reports selectmen general manager town meeting'},
  {name:'Artists, Crafters & Artisans',url:'artists-crafters-artisans.html',type:'Things to Do',text:'artists art crafters crafts artisans makers jewelry jewellery painting painters photography photographers glass textiles fiber handmade SONO Arts Norwood Space Center Winsmith Maple Roots Creative Melissa Adams'},
  {name:'Things to Do',url:'things.html',type:'Things to Do',text:'activities entertainment explore parks recreation'},
  {name:'Museum passes & discounts',url:'museum-discounts.html',type:'Things to Do',text:'museum pass passes discount discounts free admission cheap attractions library Morrill EBT SNAP WIC ConnectorCare Card to Culture Museums for All Bank of America Museums on Us credit card zoo aquarium science museum MFA ICA'},
  {name:'Norwood Trivia',url:'norwood-trivia.html',type:'Explore',text:'trivia history facts notable residents movies filmed local history'},
  {name:'How Townie Are You?',url:'how-townie-are-you.html',type:'Local Quiz & Game',text:'quiz quizzes Norwood townie townies local quiz local game fun quiz fun game trivia community game Norwood knowledge history resident experiences score challenge test'},
  {name:'Fishing & boating',url:'fishing-boating.html',type:'Things to Do',text:'kayak canoe paddling launch fishing boat water Ellis Pond'},
  {name:'Swimming',url:'swimming.html',type:'Things to Do',text:'pool swim swimming lessons Hawes Father Mac beach'},
  {name:'Trails, Parks, Hiking & biking',url:'parks-trails.html',type:'Things to Do',text:'parks park playground playgrounds fields trail trails walking hiking hike biking bike bicycle maps brochures trails advisory committee cycling clubs bike shops Hawes Father Macs McAleer Ellis Balch Callahan Cleveland Doherty Murphy Oldham Prescott Wilson Winslow Endean Alevizos Bernie Cooper Shattuck Hennessey Germany Brook Meadow Vanderbilt Pine Tree Forest Tiot Blue Hills Moose Hill Trustees AMC MassBike Charles River Wheelers'},
  {name:'Youth Softball',url:'sports-recreation.html#youth-softball',type:'Youth Sports',text:'youth sports leagues kids children registration clinics softball pitching hitting fielding Norwood Youth Softball'},
  {name:'Youth Baseball',url:'sports-recreation.html#youth-baseball',type:'Youth Sports',text:'youth sports leagues kids children registration clinics baseball Little League Babe Ruth'},
  {name:'Youth Soccer',url:'sports-recreation.html#youth-soccer',type:'Youth Sports',text:'youth sports leagues kids children registration clinics soccer intramural travel'},
  {name:'Youth Basketball',url:'sports-recreation.html#youth-basketball',type:'Youth Sports',text:'youth sports leagues kids children registration clinics basketball in town travel'},
  {name:'Youth Football & Cheer',url:'sports-recreation.html#youth-football-cheer',type:'Youth Sports',text:'youth sports leagues kids children registration clinics football cheer flag football'},
  {name:'Youth Hockey & Skating',url:'sports-recreation.html#youth-hockey-skating',type:'Youth Sports',text:'youth sports leagues kids children registration clinics hockey skating Nuggets learn to skate'},
  {name:'Youth Lacrosse',url:'sports-recreation.html#youth-lacrosse',type:'Youth Sports',text:'youth sports leagues kids children registration clinics lacrosse girls boys'},
  {name:'Youth Golf',url:'sports-recreation.html#youth-golf',type:'Youth Sports',text:'youth sports leagues kids children registration clinics golf junior PGA'},
  {name:'Youth Sports & Leagues',url:'sports-recreation.html#youth',type:'Youth Sports',text:'youth sports youth leagues kids sports children sports teams registration clinics softball baseball soccer basketball football cheer hockey skating lacrosse golf adaptive inclusive multi sport'},
  {name:'Adult Sports & Fitness',url:'sports-recreation.html#adult',type:'Sports & Recreation',text:'adult sports leagues fitness classes pickleball volleyball drop in recreation'},
  {name:'Places to Play',url:'sports-recreation.html#places',type:'Sports & Recreation',text:'fields courts pools facilities skating golf archery'},
  {name:'Sports & recreation',url:'sports-recreation.html',type:'Things to Do',text:'sports youth adult pickleball golf soccer baseball basketball hockey lacrosse ninja climbing obstacle'},
  {name:'Tennis courts in Norwood',url:'parks-trails.html#tennis-courts',type:'Parks & recreation',text:'tennis tennis courts public courts Norwood High School NHS Coakley Ivatts Hawes Washington Street Nichols Street racket racquet recreation'},
  {name:'Doherty Park & Field',url:'parks-trails.html',type:'Parks & recreation',text:'Doherty Park Doherty Field Brewster Drive playground Little League baseball hardcourt recreation park field'},
  {name:'Get involved',url:'get-involved.html',type:'Community',text:'volunteer volunteering service hours teen youth civic poll worker election elections boards committees town meeting run for office food pantry trails cleanup community service'},
  {name:'Living in Norwood — Homes & Real Estate',url:'real-estate.html',type:'Moving & Real Estate',text:'moving move relocate relocation living homes houses real estate homebuyer buyers property recent sales schools elementary school lookup taxes utilities commute transit community culture religion religious houses worship nonprofits organizations events agent realtor mortgage calculator'},
  {name:'Business Directory',url:'businesses.html',type:'Businesses',text:'business businesses directory shops stores services contractors trades professional real estate agents groceries supermarkets hotels banks salons automotive local business'},
  {name:'Restaurants & Food',url:'restaurants.html',type:'Food & Drink',text:'restaurants dining food takeout dinner lunch breakfast brunch pizza italian indian asian mexican gluten free international grocers'},
  {name:'Norwood Super Map',url:'map.html',type:'Map',text:'map explore property records property assessments parcels zoning deeds public wifi gas prices power outages traffic aircraft crashes crime parks trails athletic fields schools playgrounds government historic restaurants parking businesses resources transit events landmarks voting precincts nature sightings eBird iNaturalist'},
  {name:'News',url:'news.html',type:'News',text:'news local news Norwood Record community updates town police public works schools headlines'},
  {name:'Norwood.ma Screensavers',url:'screensavers.html',type:'Explore',text:'Roku Mac Windows screensaver screen saver Norwood.ma TV television streaming store download install theme photos news weather events traffic transit fundraisers'},
  {name:'Discover Norwood',url:'discover.html',type:'Explore',text:'discover community guides local places resources Norwood'},
  {name:'Contact Norwood.ma',url:'contact.html',type:'Norwood.ma',text:'contact submit suggestion correction event organization volunteer opportunity feedback'},
  {name:'About Norwood.ma',url:'about.html',type:'Norwood.ma',text:'about editorial standards independent community site not town government methodology corrections sources'},
  {name:'Support Norwood.ma',url:'contact.html',type:'Norwood.ma',text:'support donate sponsor sponsorship advertising community site'},
  {name:'Norwood Weather & Forecast',url:'weather.html',type:'Weather',text:'weather forecast 02062 temperature rain snow storm radar National Weather Service NWS local weather'},
  {name:'Official Town Updates',url:'town-updates.html',type:'Town Updates',text:'official public service updates town departments police public works DPW Norwood Light government notices announcements'},
  {name:'Live Music in Norwood',url:'live-music.html',type:'Things to Do',text:'live music bands concerts performances venues restaurants breweries pubs entertainment'},
  {name:'Gas Prices in Norwood',url:'gas-prices.html',type:'Transportation',text:'gas gasoline fuel prices stations cheapest regular premium diesel compare'},
  {name:'Credits',url:'credits.html',type:'Norwood.ma',text:'credits sources acknowledgments attribution community information'},
  {name:'Transit',url:'transit.html',type:'Transit',text:'train commuter rail bus MBTA Windsor Gardens Norwood Central Norwood Depot 34E schedules'},
  {name:'What’s Happening',url:'events.html',type:'Events',text:'events calendar music trivia community town common elections school theatre marching band fundraiser'},
  {name:'Calendars',url:'events.html?calendars=open#calendarPicker',type:'Calendars',text:'town meetings schools community events subscribe calendar'},
  {name:'Local Resources',url:'resources.html',type:'Resources',text:'services organizations health housing youth seniors disability community'},
  {name:'Food & Basic Needs',url:'resources.html#basic-needs',type:'Resource category',text:'food assistance pantry groceries meals SNAP WIC hunger clothing diapers hygiene basic needs',norwoodPage:true,resourceCategory:true},
  {name:'Housing & Utilities',url:'resources.html#housing',type:'Resource category',text:'housing rent rental tenant eviction RAFT shelter utilities electric heat energy assistance',norwoodPage:true,resourceCategory:true},
  {name:'Disability, Mental Health & Addiction',url:'resources.html#health',type:'Resource category',text:'disability accessibility mental health behavioral health crisis addiction recovery substance autism deaf blind',norwoodPage:true,resourceCategory:true},
  {name:'Domestic Violence Support',url:'resources.html#domestic-violence',type:'Resource category',text:'domestic violence partner violence abuse safety planning shelter restraining order survivor',norwoodPage:true,resourceCategory:true},
  {name:'Immigration & ICE Help',url:'resources.html#immigration',type:'Resource category',text:'ICE immigration immigrant deportation detention detained asylum refugee visa citizenship naturalization legal rights undocumented newcomer migrant enforcement',norwoodPage:true,resourceCategory:true},
  {name:'Legal Help & Advocacy',url:'resources.html#legal',type:'Resource category',text:'legal lawyer attorney legal aid rights advocacy court civil law tenant immigration benefits',norwoodPage:true,resourceCategory:true},
  {name:'Safety & Crisis Help',url:'resources.html#safety',type:'Resource category',text:'safety crisis emergency victim support violence abuse hotline shelter crisis help',norwoodPage:true,resourceCategory:true},
  {name:'LGBTQ+ Support',url:'resources.html#lgbtq',type:'Resource category',text:'LGBTQ gay lesbian bisexual transgender trans queer nonbinary support youth community',norwoodPage:true,resourceCategory:true},

  {name:'How Do I?',url:'how-do-i.html',type:'Help & answers',text:'how do i questions answers town services help permits schools safety food housing utilities trash recreation'},
  {name:'Utilities & Home Energy',url:'utilities.html',type:'Home services',text:'utilities electric electricity Norwood Light water sewer natural gas gas internet broadband cable TV heating oil fuel oil prices propane home energy'},
  {name:'Trash & Recycling',url:'trash-recycling.html',type:'Town services',text:'trash garbage rubbish waste recycling recycle pickup collection curbside cart bins red yellow route schedule calendar holiday delay DPW public works WM waste management compost composting food scraps Black Earth Winter Street recycling facility swap shop bulk bulky items hazardous waste household hazardous waste HHW leaves leaf bags brush yard waste Christmas tree trees mattress mattresses styrofoam rigid plastic metal mercury fluorescent bulbs textiles clothing books electronics e-waste television TV batteries paint oil tires construction debris missed pickup cart repair cart replacement additional cart service day disposal dump transfer station'}
 ];
 const townCanonical=[
  {name:'Norwood Health Department',url:'https://www.norwoodma.gov/departments/health/index.php',type:'Official Town department',text:'health department board of health public health permits inspections vaccines food safety septic tobacco'},
  {name:'Norwood Building Department',url:'https://www.norwoodma.gov/departments/building/index.php',type:'Official Town department',text:'building department building permit permits inspector inspection code construction electrical plumbing gas'},
  {name:'Norwood Public Works (DPW)',url:'https://www.norwoodma.gov/departments/public_works/index.php',type:'Official Town department',text:'dpw public works trash recycling roads streets snow water sewer highway engineering'},
  {name:'Norwood Police Department',url:'https://www.norwoodma.gov/departments/police/index.php',type:'Official Town department',text:'police department public safety reports records traffic animal control'},
  {name:'Norwood Fire Department',url:'https://www.norwoodma.gov/departments/fire/index.php',type:'Official Town department',text:'fire department fire prevention permits inspections ambulance ems emergency'},
  {name:'Norwood Town Clerk',url:'https://www.norwoodma.gov/departments/town_clerk/index.php',type:'Official Town department',text:'town clerk elections voting voter registration dog license licenses vital records birth death marriage town meeting'},
  {name:'Norwood Engineering Department',url:'https://www.norwoodma.gov/departments/engineering/index.php',type:'Official Town department',text:'engineering department streets drainage sewer water construction permits plans'},
  {name:'Norwood Conservation Department',url:'https://www.norwoodma.gov/departments/conservation/index.php',type:'Official Town department',text:'conservation department wetlands conservation commission permits open space community garden'},
  {name:'Norwood Memorial Airport',url:'https://www.norwoodma.gov/departments/airport/index.php',type:'Official Town department',text:'airport memorial airport aviation airport commission pilots aircraft hangars drone noise complaints'},
  {name:'Norwood Animal Control',url:'https://www.norwoodma.gov/departments/animal_control.php',type:'Official Town department',text:'animal control dogs cats pets stray lost found wildlife rabies animal complaints dog officer'},
  {name:'Norwood Assessors Office',url:'https://www.norwoodma.gov/departments/assessor/index.php',type:'Official Town department',text:'assessor assessors property tax assessment valuation real estate personal property abatement exemption maps parcel'},
  {name:'Norwood Community Development',url:'https://www.norwoodma.gov/departments/planning_and_economic_development/index.php',type:'Official Town department',text:'community development planning housing land use zoning permits grants economic development'},
  {name:'Norwood Economic Development',url:'https://www.norwoodma.gov/departments/economic_development.php',type:'Official Town department',text:'economic development business development commercial development redevelopment investment'},
  {name:'Norwood Facilities Department',url:'https://www.norwoodma.gov/departments/facilities_/index.php',type:'Official Town department',text:'facilities department town buildings municipal buildings maintenance repairs facilities management'},
  {name:'Norwood Finance & Accounting',url:'https://www.norwoodma.gov/departments/Finance_and_Accounting/index.php',type:'Official Town department',text:'finance accounting budget financial reports accounts payable payroll audit municipal finance'},
  {name:'Norwood General Manager',url:'https://www.norwoodma.gov/departments/general_manager.php',type:'Official Town department',text:'general manager town manager administration executive office town operations'},
  {name:'Norwood Human Resources',url:'https://www.norwoodma.gov/departments/human_resources/index.php',type:'Official Town department',text:'human resources hr jobs employment town jobs careers benefits personnel job openings'},
  {name:'Morrill Memorial Library',url:'https://norwoodlibrary.org/',type:'Official Town department',text:'library books borrowing library card catalog museum passes library of things makerspace events literacy technology'},
  {name:'Norwood Light & Broadband',url:'https://norwoodlight.com/',type:'Official Town department',text:'norwood light electric electricity utility broadband internet cable outage bill billing energy'},
  {name:'Norwood Purchasing Department',url:'https://www.norwoodma.gov/departments/purchasing/index.php',type:'Official Town department',text:'purchasing procurement bids contracts vendors requests for proposals rfp rfq'},
  {name:'Norwood Recreation Department',url:'https://www.norwoodma.gov/departments/recreation/index.php',type:'Official Town department',text:'recreation rec programs sports camps classes pool fields parks activities registration'},
  {name:'Norwood Public Schools',url:'https://www.norwood.k12.ma.us/',type:'Official Town department',text:'schools school district education students elementary middle high superintendent registration'},
  {name:'Norwood Treasurer & Collector',url:'https://www.norwoodma.gov/departments/treasurer_and_collector/index.php',type:'Official Town department',text:'treasurer collector taxes tax bills property tax excise water sewer bills payments'} ,
  {name:'Norwood Veterans Services',url:'https://www.norwoodma.gov/departments/veterans_services/index.php',type:'Official Town department',text:'veterans services veteran benefits assistance'},
  {name:'Norwood Senior Center / Council on Aging',url:'https://www.norwoodma.gov/departments/council_on_aging/index.php',type:'Official Town department',text:'senior center council on aging coa older adults seniors services'},
  {name:'Norwood Board of Selectmen',url:'https://www.norwoodma.gov/government/board_of_selectmen/index.php',type:'Official Town government',text:'board selectmen select board town government meetings'},
  {name:'Norwood Planning Board',url:'https://www.norwoodma.gov/government/boards_committees/planning_board.php',type:'Official Town board',text:'planning board subdivision site plan zoning development'},
  {name:'Norwood Zoning Board of Appeals',url:'https://www.norwoodma.gov/government/boards_committees/zoning_board_of_appeals.php',type:'Official Town board',text:'zoning board appeals zba variance special permit zoning'}
 ].map(x=>({...x,officialTown:true,canonicalTown:true}));
 const aliases={
  vhs:'vcr video cassette tape playback conversion',vcr:'vhs video cassette tape playback',
  doctor:'medical physician primary care health',dentist:'dental orthodontics',train:'transit commuter rail mbta',volunteer:'get involved civic',
  kayak:'boating paddling canoe',bike:'biking cycling bicycle',pool:'swimming swim',pizza:'restaurant food dining',food:'restaurant dining meals',
  vote:'election voting voter ballot polling precinct',voting:'election voter ballot polling precinct',trivia:'trivia history game',climbing:'rock climbing recreation',ninja:'obstacle recreation',
  trash:'trash recycling garbage rubbish waste pickup collection curbside',garbage:'trash recycling rubbish waste pickup',rubbish:'trash garbage waste pickup',
  recycle:'recycling trash waste',recycling:'recycle trash waste',compost:'composting food scraps organics trash recycling',composting:'compost food scraps organics recycling',
  bulk:'bulk bulky large item disposal pickup',mattress:'mattress bulk recycling disposal',styrofoam:'styrofoam polystyrene recycling Winter Street',
  paint:'hazardous waste disposal recycling',electronics:'electronics e waste ewaste recycling disposal',batteries:'batteries hazardous waste recycling',
  leaves:'leaf leaves brush yard waste Winter Street',brush:'brush yard waste leaves Winter Street',dump:'Winter Street recycling facility disposal transfer station',
  hazardous:'household hazardous waste hhw recycling disposal',christmas:'Christmas tree recycling pickup',
  museum:'museum passes discounts library',museums:'museum passes discounts library',snap:'EBT food assistance benefits discounts',ebt:'SNAP food assistance benefits discounts',
  wic:'food assistance benefits Card to Culture discounts',connectorcare:'health insurance Card to Culture discounts',boa:'Bank of America Museums on Us',
  pt:'physical therapy physical therapist physiotherapy rehabilitation rehab',ot:'occupational therapy occupational therapist rehabilitation rehab',
  slp:'speech language pathology speech therapy speech therapist communication swallowing',st:'speech therapy speech therapist speech language pathology',
  aba:'applied behavior analysis autism behavioral therapy',bcba:'board certified behavior analyst applied behavior analysis autism',
  ei:'early intervention child development developmental services',pcp:'primary care physician primary care doctor medical',
  rent:'rent rental housing tenant tenants assistance help RAFT eviction emergency housing',rental:'rent rental housing tenant assistance RAFT',
  housing:'housing rent rental tenant assistance shelter home',childcare:'childcare child care preschool daycare day care early education',
  disability:'disability accessibility accessible special needs support services',heating:'heating fuel utility energy assistance LIHEAP',
  benefits:'benefits assistance financial SNAP MassHealth',dpw:'public works trash recycling roads streets water sewer snow',
  coa:'council on aging senior center seniors older adults',zba:'zoning board appeals zoning variance special permit',
  bos:'board of selectmen select board town government',clerk:'town clerk elections voting records licenses certificates',
  permit:'permits permitting license licensing building energov citizen self service',permits:'permit permitting license licensing building energov citizen self service',
  pothole:'potholes road street dpw public works repair',potholes:'pothole road street dpw public works repair',
  sewer:'sewer wastewater drain drainage public works dpw',water:'water utility bill service public works dpw',
  electric:'electric electricity light power utility norwood light outage',electricity:'electric power light utility norwood light outage',
  internet:'internet broadband cable wifi norwood light broadband',wifi:'internet broadband wireless',
  dog:'dog canine pet animal license animal control',dogs:'dog canine pet animal license animal control',
  playground:'playground park recreation children',field:'athletic field sports recreation',fields:'athletic field sports recreation',
  cops:'police law enforcement public safety',police:'police law enforcement public safety',fire:'fire department fire prevention emergency ems',
  ambulance:'ems emergency medical fire department',senior:'senior seniors older adult council aging coa',seniors:'senior older adults council aging coa',
  tax:'tax taxes assessor collector treasury',taxes:'tax assessor collector treasury',assessment:'assessor property assessment valuation tax',
  birth:'birth certificate vital records town clerk',marriage:'marriage certificate license vital records town clerk',death:'death certificate vital records town clerk',
  license:'license licensing permit permits',licence:'license licensing permit permits',registration:'register registration signup',
  rec:'recreation sports programs parks',recreation:'rec sports programs parks civic center',
  school:'schools education student district',schools:'school education students district',
  library:'morrill memorial library books borrow lending',airport:'norwood memorial airport aviation',
  vets:'veterans veterinarian veterinary',
  vet:'veteran veterinarian veterinary',
  veterinarian:'veterinary animal hospital pet clinic',veterinarians:'veterinarian veterinary animal hospital pet clinic',
  veterinary:'veterinarian veterinarians animal hospital pet clinic',
  veterans:'veteran veterans benefits services',veteran:'veterans benefits services',
  foodpantry:'food pantry food assistance groceries',pantry:'food pantry groceries assistance',
  notary:'notary public notarize notarization',notarize:'notary public notarization',
  trainstation:'train station commuter rail mbta transit',parking:'parking lot garage permit ticket',
  meeting:'meetings board committee town meeting agenda minutes',meetings:'meeting board committee town agenda minutes',
  church:'religion religious faith worship house houses congregation parish',churches:'religion religious faith worship houses congregations parishes',
  religion:'religious faith worship church synagogue mosque temple',religious:'religion faith worship church synagogue mosque temple',
  synagogue:'jewish judaism religion worship temple',mosque:'muslim islam islamic religion worship',temple:'hindu buddhist jewish religion worship',
  nonprofit:'nonprofits community organizations clubs charity charitable',nonprofits:'nonprofit community organizations clubs charities',
  club:'clubs community organizations groups',clubs:'club community organizations groups',organization:'organizations community nonprofit clubs',organizations:'organization community nonprofit clubs',
  volunteer:'volunteering get involved community service service hours civic',volunteering:'volunteer get involved community service service hours civic',
  realtor:'real estate agent broker homes property',realtors:'real estate agents brokers homes property',homebuyer:'real estate homes mortgage property moving',
  moving:'real estate living utilities schools transit community relocation',move:'moving relocation real estate utilities schools transit',
  event:'events calendar whats happening activities',events:'event calendar whats happening activities',
  map:'map explore location locations directions parks businesses resources',address:'location map street directions',
  restaurant:'restaurants food dining dinner lunch',restaurants:'restaurant food dining dinner lunch'
 };
 const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const stop=new Set(['a','an','and','are','at','for','from','how','i','in','is','it','me','my','of','on','or','the','to','with']);
 const words=s=>norm(s).split(/\s+/).filter(w=>w&&!stop.has(w));
 const editDistance=(a,b)=>{if(a===b)return 0;if(!a.length)return b.length;if(!b.length)return a.length;let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const cur=[i];for(let j=1;j<=b.length;j++)cur[j]=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}return prev[b.length]};
 const closeWord=(q,w)=>{if(q===w)return 1;if(q.length>=4&&w.startsWith(q))return .86;if(w.length>=4&&q.startsWith(w)&&q.length-w.length<=3)return .72;if(q.length<5||w.length<5)return 0;const d=editDistance(q,w),m=Math.max(q.length,w.length);return d===1?.72:(d===2&&m>=8?.42:0)};
 const aliasTerms=raw=>{const direct=aliases[raw]||'';const perWord=words(raw).map(w=>aliases[w]||'').join(' ');return norm(direct+' '+perWord)};

 const libraryThings=[
  {name:'OBD-II diagnostic scanner',terms:'obd obd2 obd ii car auto automobile mechanic mechanical check engine light engine code diagnostic trouble codes vehicle repair scanner',desc:'read vehicle diagnostic trouble codes',url:'https://www.norwoodlibrary.org/wp-content/uploads/2021/05/LOT-Master-List.pdf'},
  {name:'Metal detector',terms:'metal detector treasure hunt lost ring beach yard find metal outdoors',desc:'search for metal objects and lost items',url:'https://norwoodlibrary.org/borrow-a-karaoke-kit/'},
  {name:'Power washer',terms:'power washer pressure washer clean siding deck patio driveway outdoor cleaning home improvement',desc:'tackle outdoor cleaning projects',url:'https://norwoodlibrary.assabetinteractive.com/'},
  {name:'Bike repair tools',terms:'bike bicycle cycling repair mechanic tire chain brakes tools fix',desc:'handle basic bicycle maintenance and repairs',url:'https://norwoodlibrary.org/borrower_services/'},
  {name:'Birdwatching kit',terms:'bird birdwatching bird watching birding birds binocular binoculars nature wildlife outdoors trail trails hiking',desc:'borrow birdwatching gear for trails, parks and wildlife viewing',url:'https://norwoodlibrary.org/borrower_services/'},
  {name:'Tennis rackets',terms:'tennis racket rackets racquet racquets court courts sports recreation',desc:'borrow tennis rackets for use at local courts',url:'https://norwoodlibrary.org/borrower_services/'},
  {name:'Picnic kit',terms:'picnic basket blanket park outdoor lunch date picnic supplies outing',desc:'borrow picnic gear for parks and outdoor outings',url:'https://norwoodlibrary.org/borrower_services/'},
  {name:'Backyard horseshoes',terms:'horseshoes horse shoes lawn game backyard game outdoor game park picnic recreation',desc:'borrow a horseshoes set for outdoor games and gatherings',url:'https://norwoodlibrary.org/borrower_services/'},
  {name:'Soil tester',terms:'soil tester garden gardening lawn ph moisture plants yard',desc:'check soil conditions for lawn and garden projects',url:'https://norwoodlibrary.org/borrow-a-karaoke-kit/'},
  {name:'Food dehydrator',terms:'food dehydrator dehydrate jerky dried fruit cooking kitchen preserve food',desc:'dehydrate and preserve foods',url:'https://norwoodlibrary.org/borrow-a-karaoke-kit/'},
  {name:'Karaoke kit',terms:'karaoke microphone party singing music entertainment',desc:'set up karaoke for a party or gathering',url:'https://norwoodlibrary.org/borrow-a-karaoke-kit/'},
  {name:'Portable turntable / LP digitizer',terms:'record player turntable vinyl lp records digitize convert audio music old records',desc:'play records and convert LP audio to digital files',url:'https://norwoodlibrary.org/borrow-a-karaoke-kit/'},
  {name:'Roku streaming player',terms:'roku streaming tv television movies netflix media player stream',desc:'add streaming-media capability to a television',url:'https://norwoodlibrary.org/mmlservices/technology/'},
  {name:'USB floppy disk drive',terms:'floppy disk drive old files computer data recover usb technology',desc:'access files stored on floppy disks',url:'https://norwoodlibrary.org/mmlservices/technology/'},
  {name:'USB external CD/DVD drive',terms:'cd dvd disc drive laptop computer read burn optical usb movie',desc:'use CDs or DVDs with a computer that lacks an optical drive',url:'https://norwoodlibrary.org/mmlservices/technology/'},
  {name:'Portable electronic magnifier',terms:'magnifier magnifying low vision accessibility visually impaired reading zoom assistive technology',desc:'magnify text and objects for easier viewing',url:'https://norwoodlibrary.org/assistive-technology/'}
 ];

 const expandedLibraryThings=[{"name":"Acoustic guitar","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Afuche cabasa","category":"Music & Instruments","terms":"cabasa percussion shaker","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Battery tester","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Bingo set","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Blocking mats","category":"Arts & Crafts","terms":"knitting blocking crochet yarn crafts","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Blocking pins","category":"Arts & Crafts","terms":"knitting blocking crochet pins","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Blood pressure monitor","category":"Health & Wellness","terms":"","desc":"health & wellness","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Bocce ball set","category":"Games & Recreation","terms":"bocce bocci lawn games lawn bowling","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Book club kits","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Boombox","category":"Technology & Media","terms":"tape player cassette radio stereo","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Boston tourist kit","category":"Travel & Events","terms":"","desc":"travel & events","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Cake pans","category":"Kitchen & Baking","terms":"","desc":"kitchen & baking","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Candy molds","category":"Kitchen & Baking","terms":"","desc":"kitchen & baking","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Card shuffler","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Cassette player","category":"Technology & Media","terms":"tape player audio cassette walkman","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Cassette to digital converter","category":"Technology & Media","terms":"cassette tape audio convert digitize tapes digitizer cassettes transfer","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"CCTV video magnifier","category":"Accessibility","terms":"low vision reading magnifier visual aid","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"CD player","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Christmas cookie kit","category":"Kitchen & Baking","terms":"","desc":"kitchen & baking","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Clothing steamer","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Code-a-pillar","category":"Science & Learning","terms":"","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Coin sorter","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Color blind glasses","category":"Accessibility","terms":"","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Colored pencils","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Colored pens","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Coloring books","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Companion cat","category":"Accessibility","terms":"","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Conversation cards","category":"Accessibility","terms":"","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Cookie press set","category":"Kitchen & Baking","terms":"","desc":"kitchen & baking","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Cornhole game","category":"Games & Recreation","terms":"cornhole bean bag toss lawn games","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Cowbell","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Cricket set","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Crochet hooks","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Dash robot","category":"Science & Learning","terms":"coding robot stem toy programmable","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Digital talking book player","category":"Accessibility","terms":"","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Dog training kit","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Cordless drill","category":"Tools & Home","terms":"drill screwdriver power tool","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Easel","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Electric pump","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Embosser and die cutter","category":"Arts & Crafts","terms":"die cut machine paper crafts embossing scrapbooking","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Embosser and die cutter accessories","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Embroidery hoops","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Engraver","category":"Arts & Crafts","terms":"engraving tool etching pen etch","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Film to digital converter","category":"Technology & Media","terms":"film slides photos scan digitize negatives scanner old pictures","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Fishing kit","category":"Outdoors & Nature","terms":"","desc":"outdoors & nature","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Folding cane","category":"Accessibility","terms":"","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Folding walker","category":"Accessibility","terms":"mobility aid walking frame support","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Games for adults","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Games for children","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Games for teens","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Gingerbread house kit","category":"Kitchen & Baking","terms":"","desc":"kitchen & baking","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Globe and constellation guide","category":"Science & Learning","terms":"","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"GoPro camera","category":"Technology & Media","terms":"action camera helmet sports","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"GoPro camera accessories","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"GoPro dog harness","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Graphing calculator","category":"Science & Learning","terms":"","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Guiro","category":"Music & Instruments","terms":"güiro guiro scraper latin percussion","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Headphones","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Hiking GPS","category":"Outdoors & Nature","terms":"handheld gps trail navigation hiking navigator","desc":"outdoors & nature","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Infrared thermometer","category":"Tools & Home","terms":"temperature gun noncontact thermometer thermal","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Jewelry and eyeglass cleaner","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Jewelry pliers","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Karaoke discs","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Kill a Watt power meter","category":"Tools & Home","terms":"electricity energy use consumption usage monitor watt meter power","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Kitchen scale","category":"Kitchen & Baking","terms":"","desc":"kitchen & baking","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Knife sharpener","category":"Kitchen & Baking","terms":"","desc":"kitchen & baking","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Knitting needles","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Laser level","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Latch hook set","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Launchpad learning tablets","category":"Science & Learning","terms":"kids learning tablet educational children's","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Leather punch","category":"Arts & Crafts","terms":"hole punch belt leatherworking","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Light meter","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Magnifying glass and lenses","category":"Accessibility","terms":"","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Maracas","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Metronome","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Microscope","category":"Science & Learning","terms":"","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"NEOGEO Mini","category":"Games & Recreation","terms":"arcade games retro gaming video game console","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Nintendo NES Classic","category":"Games & Recreation","terms":"nintendo retro gaming nes classic video games","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Nintendo Switch Lite","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Norwood history kit","category":"Travel & Events","terms":"","desc":"travel & events","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Parachute for children's games","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Party lights","category":"Travel & Events","terms":"","desc":"travel & events","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Phone chargers","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"PlayStation Classic","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Portable DVD player","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Portable scanner","category":"Technology & Media","terms":"document scanner scan paperwork portable scanning","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Postage scale","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Tire pressure gauge","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Projector","category":"Technology & Media","terms":"movie projector presentation screen video","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Projector screen","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Adult jigsaw puzzles","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Children's jigsaw puzzles","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Puzzle sorting trays","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"R2-D2 robot","category":"Science & Learning","terms":"","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Reacher","category":"Accessibility","terms":"grabber grabbing tool reach extender pickup","desc":"accessibility","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Knitting looms","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Ring sizer kit","category":"Arts & Crafts","terms":"ring measurement jewelry sizing size","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Role-playing game kit","category":"Games & Recreation","terms":"dungeons dragons dnd dice tabletop","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Scientific calculator","category":"Science & Learning","terms":"","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"SEGA Genesis Mini","category":"Games & Recreation","terms":"sega retro console genesis video games","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Sleep training alarm clock","category":"Health & Wellness","terms":"","desc":"health & wellness","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Slide projector","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Soil sieve set","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Sphero Mini robot","category":"Science & Learning","terms":"coding robot stem toy programmable","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Steam cleaner","category":"Tools & Home","terms":"steam mop floor steamer cleaning","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Stud finder","category":"Tools & Home","terms":"wall scanner locate studs framing","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Sunrise alarm clock","category":"Health & Wellness","terms":"wake up light daylight alarm sunrise","desc":"health & wellness","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Super Nintendo Entertainment System","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Tambourine","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Tarot card kit","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Telescope","category":"Outdoors & Nature","terms":"","desc":"outdoors & nature","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Therapy lamp","category":"Health & Wellness","terms":"light therapy sad lamp seasonal affective disorder depression","desc":"health & wellness","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Tool set","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Trail camera","category":"Outdoors & Nature","terms":"wildlife camera game motion","desc":"outdoors & nature","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Language translator","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Travel kit","category":"Travel & Events","terms":"","desc":"travel & events","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Triangle instrument","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Tripod","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Tuning fork","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Ukulele","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"USB card reader","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"USB power bank","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Vacuum sealer","category":"Kitchen & Baking","terms":"food saver preservation sealing bags vacuum","desc":"kitchen & baking","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Vatican art deck","category":"Arts & Crafts","terms":"","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"VCR/DVD player","category":"Technology & Media","terms":"vhs vcr video tapes watch playback videotapes cassette tape player","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Video to digital converter","category":"Technology & Media","terms":"vhs vcr tapes convert digitize video converter home movies videotape transfer","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Walkman","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Wallpaper steamer","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Wallpaper tools kit","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Wedding kits","category":"Travel & Events","terms":"","desc":"travel & events","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"WiFi hotspot","category":"Technology & Media","terms":"portable internet mobile hotspot wifi wireless","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Nintendo Wii","category":"Games & Recreation","terms":"","desc":"games & recreation","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Wire stripper crimper cutter","category":"Tools & Home","terms":"","desc":"tools & home","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Wireless charger","category":"Technology & Media","terms":"","desc":"technology & media","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Wood block instrument","category":"Music & Instruments","terms":"","desc":"music & instruments","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Yarn ball winder","category":"Arts & Crafts","terms":"wind yarn knitting skein","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Yarn swift umbrella","category":"Arts & Crafts","terms":"wind yarn knitting skein swift","desc":"arts & crafts","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"},{"name":"Digital microscope","category":"Science & Learning","terms":"","desc":"science & learning","url":"https://norwood.minlib.net/?browseCategory=morrill_library_of_things"}];
 const originalThingCategories={"OBD-II diagnostic scanner":"Tools & Home","Metal detector":"Outdoors & Nature","Power washer":"Tools & Home","Bike repair tools":"Tools & Home","Birdwatching kit":"Outdoors & Nature","Tennis rackets":"Games & Recreation","Picnic kit":"Outdoors & Nature","Backyard horseshoes":"Games & Recreation","Soil tester":"Tools & Home","Food dehydrator":"Kitchen & Baking","Karaoke kit":"Music & Instruments","Portable turntable / LP digitizer":"Technology & Media","Roku streaming player":"Technology & Media","USB floppy disk drive":"Technology & Media","USB external CD/DVD drive":"Technology & Media","Portable electronic magnifier":"Accessibility"};
 libraryThings.forEach(t=>{t.category=originalThingCategories[t.name]||'Tools & Home';t.url='https://norwood.minlib.net/?browseCategory=morrill_library_of_things';});
 expandedLibraryThings.forEach(t=>{if(!libraryThings.some(existing=>norm(existing.name)===norm(t.name)))libraryThings.push(t);});
 function thingMatches(raw){
   const q=norm(raw),terms=q.split(/\s+/).filter(x=>x.length>2);if(!q||!terms.length)return[];
   const generic=new Set(['park','parks','outdoor','outdoors','music','party','game','games','sport','sports','repair','tools','technology','food','home','clean','cleaning','movie','movies','reading','yard','garden']);
   return libraryThings.map(t=>{
    const name=norm(t.name),keywords=norm(t.terms),desc=norm(t.desc),h=name+' '+keywords+' '+desc;
    const exactPhrase=h.includes(q),namePhrase=name.includes(q);
    let score=namePhrase?45:exactPhrase?24:0,matched=0;
    terms.forEach(w=>{if(name.split(/\s+/).includes(w)){score+=16;matched++;}else if(keywords.split(/\s+/).includes(w)){score+=7;matched++;}else if(desc.split(/\s+/).includes(w)){score+=3;matched++;}});
    const singleStrong=terms.length===1&&(name.split(/\s+/).includes(terms[0])||(!generic.has(terms[0])&&keywords.split(/\s+/).includes(terms[0])&&terms[0].length>=3));
    const multiStrong=terms.length>1&&(namePhrase||exactPhrase||matched>=2);
    return{...t,score,eligible:singleStrong||multiStrong};
   }).filter(t=>t.eligible&&t.score>=20).sort((a,b)=>b.score-a.score).slice(0,3);
 }

 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function items(){
  const out=pages.map(p=>({...p,norwoodPage:p.norwoodPage!==false}));
  out.push(...governmentResults);
  townCanonical.forEach(t=>out.push({...t}));
  // Individual restaurants are discoverable through Food & Drink, not duplicated in sitewide results.
  (window.NORWOOD_RESOURCES||[]).forEach(r=>{
   const rawUrl=String(r.url||'');
   const libraryGuide=/^https?:\/\/(?:www\.)?norwoodlibrary\.org\/commres-/i.test(rawUrl);
   const topic=Array.isArray(r.topics)&&r.topics.length?r.topics[0]:'';
   const listingUrl=topic?'resources.html#'+encodeURIComponent(topic):'resources.html';
   out.push({name:r.name,url:libraryGuide?listingUrl:(rawUrl||listingUrl),type:r.category||'Resource',text:[r.category,r.tags,r.coverage,r.description,(r.topics||[]).join(' '),r.address,r.phone,r.source_note].join(' '),officialTown:r.officialTown===true});
  });
  const businessRows=(window.NORWOOD_BUSINESSES||[]).map(b=>Array.isArray(b)?{name:b[0],category:b[1],address:b[2],phone:b[3],website:b[4],labels:[],tags:[]}:b);
  const businessCats={};
  businessRows.forEach(b=>{
   const cat=String(b.category||'').trim();if(cat)(businessCats[cat]||(businessCats[cat]=[])).push(b);
   out.push({name:b.name,url:'businesses.html?q='+encodeURIComponent(b.name),type:'Local business',text:[b.category,(b.labels||[]).join(' '),b.address,b.phone,(b.tags||[]).join(' ')].join(' '),business:true});
  });
  Object.entries(businessCats).forEach(([cat,rows])=>out.push({name:cat,url:'businesses.html?q='+encodeURIComponent(cat),type:'Business directory',text:cat+' '+rows.map(b=>[b.name,(b.labels||[]).join(' '),(b.tags||[]).join(' ')].join(' ')).join(' '),norwoodPage:true,businessCategory:true}));
  if(businessRows.some(b=>/roof/i.test([b.category,b.name,(b.labels||[]).join(' '),(b.tags||[]).join(' ')].join(' '))))out.push({name:'Roofers & Roofing Contractors',url:'businesses.html?q=roof',type:'Business directory',text:'roof roofer roofers roofing contractor contractors home repair exterior shingles gutters',norwoodPage:true,businessCategory:true});
  (window.NORWOOD_CALENDAR_SOURCES||[]).forEach(c=>out.push({name:(c.name||'Calendar')+' calendar',url:c.view_url||'calendars.html',type:'Calendar',text:[c.name,c.description,c.provider,c.group,'calendar schedule dates events school'].join(' '),calendar:true}));
  (window.NORWOOD_EVENTS||[]).forEach(e=>out.push({name:e.title||e.name||'Community event',url:'events.html',type:'Event',date:e.start?.date||'',text:[e.description,e.category,e.venue,e.address,e.town,e.organizer,e.source,e.tags,e.start?.date,e.end?.date].join(' ')}));
  (window.NORWOOD_NEWS||[]).filter(n=>n.title&&/^https?:\/\//i.test(String(n.url||''))).forEach(n=>out.push({name:n.title,url:n.url,type:'News story',date:n.date||'',text:[n.summary,n.source,n.date].join(' '),snippet:[n.source,n.date?String(n.date).slice(0,10):'',n.summary].filter(Boolean).join(' · ').slice(0,220)}));
  (window.NORWOOD_RECREATION_PROGRAMS||[]).filter(r=>r.searchable!==false).forEach(r=>out.push({name:r.name||r.program||'Recreation program',url:'events.html?rec='+encodeURIComponent(r.id),type:'Norwood Recreation',date:r.start_date||'',text:[r.program,r.subcategory,r.section,r.description,r.ages,r.grades,r.days,r.venue,r.fees,r.source,r.start_date,r.end_date,r.start_time,r.end_time,r.drop_in?'drop in':''].join(' '),recreation:true}));
  (window.NORWOOD_HOWDO||[]).forEach(h=>out.push({name:h.title,url:'how-do-i.html#'+h.id,type:'How Do I?',text:[h.text,h.keywords,'question answer help'].join(' '),norwoodPage:true}));
  return out.map(x=>({
   ...x,
   officialTown:x.officialTown===true||/^https?:\/\/(?:www\.)?(?:norwoodma\.gov|norwoodlight\.com)(?:\/|$)/i.test(String(x.url||'')),
   officialSchool:/^https?:\/\/(?:www\.)?norwood\.k12\.ma\.us(?:\/|$)/i.test(String(x.url||''))
  }));
 }
 function search(raw,limit=12){
  const original=String(raw||'').trim();
  const acronym=/^[A-Z][A-Z0-9&.-]{1,7}$/.test(original);
  raw=norm(original); if(!raw)return [];
  const queryWords=words(raw),expanded=norm(raw+' '+aliasTerms(raw)),expandedWords=[...new Set(words(expanded))];
  const barberIntent=/\b(?:barber|barbers|barbershop|barbershops|salon|salons)\b/.test(raw);
  const barberChoices=barberIntent?[{name:'Barbers & Salons',url:'businesses.html#personal/hair',type:'Business directory',text:'barber barbers barbershop barbershops barber shop barber shops salon salons hair salon hair salons personal care',norwoodPage:true,businessCategory:true,barberCategory:true}]:[];
  const vetQuery=/^(vet|vets)$/.test(raw);
  const vetChoices=vetQuery?[
   {name:'Veterans Services',url:'resources.html#veterans',type:'Search category',text:'veterans military benefits assistance',norwoodPage:true},
   {name:'Veterinarians & Animal Hospitals',url:'businesses.html?q=Veterinary',type:'Search category',text:'veterinary veterinarian animal hospital pets',norwoodPage:true}
  ]:[];
  return [...barberChoices,...vetChoices,...items()].map(x=>{
   const name=norm(x.name),type=norm(x.type),body=norm(x.text),url=norm(x.url),nameWords=words(name),typeWords=words(type),bodyWords=words(body);
   let score=x.barberCategory?500:(vetQuery&&x.type==='Search category'?500:0),matchedCore=x.barberCategory?1:(vetQuery&&x.type==='Search category'?1:0);
   if(name===raw)score+=180;else if(name.startsWith(raw))score+=105;else if(name.includes(raw))score+=78;
   if(type===raw)score+=75;else if(type.includes(raw))score+=34;
   if(body.includes(raw))score+=32;
   queryWords.forEach(q=>{
    let best=0;
    nameWords.forEach(w=>best=Math.max(best,closeWord(q,w)*30));
    typeWords.forEach(w=>best=Math.max(best,closeWord(q,w)*20));
    bodyWords.forEach(w=>best=Math.max(best,closeWord(q,w)*8));
    if(best>=(x.governmentGuide?8:10))matchedCore++;
    score+=best;
   });
   const related=expandedWords.filter(w=>!queryWords.includes(w));
   let matchedRelated=0;
   related.forEach(q=>{
    let best=0;
    nameWords.forEach(w=>best=Math.max(best,closeWord(q,w)*9));
    typeWords.forEach(w=>best=Math.max(best,closeWord(q,w)*7));
    bodyWords.forEach(w=>best=Math.max(best,closeWord(q,w)*3));
    if(best>=3)matchedRelated++;
    score+=best;
   });
   // Synonyms must identify an actual result, not merely inflate unrelated matches.
   if(matchedCore===0&&matchedRelated===0&&!(vetQuery&&x.type==='Search category'))score=0;
   if(queryWords.length>1){const coverage=matchedCore/queryWords.length;score+=coverage===1?38:coverage>=.67?16:-18;}
   if(url.includes(raw.replace(/ /g,' ')))score+=5;
   if(x.resourceCategory&&matchedCore>0&&score>=18)score+=42;
   if(x.type==='How Do I?'&&matchedCore>0&&score>=18)score+=howDoPage?140:34;
   if(x.business&&score>=30)score+=3;
   if(acronym&&aliasTerms(raw)){if(nameWords.includes(raw)||typeWords.includes(raw))score+=50;}
   if(x.url==='sports-recreation.html#youth'&&!/\b(adult|adults|senior|seniors)\b/.test(raw)&&/\b(youth|kids|children|softball|baseball|soccer|basketball|football|cheer|hockey|lacrosse|leagues)\b/.test(raw)&&matchedCore>0)score+=70;
   let tier=3;
   const phraseMatch=name===raw||name.startsWith(raw)||name.includes(raw)||body.includes(raw);
   const fullCoreMatch=queryWords.length<=1?matchedCore>0:matchedCore===queryWords.length;
   const strongCore=phraseMatch||fullCoreMatch;
   if(x.norwoodPage&&!x.business&&!x.calendar&&!x.recreation&&x.type!=='Event'&&strongCore&&score>=18)tier=1;
   else if(x.canonicalTown&&strongCore&&score>=18)tier=2;
   const youthSports={softball:'softball',baseball:'baseball',soccer:'soccer',basketball:'basketball',football:'football-cheer',cheer:'football-cheer',hockey:'hockey-skating',lacrosse:'lacrosse'};
   if(x.url==='sports-recreation.html#youth'&&youthSports[raw])x={...x,url:'sports-recreation.html#youth-'+youthSports[raw]};
   return{x,score,tier,matchedCore};
  }).filter(o=>o.score>7&&(queryWords.length<=1||o.matchedCore>0))
   .sort((a,b)=>a.tier-b.tier||b.score-a.score||a.x.name.localeCompare(b.x.name))
   .filter((o,idx,arr)=>{
    if(!o.x.officialTown||o.x.canonicalTown)return true;
    const u=norm(o.x.url),n=norm(o.x.name);
    return !arr.some((p,j)=>j<idx&&p.x.canonicalTown&&(norm(p.x.url)===u||norm(p.x.name)===n));
   }).slice(0,limit);
 }
 window.NorwoodSiteSearch.search=(raw,limit=12)=>mergeContentHits(search(raw,200),contentMatches(raw)).sort((a,b)=>b.score-a.score).slice(0,limit);
 function noteSearch(query,count){
   try{
     const key='norwood-search-insights',now=new Date().toISOString();
     const data=JSON.parse(localStorage.getItem(key)||'[]');
     data.push({q:query.toLowerCase().slice(0,80),results:count,at:now});
     localStorage.setItem(key,JSON.stringify(data.slice(-100)));
   }catch(e){}
 }
 function eventDate(s){if(!s)return '';const p=s.split('-').map(Number),d=new Date(p[0],p[1]-1,p[2],12);return d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric',year:'numeric'});}
 let restaurantIndex=[];
 const lazyHomepage=document.currentScript?.hasAttribute('data-lazy-directories')||false;
 let directoryPromise=null,directoryReady=!lazyHomepage,directoryFailed=false;
 const homepageSources=[
  ['NORWOOD_RESTAURANTS','data/restaurants-data.js?v=20261111-expanded'],
  ['NORWOOD_RESOURCES','data/resources-data.js?v=0.13.3.42'],
  ['NORWOOD_BUSINESSES','data/businesses-data.js?v=20261123-barber-search-fix'],
   ['NORWOOD_RECREATION_PROGRAMS','data/recreation-programs-data.js']
 ];
 function loadHomepageDirectories(){
  if(directoryReady)return Promise.resolve();
  if(directoryPromise)return directoryPromise;
  directoryPromise=Promise.allSettled(homepageSources.map(([key,src])=>Array.isArray(window[key])?Promise.resolve():new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src=src;
   script.onload=()=>{if(Array.isArray(window[key]))resolve();else{script.remove();reject(Error(key));}};
   script.onerror=()=>{script.remove();reject(Error(key));};document.head.append(script);
  }))).then(results=>{directoryFailed=results.some(r=>r.status==='rejected');directoryReady=true;directoryPromise=null;});
  return directoryPromise;
 }
 let restaurantPromise=null;
 function loadRestaurantIndex(){
  if(!restaurantPromise)restaurantPromise=fetch('data/restaurants.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(rows=>{restaurantIndex=Array.isArray(rows)?rows:[];if(input.value.trim()&&(!lazyHomepage||document.activeElement===input))render(false);}).catch(()=>{restaurantPromise=null;});
  return restaurantPromise;
 }
 if(!lazyHomepage)loadRestaurantIndex();
  const normalize=norm;
  function searchable(r){
    const tags=Array.isArray(r.tags)?r.tags.join(' '):(r.tags||'');
    return normalize([r.name,r.category,r.cuisine,r.address,tags,r.gluten_free?'gluten free gf':'',hasFullBar(r)?'full bar cocktails liquor drinks':''].filter(Boolean).join(' '));
  }
  function hasFullBar(r){
    if(r?.full_bar===true) return true;
    const tags=' '+normalize(Array.isArray(r?.tags)?r.tags.join(' '):(r?.tags||''))+' ';
    return tags.includes(' cocktails ')&&tags.includes(' beer ')&&tags.includes(' wine ')&&tags.includes(' full ');
  }
  function editDistanceAtMostOne(a,b){
    if(a===b) return true;
    if(Math.abs(a.length-b.length)>1) return false;
    let i=0,j=0,edits=0;
    while(i<a.length&&j<b.length){
      if(a[i]===b[j]){i++;j++;continue;}
      if(++edits>1) return false;
      if(a.length>b.length)i++;
      else if(b.length>a.length)j++;
      else{i++;j++;}
    }
    return edits+(i<a.length||j<b.length?1:0)<=1;
  }
  function termMatchesRestaurant(r,term){
    const q=normalize(term);
    if(!q) return true;
    const hay=searchable(r);
    if((' '+hay+' ').includes(' '+q+' ')) return true;
    const words=hay.split(' ').filter(Boolean);
    if(q.length>=4&&words.some(w=>w.startsWith(q)&&w.length-q.length<=2)) return true;
    if(q.length>=5&&words.some(w=>w.length>=5&&editDistanceAtMostOne(q,w))) return true;
    return false;
  }
  // Explicit dish aliases only; never infer an individual dish from a broad cuisine.
  const beverageAliases={
    'beer':['draft beer','bottled beer','craft beer','lager','ipa'],
    'wine':['red wine','white wine','rose','rosé','sparkling wine','prosecco'],
    'cocktail':['cocktails','mixed drinks'],
    'mocktail':['mocktails','nonalcoholic cocktails','non alcoholic cocktails'],
    'soda':['soft drinks','cola'],
    'coffee':['iced coffee','cold brew','espresso','latte'],
    'tea':['iced tea','milk tea','chai']
  };
  const dishAliases={
    'chicken parm':['chicken parmesan','chicken parmigiana','chicken parm sub','chicken parmigiana sub'],
    'eggplant parm':['eggplant parmesan','eggplant parmigiana'],
    'fries':['french fries','frites'],
    'subs':['sub','submarine sandwich','hoagie','hoagies','grinder','grinders','hero','heroes'],
    'calzone':['calzones'],
    'enchiladas':['enchilada'],
    'quesadilla':['quesadillas'],
    'burrito':['burritos'],
    'taco':['tacos'],
    'sushi':['sushi rolls','maki','nigiri'],
    'pad thai':['phad thai'],
    'gyro':['gyros'],
    'falafel':['falafels'],
    'burger':['burgers','hamburger','hamburgers','cheeseburger','cheeseburgers'],
    'ice cream':['ice cream cone','ice cream sundae','sundae','soft serve','soft serve ice cream']
  };
  function dishMatch(r,query){
    const q=normalize(query);
    const dishes=Array.isArray(r.dishes)?r.dishes:[];
    const terms=[q];
    for(const [canonical,aliases] of Object.entries({...dishAliases,...beverageAliases})){
      const family=[canonical,...aliases].map(normalize);
      if(family.includes(q)){terms.splice(0,terms.length,...family);break;}
    }
    return dishes.some(d=>terms.some(t=>(' '+normalize(d)+' ').includes(' '+t+' ')));
  }
  function beverageMatch(r,query){
    const q=normalize(query);
    const beverages=Array.isArray(r.beverages)?r.beverages:[];
    const family=Object.entries(beverageAliases).find(([key,aliases])=>[key,...aliases].map(normalize).includes(q));
    const terms=family?[family[0],...family[1]].map(normalize):[q];
    return beverages.some(b=>terms.some(t=>(' '+normalize(b)+' ').includes(' '+t+' ')));
  }
  // Generic deli subs imply searchable sub styles, but not a verified specific filling.
  function genericSubMatch(r,query){
    const q=normalize(query);
    const subs=Array.isArray(r.dishes)?r.dishes.map(normalize):[];
    if(!subs.some(d=>['subs','deli subs','sub','sandwiches','deli sandwiches'].includes(d))) return false;
    const words=q.split(' ').filter(Boolean);
    const styles=['sub','subs','hoagie','hoagies','grinder','grinders','hero','heroes','submarine','sandwich'];
    const fillings=['turkey','italian','ham','roast beef','chicken salad','tuna','salami','pastrami'];
    return words.some(w=>styles.includes(w))&&fillings.some(f=>(' '+q+' ').includes(' '+f+' '));
  }
  function matchesCuisine(r,choice){
    const q=normalize(choice);
    if(!q) return true;
    if(q==='sushi') return normalize(r.cuisine).includes('sushi') || (Array.isArray(r.cuisine_tags)&&r.cuisine_tags.includes('sushi'));
    if(q==='hibachi') return normalize(r.cuisine).includes('hibachi') || (Array.isArray(r.cuisine_tags)&&r.cuisine_tags.includes('hibachi'));
    return normalize(r.category)===q || (Array.isArray(r.cuisine_tags)&&r.cuisine_tags.some(t=>normalize(t)===q));
  }
  function matchesQuery(r,q){
    if(!q) return true;
    if(dishMatch(r,q)||beverageMatch(r,q)||genericSubMatch(r,q)) return true;
    // Cuisine searches should return every relevant restaurant, not only a literal dish entry.
    if(['sushi','hibachi'].includes(q)) return matchesCuisine(r,q);
    const beverageTerms=Object.entries(beverageAliases).flatMap(([key,aliases])=>[key,...aliases].map(normalize));
    if(beverageTerms.includes(q)) return false;
    // Do not mistake a requested dish for a restaurant's broad cuisine or address.
    const dishTerms=Object.entries(dishAliases).flatMap(([key,aliases])=>[key,...aliases].map(normalize));
    const indexedDishes=new Set(restaurantIndex.flatMap(item=>Array.isArray(item.dishes)?item.dishes.map(normalize):[]));
    const indexedDrinks=new Set(restaurantIndex.flatMap(item=>Array.isArray(item.beverages)?item.beverages.map(normalize):[]));
    if(dishTerms.includes(q)||indexedDishes.has(q)||indexedDrinks.has(q)) return false;
    const words=q.split(' ').filter(Boolean);
    return words.every(t=>termMatchesRestaurant(r,t));
  }
  function restaurantMatchCount(raw){
    const q=normalize(raw);
    return q.length<3?0:restaurantIndex.filter(r=>matchesQuery(r,q)).length;
  }
 // Load the compact official index only when search is used; never block initial page paint.
 let townResults=[],townLoaded=false,townLoading=false;
 function loadTownIndex(){
  if(townLoaded||townLoading)return;
  townLoading=true;
  fetch('data/official-town-search.json',{cache:'default'}).then(r=>r.ok?r.json():null).then(data=>{
   townResults=Array.isArray(data?.results)?data.results.filter(x=>x.name&&/^https:\/\/www\.norwoodma\.gov\//.test(x.url)).map(x=>({...x,officialTown:true})):[];
   townLoaded=true;
   if(input.value.trim())render(false);
  }).catch(()=>{townLoaded=true}).finally(()=>{townLoading=false});
 }
 function townMatches(raw){
  const q=norm(raw),terms=words(q);if(!q||!terms.length)return [];
  return townResults.map(x=>{
   const title=norm(x.name),body=norm(x.text);
   let score=title===q?150:title.startsWith(q)?105:title.includes(q)?75:0;
   let found=0;
   for(const t of terms){if(title.split(' ').some(w=>w.startsWith(t))){score+=35;found++}else if(body.split(' ').some(w=>w.startsWith(t))){score+=10;found++}}
   return {x,score:score-12,found};
  }).filter(v=>v.found===terms.length&&v.score>=18).sort((a,b)=>b.score-a.score).slice(0,5);
 }

 // Read the maintained HTML itself so member, contact and FAQ edits stay searchable.
 let governmentResults=[],governmentPromise=null;
 function loadGovernmentIndex(){
  if(governmentPromise)return governmentPromise;
  governmentPromise=fetch('government-guide.html',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Government guide unavailable');return r.text()}).then(html=>{
   const doc=new DOMParser().parseFromString(html,'text/html');
   const slug=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
   const readableText=node=>node.nodeType===3?node.nodeValue:[...node.childNodes].map(readableText).join(' ');
   const blocks=[...doc.querySelectorAll('main details.department,main details.board,main details.gov-civic-card,main #important-documents')];
   governmentResults=blocks.map(el=>{
    const heading=el.querySelector(':scope > summary .gov-civic-title')||el.querySelector(':scope > summary')||el.querySelector('h2,h3');
    const name=(heading?.textContent||'Town government').replace(/\s+/g,' ').trim();
    const kind=el.classList.contains('department')?'Department':el.classList.contains('board')?'Board or committee':'Government guide';
    const id=el.id||'government-'+(el.classList.contains('gov-civic-card')?'overview-':'')+slug(name);
    return {name,url:'government-guide.html#'+id,type:'Town Government · '+kind,text:readableText(el).replace(/\s+/g,' ').trim(),norwoodPage:true,governmentGuide:true};
   });
   if(input.value.trim())render(false);
   return governmentResults;
  }).catch(()=>{governmentPromise=null;return []});
  return governmentPromise;
 }
 window.NorwoodSiteSearch.loadGovernmentIndex=loadGovernmentIndex;
 input.addEventListener('focus',()=>{loadGovernmentIndex()});

 
 // Public page text supplements curated and live data; no startup fetch.
 let contentPages=[],contentPromise=null,contentLoaded=false;
 const termSet=s=>new Set(words(s));
 const isContentURL=s=>/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+(?:\.html|\/)$/i.test(s)&&!/(?:^|\/)(?:admin|private|preview|draft|test|tests)(?:\/|$)/i.test(s);
 function prepareContentIndex(data){
  return (Array.isArray(data?.pages)?data.pages:[]).filter(p=>p.name&&isContentURL(p.url)).map(p=>{
   const title=norm(p.name),description=norm(p.description);
   const sections=(p.sections||[]).filter(s=>s&&typeof s.text==='string').map(s=>({...s,h:norm(s.heading),body:norm(s.text),terms:termSet(s.heading+' '+s.text)}));
   const all=termSet(p.name+' '+p.description+' '+(p.extra||''));
   sections.forEach(s=>s.terms.forEach(t=>all.add(t)));
   return {...p,title,description,headingTerms:termSet(p.name+' '+p.description),all,sections};
  });
 }
 function loadContentIndex(){
  if(contentPromise)return contentPromise;
  contentPromise=fetch('data/site-content-search.json',{cache:'default'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(data=>{
   contentPages=prepareContentIndex(data);contentLoaded=true;
   if(input.value.trim()&&(resultsPage||submitted||document.activeElement===input))render(false);
  }).catch(()=>{contentLoaded=true;contentPromise=null;});
  return contentPromise;
 }
 function snippetFor(section,terms,fallback){
  if(!section)return String(fallback||'').slice(0,180);
  const s=String(section.text||''),low=s.toLowerCase();
  let pos=terms.map(t=>low.indexOf(t)).filter(i=>i>=0).sort((a,b)=>a-b)[0]??0;
  let start=Math.max(0,pos-65),end=Math.min(s.length,start+170);
  if(start>0){const gap=s.indexOf(' ',start);if(gap>0&&gap<pos)start=gap+1;}
  return (start?'…':'')+s.slice(start,end).trim()+(end<s.length?'…':'');
 }
 function contentMatches(raw,limit=60){
  const query=norm(raw);let terms=[...new Set(words(query))];
  if(terms.length>1)terms=terms.filter(t=>!['norwood','ma','massachusetts','find','near'].includes(t));
  if(!terms.length||query.length<2)return [];
  const phrase=terms.join(' '),matches=set=>terms.filter(t=>set.has(t)).length,rows=[];
  for(const p of contentPages){
   if(matches(p.all)!==terms.length)continue;
   let score=0,best=null,bestScore=0;
   if(p.title===query||p.title===phrase)score+=180;
   else if(p.title.includes(phrase))score+=115;
   else if(terms.every(t=>p.headingTerms.has(t)))score+=75;
   if(p.description.includes(phrase))score+=30;
   for(const s of p.sections){
    if(matches(s.terms)!==terms.length)continue;
    const v=(s.h.includes(phrase)?85:0)+(s.body.includes(phrase)?45:0)+22+Math.min(terms.length,5)*5;
    if(v>bestScore){best=s;bestScore=v;}
   }
   score+=bestScore||24;
   if(terms.length===1&&terms[0].length<4&&!p.title.includes(phrase)&&!best?.h.includes(phrase))continue;
   const anchor=p.url!=='map.html'&&best?.anchor?'#'+encodeURIComponent(best.anchor):'';
   const heading=p.url!=='map.html'&&best&&best.heading&&!norm(p.name).includes(norm(best.heading))?best.heading:'';
   const name=p.name.replace(/\s*[|·]\s*Norwood\.ma\s*$/i,'');
   rows.push({x:{name:heading&&bestScore>=100?heading+' — '+name:name,url:p.url+anchor,type:p.url.startsWith('town-meeting-documents/')?'Town Meeting document':'Site page',text:p.description,snippet:snippetFor(best,terms,p.description),norwoodPage:true,contentPage:true,pageKey:p.url},score,tier:score>=115?1:3});
  }
  return rows.sort((a,b)=>b.score-a.score||a.x.name.localeCompare(b.x.name)).slice(0,limit);
 }
 function mergeContentHits(local,content){
  const out=local.slice();
  for(const hit of content){
   const duplicate=out.findIndex(o=>o.x.url===hit.x.url||o.x.url===hit.x.pageKey);
   if(duplicate<0)out.push(hit);
   else if(hit.score>out[duplicate].score&&!out[duplicate].x.businessCategory&&!out[duplicate].x.resourceCategory)out[duplicate]=hit;
  }
  return out;
 }
 input.addEventListener('focus',()=>{if(!contentLoaded)loadContentIndex()});

 function render(track=false){
  const raw=input.value.trim(); if(!raw){submitted=false;box.hidden=true;box.innerHTML='';return []}
  if(!contentLoaded)loadContentIndex();
  if(lazyHomepage&&!directoryReady){
   box.hidden=false;box.innerHTML='<p role="status">Loading search directories…</p>';
   const query=raw;
   if(!directoryPromise)loadHomepageDirectories().then(()=>{if(input.value.trim()&&document.activeElement===input)render(false);});
   return [];
  }
  if(lazyHomepage)loadRestaurantIndex();
  loadGovernmentIndex();
  loadTownIndex();
  const localHits=mergeContentHits(search(raw,200),contentMatches(raw));
  const townHits=townMatches(raw);
  const allHits=[...localHits,...townHits].sort((a,b)=>b.score-a.score);
  const businessHits=allHits.filter(({x})=>x.business);
  // Autocomplete stays task-focused: individual businesses belong on the full
  // results page, not in the live dropdown.
  const eligible=resultsPage?allHits:allHits.filter(({x})=>!x.business);
  let hits=eligible.slice(0,resultsPage?visibleLimit:12);
  if(/^lock/i.test(raw)){const dup=hits.filter(v=>v.x.businessCategory&&/Locksmith/i.test(v.x.name));if(dup.length>1){hits=hits.filter(v=>!dup.includes(v));hits.unshift({x:{name:'Locksmiths & Emergency Lockout Services',url:'businesses.html?q=lock',type:'Business directory',text:'Locksmiths and lockout services',norwoodPage:true,businessCategory:true},score:dup[0].score});}}
  if(howDoPage)hits=[...hits.filter(({x})=>x.type==='How Do I?'),...hits.filter(({x})=>x.type!=='How Do I?')].slice(0,12);
  if(hits.some(({x})=>x.url==='trash-recycling.html')) hits=hits.filter(({x})=>!x.officialTown);
  const things=thingMatches(raw);
  const howDoHtml=/^how(?:\s|$)|^how\s+do\s+i/i.test(raw)?'<div class="library-things-search-callout howdo-search-callout"><span class="library-things-badge">HOW DO I?</span><b>❓ Looking for a quick answer?</b><p>Browse practical answers to common Norwood questions.</p><a href="how-do-i.html">Open How Do I? →</a></div>':'';
  const facilitySports={pickleball:'pickleball',tennis:'tennis',football:'football',soccer:'soccer',baseball:'baseball',softball:'softball',basketball:'basketball',swimming:'swimming',walking:'walking',hiking:'hiking',fishing:'fishing',disc:'disc golf',frisbee:'disc golf'};
    const sportTerms=norm(raw).split(/\\s+/);
  const facilitySport=Object.keys(facilitySports).find(sport=>sportTerms.includes(sport));
  const facilityHtml=facilitySport?`<a class="sports-facilities-search-bridge" href="parks-trails.html?amenity=${encodeURIComponent(({softball:'baseball',swimming:'pool',hiking:'walking',disc:'disc-golf',frisbee:'disc-golf'}[facilitySport]||facilitySport))}#facility-grid" style="display:block;border:1px solid #c9ddeb;border-radius:10px;padding:12px;background:#edf6fc;margin:8px 0"><b>📍 Parks & Recreation — Find ${esc(facilitySports[facilitySport])} facilities →</b><small>Open filtered facilities (suggested category)</small></a>`:'';
  const seedQueryTerms=new Set(['seed','seeds','plant','plants','garden','gardening','grow','growing','vegetable','vegetables','herb','herbs','native']);
  const seedIntent=norm(raw).split(/\s+/).some(term=>seedQueryTerms.has(term));
  const seedLibraryHtml=seedIntent ? '<a class="seed-library-search-callout" href="https://norwoodlibrary.org/seed-library/" style="display:block;border:1px solid #c9dfc4;border-radius:10px;padding:12px;background:#f2f8ef;margin:8px 0;color:inherit;text-decoration:none"><span class="library-things-badge">NORWOOD SEED LIBRARY</span><b style="display:block">🌱 Grow something for free</b><p>The Morrill Memorial Library offers free seeds for vegetables, herbs, native plants and flowers, plus planting and seed-saving guidance.</p><small>Explore the Seed Library →</small></a>' : '';
  const thingHtml=things.length?`<button type="button" class="library-things-search-callout" data-library-things-open="${esc(things[0].name)}" style="display:block;width:100%;text-align:left;cursor:pointer;border:1px solid #d6dfe8;border-radius:10px;padding:12px;background:#f4f8fd;color:inherit"><span class="library-things-badge">LIBRARY OF THINGS</span><b style="display:block">📚 Borrow from Morrill Memorial Library</b><p>${things.map(t=>`<strong>${esc(t.name)}</strong> — ${esc(t.desc)}`).join('<br>')}</p><small>View categorized items and library catalog →</small></button>`:'';
  // Keep menu-item searches on the dedicated Food & Drink results page.
  const foodIntent=restaurantMatchCount(raw)>0;
  const foodMoreHtml=foodIntent?`<a class="restaurant-search-bridge" href="restaurants.html?q=${encodeURIComponent(raw)}" style="display:block;background:#fff9db;border:1px solid #eadc99;border-radius:10px;padding:12px;margin:8px 0;color:inherit;text-decoration:none"><b>🍽️ Food &amp; Drink — Matching restaurants found →</b><small>View matching restaurants and menu items</small></a>`:'';
  const businessMoreHtml=!resultsPage&&businessHits.length?`<a href="businesses.html?q=${encodeURIComponent(raw)}" style="display:block;background:#edf6fc;border:1px solid #c7ddeb;border-radius:9px;padding:12px;margin:5px 0"><b>🏪 Business Directory — ${businessHits.length} matching business${businessHits.length===1?'':'es'} found →</b><small>Open matching business listings</small></a>`:'';
  const moreHtml=resultsPage&&eligible.length>visibleLimit?`<button type="button" data-search-show-more style="display:block;margin:12px auto;padding:10px 18px">Show more results (${eligible.length-visibleLimit} remaining)</button>`:'';
  const regularHtml=hits.length?hits.map(({x})=>`<a href="${esc(x.url)}"${x.business?' style="display:block;background:#edf6fc;border:1px solid #c7ddeb;border-radius:9px;padding:10px;margin:5px 0"':''}><b>${esc(x.name)}${x.norwoodPage?' <img class="search-source-icon norwoodma-search-icon" src="assets/favicon-approved.png" alt="Norwood.ma page" title="Norwood.ma page">':''}${x.officialTown?' <img class="search-source-icon town-search-icon" src="https://upload.wikimedia.org/wikipedia/commons/5/5f/Seal_of_Norwood%2C_Massachusetts.png" alt="Official Town of Norwood resource" title="Official Town of Norwood resource">':''}${x.officialSchool?' <img class="search-source-icon school-search-icon" src="https://www.norwood.k12.ma.us/favicon.ico" alt="Official Norwood Public Schools resource" title="Official Norwood Public Schools resource">':''}${x.type==='Event'?' <span class="search-source-icon event-search-icon" aria-label="Event" title="Event">📅</span>':''}</b><small>${esc(x.type)}${x.type==='Event'&&x.date?' · '+esc(eventDate(x.date)):''}${x.snippet?' · '+esc(x.snippet):x.text?' · '+esc(String(x.text).split(/\s+/).slice(0,7).join(' ')):''}</small></a>`).join(''):'<p>No matches. Try a shorter or different term.</p>';
  const heading=(track||resultsPage)?`<div class="site-search-submitted-head" role="status"><b>Search results for “${esc(raw)}”</b><small>${resultsPage?eligible.length:hits.length} result${(resultsPage?eligible.length:hits.length)===1?'':'s'}</small></div>`:'';
  const resultCount=hits.length+things.length+(facilitySport?1:0)+(seedIntent?1:0); const googleHtml=resultCount<10?`<div class="site-search-google"><a href="https://www.google.com/search?q=${encodeURIComponent(raw+' Norwood MA')}" target="_blank" rel="noopener"><b>Search Google for “${esc(raw)}” →</b><small>Search the wider web for Norwood-related results</small></a></div>`:''; const leagueIntent=/\b(youth|kids|children|softball|baseball|soccer|basketball|football|cheer|hockey|lacrosse|leagues)\b/.test(norm(raw))&&!/\b(field|fields|court|courts|facility|facilities|park|parks|adult|adults)\b/.test(norm(raw)); box.innerHTML=heading+(leagueIntent?regularHtml:'')+facilityHtml+foodMoreHtml+howDoHtml+seedLibraryHtml+thingHtml+(leagueIntent?'':regularHtml)+businessMoreHtml+moreHtml+googleHtml;
  if(directoryFailed)box.insertAdjacentHTML('beforeend','<p>Some directory results are unavailable. Reload the page to retry.</p>');box.hidden=false;insertArchiveBridge(raw);if(track)noteSearch(raw,hits.length+things.length);return hits;
 }

 const lotCategories=[
  ['Home, Garden & Tools',/washer|soil|bike repair|scanner|metal detector/i],
  ['Outdoors, Games & Recreation',/birdwatch|tennis|picnic|horseshoe/i],
  ['Kitchen & Entertaining',/dehydrator|karaoke/i],
  ['Technology & Media',/turntable|roku|floppy|cd|dvd/i],
  ['Accessibility',/magnifier/i]
 ];
 const lotCatalog='https://norwood.minlib.net/?browseCategory=morrill_library_of_things';
 function showLibraryThings(selected){
   let dialog=document.getElementById('norwood-library-things-dialog');
   if(!dialog){
     dialog=document.createElement('dialog');dialog.id='norwood-library-things-dialog';
     dialog.setAttribute('aria-label','Morrill Memorial Library Library of Things');
     dialog.style.cssText='box-sizing:border-box;width:min(680px,calc(100vw - 28px));max-height:85vh;max-height:85dvh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;border:0;border-radius:14px;padding:20px;box-shadow:0 16px 60px #0005;color:#152c47;background:#fff';
     document.body.appendChild(dialog);
     dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
     dialog.addEventListener('close',()=>{document.documentElement.style.overflow=dialog.dataset.previousHtmlOverflow||'';document.body.style.overflow=dialog.dataset.previousBodyOverflow||'';});
   }
   const groups=[...new Set(libraryThings.map(t=>t.category||'Other Items'))].sort().map(label=>[label,libraryThings.filter(t=>t.category===label).sort((a,b)=>a.name.localeCompare(b.name))]);
   dialog.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px;align-items:start"><h2 style="margin:0">📚 Library of Things</h2><button type="button" data-lot-close style="font-size:1.4rem;min-width:44px;min-height:44px" aria-label="Close">×</button></div><p>Morrill Memorial Library lends useful equipment and other items. Browse the categories below, then check the library catalog for borrowing details and current availability. The library lists a three-week loan period without renewals for Library of Things items. Return items inside a library, not through a book drop.</p><p><a href="'+lotCatalog+'" target="_blank" rel="noopener" style="font-weight:700">View the official Library of Things catalog ↗</a></p>'+groups.filter(([,items])=>items.length).map(([label,items])=>'<section><h3>'+esc(label)+'</h3><ul style="padding-left:22px">'+items.sort((a,b)=>a.name.localeCompare(b.name)).map(t=>'<li data-lot-item="'+esc(t.name)+'" style="padding:6px 8px;border-radius:6px"><strong>'+esc(t.name)+'</strong> — '+esc(t.desc)+'</li>').join('')+'</ul></section>').join('')+'<p><small>This list combines a historical library inventory with newer examples. Items may have changed or been withdrawn. Confirm current holdings and availability in the official catalog.</small></p>';
   dialog.querySelector('[data-lot-close]').addEventListener('click',()=>dialog.close());
   dialog.dataset.previousHtmlOverflow=document.documentElement.style.overflow;
   dialog.dataset.previousBodyOverflow=document.body.style.overflow;
   document.documentElement.style.overflow='hidden';
   document.body.style.overflow='hidden';
   dialog.showModal();
   const selectedRow=[...dialog.querySelectorAll('[data-lot-item]')].find(el=>el.getAttribute('data-lot-item')===selected);
   if(selectedRow){selectedRow.style.background='#fff1b8';selectedRow.style.outline='2px solid #e5b93e';selectedRow.scrollIntoView({block:'center'});}
 }
 document.addEventListener('click',e=>{const more=e.target.closest('[data-search-show-more]');if(more){e.preventDefault();visibleLimit+=30;render(false);return;}const btn=e.target.closest('[data-library-things-open]');if(btn){e.preventDefault();showLibraryThings(btn.getAttribute('data-library-things-open'));}});

 input.addEventListener('input',()=>{submitted=false;visibleLimit=30;render(false)});
 input.addEventListener('focus',()=>{if(input.value.trim())render(false)});
 form.addEventListener('submit',e=>{e.preventDefault();const q=input.value.trim();if(!q)return;if(!resultsPage){location.href='search.html?q='+encodeURIComponent(q);return;}submitted=true;visibleLimit=30;history.replaceState(null,'','search.html?q='+encodeURIComponent(q));render(true);box.setAttribute('tabindex','-1');const anchor=form.getBoundingClientRect().top+window.scrollY;window.scrollTo({top:Math.max(0,anchor-24),behavior:'smooth'});box.focus({preventScroll:true});});
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){box.hidden=true;input.blur()}if(e.key==='ArrowDown'){const a=box.querySelector('a');if(a){e.preventDefault();a.focus()}}});
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){box.hidden=true;input.focus()}});
 document.addEventListener('click',e=>{if(!form.contains(e.target)&&!submitted)box.hidden=true});
 if(resultsPage){const q=new URLSearchParams(location.search).get('q')||'';if(q){input.value=q;submitted=true;render(true);}else{box.hidden=false;box.innerHTML='<p>Enter a search above to find pages, events, businesses, resources, calendars, restaurants, and Library of Things items.</p>';}}
})();
