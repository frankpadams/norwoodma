const $=s=>document.querySelector(s);
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

async function rotatingHero(){
  const el=$('#heroPhoto'), info=$('#photoInfo'), btn=$('#photoInfoButton'); if(!el||!info||!btn)return;
  try{
    let photos=window.NORWOOD_HERO_PHOTOS||[]; if(!photos.length){try{photos=await (await fetch('data/hero-photos.json')).json()}catch(e){}} if(!photos.length)return;
    let recent=[]; try{recent=JSON.parse(localStorage.getItem('norwoodHeroRecent')||'[]')}catch(e){}
    if(window.matchMedia('(min-width: 768px)').matches) photos=photos.filter(x=>x.desktopEligible!==false);
    let preferred=photos.filter(x=>x.heroPriority==='primary'); if(preferred.length<2)preferred=photos.filter(x=>x.heroPriority!=='supporting'); if(!preferred.length)preferred=photos;
    // Holiday feature: one Christmas fire station image per three homepage visits.
    const holidayPhoto=Date.now()<Date.parse('2026-12-26T05:00:00Z') &&
      preferred.find(x=>x.id==='frank-fire-station-christmas');
    const regular=holidayPhoto ? preferred.filter(x=>x.id!==holidayPhoto.id) : preferred;
    const pool=regular.length ? regular : preferred;
    let eligible=pool.filter(x=>!recent.includes(x.id)); if(!eligible.length)eligible=pool;
    if(holidayPhoto && !recent.slice(0,2).includes(holidayPhoto.id)) eligible=[holidayPhoto];
    // Weighted selection lets seasonal/special images appear less often without removing them from rotation.
    const weights=eligible.map(x=>Math.max(0,Number(x.weight??1))), totalWeight=weights.reduce((a,b)=>a+b,0);
    let photo=eligible[Math.floor(Math.random()*eligible.length)];
    if(totalWeight>0){let pick=Math.random()*totalWeight;for(let i=0;i<eligible.length;i++){pick-=weights[i];if(pick<=0){photo=eligible[i];break;}}}
    let imageUrl=photo.url;
    if(photo.url.startsWith('assets/')){
      try{
        const response=await fetch('data/hero-optimized.json');
        if(response.ok){
          const variants=(await response.json())[photo.id];
          const width=Math.max(el.clientWidth,window.innerWidth)*Math.min(window.devicePixelRatio||1,2);
          const size=width<=960?'mobile':width<=1280?'tablet':'desktop';
          if(variants?.original===photo.url&&variants[size])imageUrl=variants[size];
        }
      }catch(e){}
    }
    if(imageUrl!==photo.url){
      const candidate=new Image();
      candidate.onerror=()=>{el.style.backgroundImage=`url("${photo.url.replace(/"/g,'%22')}")`;};
      candidate.onload=()=>{el.style.backgroundImage=`url("${imageUrl.replace(/"/g,'%22')}")`;};
      candidate.src=imageUrl;
    }else el.style.backgroundImage=`url("${photo.url.replace(/"/g,'%22')}")`; el.style.backgroundPosition=photo.position||'center'; el.setAttribute('aria-label',photo.alt);
    const hist=photo.historical?'<span class="historical-badge">HISTORIC IMAGE</span> ':'';
    const meta=photo.license==='Photo: Frank P. Adams' ? 'Photo: Frank P. Adams' : [photo.date,photo.creator,photo.license].filter(Boolean).map(esc).join(' · ');
    const sourceLink=photo.source ? `<a href="${photo.source}" target="_blank" rel="noopener">Image source and license ↗</a>` : '';
    info.innerHTML=`${hist}<strong>${esc(photo.title)}</strong><p>${esc(photo.description)}</p><p>${meta}</p>${sourceLink}`;
    recent=[photo.id,...recent.filter(x=>x!==photo.id)].slice(0,Math.min(3,Math.max(1,photos.length-1))); try{localStorage.setItem('norwoodHeroRecent',JSON.stringify(recent))}catch(e){}
    btn.addEventListener('click',()=>{const open=info.hidden;info.hidden=!open;btn.setAttribute('aria-expanded',String(open));});
  }catch(e){ el.setAttribute('aria-label','Norwood, Massachusetts'); }
}
rotatingHero();

function rotatingHeroMessage(){
  const title=$('#hero-title'); if(!title)return;
  const messages=[
    "There’s more happening around town than you think.",
    "Discover something new about the town you already love.",
    "There’s always more to discover close to home.",
    "Everything Norwood has to offer, a little easier to find.",
    "You live here. Might as well know what’s going on.",
    "Everything Norwood, minus the town Facebook argument.",
    "Because nobody should need six browser tabs to figure out trash day.",
    "Local information… without the drama of a comments section.",
    "We organize Norwood information recreationally. Apparently.",
    "Not the official town website. That’s kind of the point. Unofficial. Uncomplicated.",
    "Trash. Trains. Trails. Trivia. We somehow ended up with all of it.",
    "Town meetings and dinner ideas. Democracy works up an appetite.",
    "From potholes to pad thai, we’ve probably got a link.",
    "Side effects may include knowing what’s happening this weekend.",
    "From school calendars to sushi, somehow it’s all here.",
    "From voting precincts to vindaloo, we’ve looked it up.",
    "From pizza to pickleball — find it here.",
    "Can’t decide where to eat? We literally built a spinner.",
    "Dinner decisions and scheduling collisions. We have tools for that.",
    "We built a Dinner Spinner. Things escalated from there.",
    "Your next favorite thing might be five minutes away.",
    "Find a trail. Find a taco. Find out what passed.",
    "Norwood has a lot going on. We brought links.",
    "There’s a lot to like here. Let’s help you find it.",
    "Get out of the house. You don’t have to get out of town.",
    "Find something to do. Or something worth knowing.",
    "Your browser history is about to get aggressively local.",
    "Because knowing the recycling schedule counts as having your life together.",
    "One minute you’re checking trash day. Next minute you have zoning opinions.",
    "Making you suspiciously well-informed at the next Concert on the Common.",
    "From board meetings to breweries. Know what’s brewing in Norwood.",
    "Come for the events. Accidentally develop an interest in municipal finance.",
    "All the local information you meant to look up eventually.",
    "Helping you sound like you’ve lived here longer than you have."
  ];
  title.textContent=messages[Math.floor(Math.random()*messages.length)];
}
rotatingHeroMessage();

const NEWS_BLOCK_PATTERNS=[/\bobituar(?:y|ies)\b/i,/\bin memoriam\b/i,/\bpassed away\b/i,/\bfuneral (?:home|service|services)\b/i,/\bvisitation\b/i,/\bcelebration of life\b/i,/\bdeath notice\b/i,/\bsponsored\b/i,/\badvertorial\b/i,/\bpartner content\b/i,/\bpaid content\b/i,/\bshopping\b/i,/\bcoupon(s)?\b/i,/\bpromo code\b/i,/\baffiliate\b/i,/\bbest prices?\b/i,/\bdeal(s)? of the day\b/i,/\brealtor\.com\b/i,/\bzillow\b/i,/\bredfin\b/i,/\btrulia\b/i,/^posts pagination$/i];
const OTHER_NORWOODS=[/Norwood,?\s*(Ohio|OH|New Jersey|NJ|Pennsylvania|PA|Colorado|CO|North Carolina|NC|New York|NY|Georgia|GA|Louisiana|LA|Missouri|MO)/i];
const LOCAL_SIGNALS=/Norwood,?\s*(Massachusetts|Mass\.?|MA)\b|Norfolk County|Norwood (Public Schools|Light|Hospital|Central|Depot|Memorial Airport|Record)|Morrill Memorial Library|Washington Street|Route 1\b/i;
function newsQuality(x){
 const text=[x.title,x.summary,x.source].filter(Boolean).join(' ');
 if(NEWS_BLOCK_PATTERNS.some(r=>r.test(text)))return {ok:false,reason:'advertisement'};
 if(OTHER_NORWOODS.some(r=>r.test(text)))return {ok:false,reason:'wrong_norwood'};
 if(x.localVerified===false)return {ok:false,reason:'insufficient_local_relevance'};
 if(x.discovered_by==='editorial_verified'&&x.localVerified===true)return {ok:true};
 if(x.localVerified!==true && /\bNorwood\b/i.test(text) && !LOCAL_SIGNALS.test(text))return {ok:false,reason:'ambiguous_norwood'};
 return {ok:true};
}

async function loadNorwoodForecast(){
 const key='norwood-forecast-v1',now=Date.now();
 const valid=n=>n&&Number.isFinite(n.temperature)&&['F','C'].includes(n.temperatureUnit)&&typeof n.shortForecast==='string'&&Date.parse(n.startTime)<=Date.now()&&Date.parse(n.endTime)>Date.now();
 const json=async url=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error('Forecast unavailable');return await r.json();}finally{clearTimeout(timer);}};
 try{
  const point=await json('https://api.weather.gov/points/42.1945,-71.1995');
  const data=await json(point.properties.forecast),period=data.properties.periods[0];
  if(!valid(period))throw Error('Invalid forecast');
  const result={period,savedAt:Date.now(),updatedAt:data.properties.updated||data.properties.generatedAt||new Date().toISOString()};
  try{localStorage.setItem(key,JSON.stringify(result));}catch(e){}
  return {...result,cached:false};
 }catch(e){
  try{const result=JSON.parse(localStorage.getItem(key));if(result&&now-result.savedAt>=0&&now-result.savedAt<=3*60*60*1000&&valid(result.period))return {...result,cached:true};}catch(e){}
  return null;
 }
}
function norwoodForecastLabel(result){
 if(!result)return 'View Norwood forecast ↗';
 const n=result.period,label=n.temperature+'°'+n.temperatureUnit+' · '+n.shortForecast;
 if(!result.cached)return label+(n.windSpeed?' · Wind '+n.windSpeed:'');
 const updated=new Date(result.updatedAt);
 const stamp=Number.isFinite(updated.getTime())?updated.toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}):'earlier';
 return label+' · Cached forecast · Updated '+stamp;
}
async function weather(){
 const temp=$('#temp'),forecast=$('#forecast');if(!temp&&!forecast)return;
 const result=await loadNorwoodForecast(),label=norwoodForecastLabel(result);
 if(temp){temp.textContent=result?'Forecast · '+label:'Weather';temp.classList.toggle('weather-title-long',label.length>24);temp.classList.toggle('weather-title-very-long',label.length>34);}
 if(forecast)forecast.textContent=result?(temp?'View full forecast ↗':label):'View Norwood forecast ↗';
} weather();

function newsSourceKey(x){
 return String(x.source||'Unknown').trim().toLowerCase();
}
function diversifyNewsChronologically(items){
 // Keep the feed fundamentally newest-first, but avoid long same-source runs
 // when another source has a nearly-as-recent story available.
 const out=(items||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date));
 const maxGap=36*60*60*1000;
 for(let i=2;i<out.length;i++){
  const s0=newsSourceKey(out[i-2]),s1=newsSourceKey(out[i-1]),s2=newsSourceKey(out[i]);
  if(!(s0===s1&&s1===s2))continue;
  const anchor=Date.parse(out[i].date);
  for(let j=i+1;j<out.length;j++){
   const candidate=Date.parse(out[j].date);
   if(!Number.isFinite(anchor)||!Number.isFinite(candidate)||anchor-candidate>maxGap)break;
   if(newsSourceKey(out[j])!==s2){
    const swap=out[i];out[i]=out[j];out[j]=swap;break;
   }
  }
 }
 return out;
}

const newsDateFormat = new Intl.DateTimeFormat('en-US', {
 timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric'
});

function consolidateShootingCoverage(items){
 const groups=new Map(), untouched=[];
 for(const item of items||[]){
  const date=String(item.date||'').slice(0,10);
  const text=`${item.title||''} ${item.summary||''} ${item.url||''} ${item.source||''}`;
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!/(?:shoot(?:ing|er)?|shot|gunshot|fired.{0,24}rounds?)/i.test(text)){untouched.push(item);continue;}
  if(!groups.has(date))groups.set(date,[]);
  groups.get(date).push({item,text});
 }
 for(const stories of groups.values()){
  const localIncident=stories.some(({text})=>/(?:Norwood|Nahatan|Pleasant)/i.test(text));
  if(!localIncident||stories.length<2){untouched.push(...stories.map(x=>x.item));continue;}
  const unique=[], urls=new Set();
  for(const {item} of stories){
   const url=String(item.url||'').split('?')[0];
   if(!url||urls.has(url))continue;
   urls.add(url);unique.push(item);
  }
  if(unique.length<2){untouched.push(...unique);continue;}
  unique.sort((x,y)=>{
   const official=z=>/norwood police|john guilfoil|jgpr/i.test(`${z.source||''} ${z.url||''}`) ? 1:0;
   return official(y)-official(x);
  });
  const primary=unique[0], related=unique.slice(1).map(story=>({
   source:String(story.source||'Local news'),
   title:String(story.title||'').replace(/\s+[–—-]\s+[^–—-]{2,60}$/,''),
   url:story.url
  }));
  untouched.push({...primary,title:'Norwood shooting investigation: updates and coverage',source:'Local news and Norwood Police',relatedCoverage:related});
 }
 return untouched;
}

function newsPageArticle(item){
 const source = (item.source || '').trim();
 const title = (item.title || '').trim();
 const suffix = ' - ' + source;
 const headline = source && title.length > suffix.length && title.toLowerCase().endsWith(suffix.toLowerCase())
  ? title.slice(0, -suffix.length) : title;
 const summary = (item.summary || '').trim();
 const image = item.image || item.thumbnail || item.image_url || item.imageUrl;
 const thumb = image ? `<img class="news-row-thumbnail" src="${esc(image)}" alt="" width="120" height="80" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
 const related=(item.relatedCoverage||[]).map(story=>`<a href="${esc(story.url)}" target="_blank" rel="noopener">${esc(story.source)}: ${esc(story.title)}</a>`).join(' · ');
 return `<article>
  <a class="news-story" href="${esc(item.url)}" target="_blank" rel="noopener">
   <div class="news-story-copy">
    <h3>${esc(headline)}</h3>
    ${summary ? `<p class="news-story-summary">${esc(summary)}</p>` : ''}
    <div class="news-story-meta">
     ${source ? `<span class="news-story-source">${esc(source)}</span><span aria-hidden="true">·</span>` : ''}
     <time datetime="${esc(item.date)}">${newsDateFormat.format(new Date(item.date))}</time>
    </div>
   </div>
   ${thumb}
  </a>
  ${related ? `<p class="news-story-summary"><strong>More coverage:</strong> ${related}</p>` : ''}
 </article>`;
}

function renderNews(items, episodes = []){
 const feed=$('#newsFeed'); if(!feed)return;
 const isHome=!!document.querySelector('#home'), now=Date.now(), day=24*60*60*1000, seen=new Set();
 const episodeUrls = new Set(episodes.map(episode => episode.url.replace(/\/$/, '')));
 const filtered=(items||[]).filter(x=>{if(episodeUrls.has((x.url||'').split('?')[0].replace(/\/$/,'')))return false;const d=Date.parse(x.date);if(!Number.isFinite(d)||d>now+day)return false;const editorialRecord=x.discovered_by==='editorial_verified'&&x.localVerified===true&&/^https:\/\/www\.norwoodrecord\.com\/article\//i.test(x.url||'');if(!editorialRecord&&!newsQuality(x).ok)return false;const k=(x.title||'').trim().toLowerCase()+'|'+(x.url||'');if(seen.has(k))return false;seen.add(k);return true;});
 const consolidated=consolidateShootingCoverage(filtered);
 const clean=isHome?consolidated:consolidated.filter(x=>!/^(town of norwood|norwood (police|fire|dpw|public works|light)|norwoodma\.gov)/i.test((x.source||'').trim()));
 let selected=[], selectedDays;
 if(isHome){
  // Homepage stays compact and adapts to the smallest recent window that supplies enough current stories.
  const ordered = diversifyNewsChronologically(clean);
  const windows=[7,14,21,30,45], target=20; selectedDays=45;
  for(const days of windows){const cutoff=now-days*day, candidate=ordered.filter(x=>Date.parse(x.date)>=cutoff);selected=candidate;selectedDays=days;if(candidate.length>=target)break;}
 }else{
  selectedDays=45;
  const cutoff=now-selectedDays*day;
  selected=clean.filter(x=>Date.parse(x.date)>=cutoff).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 }
 const latestEpisode = episodes[0];
 const ncmEpisode = isHome && latestEpisode ? `<article class="news-ncm-item"><a href="${esc(latestEpisode.url)}" target="_blank" rel="noopener"><small>Norwood Community Media · Weekly newscast</small><h3>${esc(latestEpisode.title)} · ${newsDateFormat.format(new Date(latestEpisode.date))}</h3><p>Watch the latest episode from NCM.</p></a></article>` : '';
 const initialHome=9;
 const visibleItems = isHome ? selected.slice(0,20) : [
  ...selected.slice(0,60),
  ...episodes.filter(episode => Date.parse(episode.date) >= now-selectedDays*day)
 ].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 const health=$('#feedHealth');
 if(health)health.textContent=visibleItems.length?`Local news from the past ${selectedDays} days · ${visibleItems.length} verified stor${visibleItems.length===1?'y':'ies'}`:'No verified local news is currently available';
 if(!visibleItems.length){feed.innerHTML='<article><h3>No current headlines available</h3><p>We’ll keep checking local sources automatically.</p></article>'+ncmEpisode;const btn=$('#moreNews');if(btn)btn.hidden=true;return;}
 const articleHtml=visibleItems.map((x,i)=>{
  if(!isHome)return newsPageArticle(x);
  return `<article class="${i>=initialHome?'news-extra':''}"><a href="${esc(x.url)}" target="_blank" rel="noopener"><h3>${esc(x.title)}</h3><p>${esc(x.summary||'Open the original article for details.')}</p></a></article>`;
 }).join('');
 feed.innerHTML=articleHtml+ncmEpisode;
 const btn=$('#moreNews'); if(btn)btn.hidden=!isHome||selected.length<=initialHome;
}
async function news(){
 const feed=$('#newsFeed'); if(!feed)return;
 let items=Array.isArray(window.NORWOOD_NEWS)?window.NORWOOD_NEWS.slice():[];
 let episodes = [];
 if(items.length)renderNews(items);
 const load = async (url, apply) => {
  try {
   const response = await fetch(url, {cache:'no-cache'});
   if (!response.ok) return;
   const data = await response.json();
   if (!Array.isArray(data)) return;
   apply(data);
   renderNews(items, episodes);
  } catch (error) {
   // Keep any headlines already rendered from the bundled data.
  }
 };
 await Promise.all([
  load('data/news.json?fresh='+Date.now(), data => { items = data; }),
  load('data/ncm-news-episodes.json', data => {
   const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
   episodes = data.filter(episode => episode.date <= today).map(episode => ({
    ...episode,
    date: episode.date + 'T12:00:00Z',
    source: 'Norwood Community Media',
    title: 'This Week on Norwood News (video)',
    summary: 'Watch the weekly local newscast from Norwood Community Media.'
   })).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  })
 ]);
 if(!items.length && !episodes.length)renderNews([]);
} news();

function dateKey(d){const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`;}
function parseLocalDate(s){if(!s)return null;const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12,0,0);}
function formatEventTime(t){const s=String(t||'').trim();if(!s||/^(?:0?0:00(?::00)?|12:00\s*AM)$/i.test(s))return '';const m=s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);if(!m)return s;let h=+m[1];if(+m[2]>59||h>23)return s;if(m[3]){if(h<1||h>12)return s;h=h%12+(m[3].toUpperCase()==='PM'?12:0);}return (h%12||12)+(m[2]==='00'?'':':'+m[2])+' '+(h>=12?'PM':'AM');}
function shortDate(s){const d=parseLocalDate(s);return d?d.toLocaleDateString([],{month:'short',day:'numeric'}):'';}
function monthDayRange(events){
 const dates=events.map(e=>parseLocalDate(e.start?.date)).filter(Boolean); if(!dates.length)return '';
 const a=dates[0],b=dates[dates.length-1];
 if(dateKey(a)===dateKey(b))return a.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'}).toUpperCase();
 if(a.getMonth()===b.getMonth())return `${a.toLocaleDateString([],{month:'long'}).toUpperCase()} ${a.getDate()}–${b.getDate()}`;
 return `${a.toLocaleDateString([],{month:'short',day:'numeric'}).toUpperCase()} – ${b.toLocaleDateString([],{month:'short',day:'numeric'}).toUpperCase()}`;
}
function eventKind(cat='community'){
 const m={recreation_class_group:'Recreation programs',live_music:'Live music',music:'Live music',music_community:'Music & community',performance:'Performance',school_theatre:'School theatre',sports_education:'Figure skating',sports:'Sports',food_culture:'Food & culture',food:'Food & drink',market:'Market',assistance:'Community assistance',business_community:'Local business',workshop:'Workshop',arts:'Arts & making',fundraiser:'Fundraiser',community:'Community',civic_meeting:'Town meeting'};return m[cat]||String(cat).replaceAll('_',' ');
}
function eventClass(cat='community'){if(/music/.test(cat))return'music';if(/arts|theatre|workshop/.test(cat))return'arts';if(/assistance/.test(cat))return'community';if(/food|market/.test(cat))return'food';if(/sport|skating|race|fitness/.test(cat))return'sports';if(/fund/.test(cat))return'fundraiser';return'community';}
function eventHasPaidAdmission(e){const cost=String(e.cost||'').trim().toLowerCase();return !!cost&&!/^free\b/.test(cost)&&!/donation|suggested/.test(cost)&&(/\$|admission|ticket|fee|per person|per child|per adult/.test(cost));}
function paidAdmissionIcon(e){return eventHasPaidAdmission(e)?'<span class="paid-admission" aria-label="Paid admission" title="Paid admission">$</span>':'';}
function eventTitleContext(e){
 const title=String(e.title||''),series=String(e.series||''),source=String(e.source_id||'');
 const notes=[];
 const expansions=[
   [/\bMICCA\b/i,'MICCA is the Massachusetts Instrumental and Choral Conductors Association.'],
   [/\bNHS\b/,'NHS means Norwood High School.'],
   [/\bPMA\b/,'PMA means the Norwood Parent Music Association.'],
   [/\bVFW\b/,'VFW means Veterans of Foreign Wars.'],
   [/\bDPW\b/,'DPW means Department of Public Works.'],
   [/\bCOA\b/,'COA means Council on Aging.']
 ];
 for(const [re,text] of expansions)if(re.test(title))notes.push(text);
 if(/marching band/i.test(series)||/nps-pma/i.test(source)||/\bMICCA\b|\bUSBANDS\b/i.test(title)){
   notes.push('This is a Norwood High School Marching Band event.');
 }
 return [...new Set(notes)].join(' ');
}
function eventHasRealTitle(e){
 const title=String(e.title||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 if(!title)return false;
 if(/^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|event|events|calendar|schedule)$/.test(title))return false;
 if(/^(?:(?:mon|tue|wed|thu|fri|sat|sun)(?:day)? )?\d{1,2}(?:st|nd|rd|th)?$/.test(title))return false;
 if(/^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]* (?:\d{1,2}(?:st|nd|rd|th)?(?: \d{4})?|\d{4})$/.test(title))return false;
 if(/^\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: \d{4})?$/.test(title))return false;
 return !/^\d{1,4}(?: \d{1,4}){1,2}$/.test(title);
}
function eventIsLocalBrewery(e){
 const sid=String(e.source_id||'').toLowerCase();
 if(sid==='castle-island-calendar'||sid==='irish-brewing-events'){
   const place=[e.venue,e.address,e.town].filter(Boolean).join(' ');
   if(/south boston|southie|old colony|02127|boston|seaport/i.test(place)&&!/norwood|02062|31 astor/i.test(place))return false;
   return /norwood|02062|31 astor/i.test(place);
 }
 return true;
}
function eventSummary(e){if(e?.recreation_group)return `${(e.grouped_events||[]).length} scheduled Recreation classes and programs. Open to see the daily list.`;const bits=[];if(e.start?.time&&e.start.time!=='00:00')bits.push(formatEventTime(e.start.time));if(e.end?.date&&e.end.date!==e.start?.date)bits.push(`${shortDate(e.start.date)}–${shortDate(e.end.date)}`);if(e.venue)bits.push(e.venue);if(e.organizer&&String(e.organizer).trim().toLowerCase()!==String(e.venue||'').trim().toLowerCase())bits.push(e.organizer);if(['castle-island-calendar','irish-brewing-events'].includes(String(e.source_id||'')))bits.push('Additional events may be available at other locations; visit the website for details.');if(e.town&&String(e.town).trim().toLowerCase()!=='norwood')bits.push(`${e.town}, MA`);if(e.cost)bits.push(e.cost);if(String(e.category||'').toLowerCase().includes('fundraiser')&&e.organizer)bits.push(`Benefits: ${e.organizer}`);const context=eventTitleContext(e);if(context)bits.push(context);return bits.join(' · ')||e.address||'Open source for details.';}
function eventPriority(e){
 const text=[e.title,e.notes,e.venue,e.address,e.organizer,e.source_id].filter(Boolean).join(' ').toLowerCase();
 if(/farmers'? market|farmer'?s market|town-farmers-market|town common|norwood common|580 washington st/.test(text))return 0;
 if(e.category==='assistance'||/food pantry|food assistance|food distribution|free meal|community meal|soup kitchen|clothing giveaway|diaper distribution|resource fair/.test(text))return 1;
 const religious=/\b(church|parish|chapel|congregation|temple|synagogue|mosque|mandir|worship|mass|bible|prayer|faith|ministry|saint catherine|st\. catherine|first congregational|grace episcopal|united church)\b/.test(text);
 return religious?2:1;
}
function eventIsSessionProgram(e){
 return e?.session_based===true&&e?.drop_in!==true;
}
function eventDisplayTier(e){
 const p=eventPriority(e);
 if(p===0)return 0;
 const religious=p===2;
 const session=eventIsSessionProgram(e);
 if(!session&&!religious)return 1;
 if(!session&&religious)return 2;
 if(session&&!religious)return 3;
 return 4;
}
function compareEventDisplay(a,b){
 const tier=eventDisplayTier(a)-eventDisplayTier(b);if(tier)return tier;
 const d=(a.start?.date||'').localeCompare(b.start?.date||'');if(d)return d;
 return (a.start?.time||'99:99').localeCompare(b.start?.time||'99:99');
}
function eventSourceKey(e){
 const combined=[e.source_id,e.organizer,e.venue].filter(Boolean).join(' ').toLowerCase();
 if(/library|morrill/.test(combined))return'norwood-library';
 return String(e.organizer||e.source_id||e.venue||'other').toLowerCase().replace(/[^a-z0-9]+/g,'-');
}
function diversifySameDayEvents(list){
 // Preserve chronological day order and the established priority tiers.
 // Within each day/tier, prefer another organizer when one is available.
 const byDate=new Map();
 list.forEach(e=>{const d=e.start?.date||'';if(!byDate.has(d))byDate.set(d,[]);byDate.get(d).push(e)});
 const out=[];
 let last='';
 [...byDate.keys()].sort().forEach(d=>{
   const day=byDate.get(d);
   for(let tier=0;tier<=4;tier++){
     const members=day.filter(e=>eventDisplayTier(e)===tier).sort(compareEventDisplay);
     const queues=new Map();
     members.forEach(e=>{const k=eventSourceKey(e);if(!queues.has(k))queues.set(k,[]);queues.get(k).push(e)});
     while(queues.size){
       const choices=[...queues.entries()].filter(([k])=>k!==last&&queues.size>1);
       const pool=choices.length?choices:[...queues.entries()];
       pool.sort((a,b)=>compareEventDisplay(a[1][0],b[1][0]));
       const [key,q]=pool[0],e=q.shift();out.push(e);last=key;if(!q.length)queues.delete(key);
     }
   }
 });
 return window.NorwoodEventAgenda?.intermixLibrary ? [...byDate.keys()].sort().flatMap(d=>window.NorwoodEventAgenda.intermixLibrary(out.filter(e=>(e.start?.date||'')===d),eventDisplayTier)) : out;
}
function diversifyAdjacentOrganizations(list){
 // Intermix only within the same day and priority tier, retaining time order within each source type.
 const out=[];
 for(let i=0;i<list.length;){
   const day=list[i].start?.date||'';
   let j=i+1;while(j<list.length&&(list[j].start?.date||'')===day)j++;
   const group=list.slice(i,j),diverse=[];
   for(let k=0;k<group.length;){
     const tier=eventDisplayTier(group[k]);let m=k+1;
     while(m<group.length&&eventDisplayTier(group[m])===tier)m++;
     const pending=group.slice(k,m);
     while(pending.length){
       const lastKey=eventSourceKey(diverse[diverse.length-1]||out[out.length-1]||{});
       const idx=pending.findIndex(e=>eventSourceKey(e)!==lastKey);
       diverse.push(pending.splice(Math.max(0,idx),1)[0]);
     }
     k=m;
   }
   const intermix=window.NorwoodEventAgenda?.intermixLibrary;
   out.push(...(intermix?intermix(diverse,eventDisplayTier):diverse));
   i=j;
 }
 return out;
}
async function loadEvents(){
 let items=Array.isArray(window.NORWOOD_EVENTS)?window.NORWOOD_EVENTS.slice():[];
 try{const r=await fetch('data/events.json',{cache:'no-store'});if(r.ok){const fresh=await r.json();if(Array.isArray(fresh))items=fresh;}}catch(e){}
 // Canonicalize the imported South Norwood Cultural District meeting after every feed refresh.
 // Retain compatibility with existing links using the original news-derived ID.
 const culturalOldId='2026-12-02-norwood-seeks-cultural-district-designation-f-a5cfd90';
 const culturalNewId='2026-12-02-south-norwood-cultural-district-information-session';
 const culturalMatches=items.filter(e=>
   e.id===culturalOldId || e.id===culturalNewId ||
   (e.start?.date==='2026-12-02' && /(?:norwood seeks cultural district designation for south norwood|south norwood cultural district community information session)/i.test(e.title||'')));
 if(culturalMatches.length){
   const canonical=culturalMatches[0];
   canonical.id=culturalNewId;
   canonical.title='South Norwood Cultural District Community Information Session';
   canonical.start={...canonical.start,date:'2026-12-02',time:'18:00'};
   canonical.venue='Coakley Middle School Library';
   canonical.address='Coakley Middle School, Norwood, MA';
   canonical.organizer='Norwood Cultural Council';
   canonical.notes='Community information session about the proposed South Norwood Cultural District. Learn about the designation and share input.';
   canonical.description=canonical.notes;
   items=items.filter(e=>e===canonical || !culturalMatches.includes(e));
 }
 const currentEventLink=new URL(location.href);
 if(currentEventLink.searchParams.get('event')===culturalOldId){
   currentEventLink.searchParams.set('event',culturalNewId);
   history.replaceState(null,'',currentEventLink.pathname+currentEventLink.search+currentEventLink.hash);
 }
 // Community-posted winter Swap Shop at the Town recycling facility.
 // Check both date and title to avoid duplicates if the official calendar feed imports it.
 if(!items.some(e=>e.start?.date==='2026-12-05'&&/swap shop/i.test(e.title||''))){
   items.push({
     id:'2026-12-05-winter-street-swap-shop',
     title:'Winter Street Swap Shop — Free Community Reuse Event',
     start:{date:'2026-12-05',time:'08:00'},
     end:{date:'2026-12-05',time:'12:00'},
     venue:'Winter Street Composting and Recycling Facility',
     address:'370 Winter Street, Norwood, MA 02062',
     town:'Norwood',category:'community',
     organizer:'Norwood Swap Shop',
     source_id:'neighbors-helping-neighbors-swap-shop-flyer-2026-12-05',
     public_access:'public',price:'Free',publish_candidate:true,curated_default:true,
     notes:'Give reusable items a second life and find a new-to-you treasure. Everything is free. WEATHER PERMITTING: Check for a weather-related update Friday morning, December 4, before going.'
   });
 }
 // Optional curated regional events. Keep them source-isolated: never add them to the
 // default Norwood community calendar, even if they are family shows or festivals.
 try{
   const regionalResponse=await fetch('data/regional-events.json',{cache:'no-store'});
   if(regionalResponse.ok){
     const regionalItems=await regionalResponse.json();
     if(Array.isArray(regionalItems)){
       for(const x of regionalItems){
         if(!x||!x.id||!x.title||!/^\d{4}-\d{2}-\d{2}$/.test(String(x.start_date||'')))continue;
         const id='regional-curated-'+x.id;
         if(items.some(e=>e.id===id))continue;
         items.push({
           id,title:x.title,start:{date:x.start_date,...(x.start_time?{time:x.start_time}:{})},
           ...(x.end_date?{end:{date:x.end_date}}:{}),
           venue:x.venue||'',town:x.city||'',category:'regional',
           organizer:x.venue||'Regional organizer',source_id:'regional-curated',
           source_url:x.source_url||'',public_access:'public',curated_default:false,
           whats_happening_default:false,calendar_ids:['regional-curated'],
           notes:[x.category,x.audience,x.notes].filter(Boolean).join(' · ')
         });
       }
     }
   }
 }catch(e){console.warn('Optional regional calendar unavailable',e)}
 // Community-submitted November 2026 events; avoid duplicate entries from future feed updates.
 if(!items.some(e=>e.start?.date==='2026-11-07'&&/winsmith mill holiday kickoff/i.test(e.title||''))){
  items.push({id:'winsmith-holiday-kickoff-2026',title:'Winsmith Mill Holiday Kickoff — Books and Bulldogs',start:{date:'2026-11-07',time:'10:00'},end:{date:'2026-11-07',time:'17:00'},venue:'Books and Bulldogs at Winsmith Mill',address:'61 Endicott Street, Norwood, MA',category:'community',organizer:'Books and Bulldogs',source_id:'books-and-bulldogs-community-post',public_access:'public',publish_candidate:true,curated_default:true,notes:'Holiday kickoff with Christmas-themed books, raffles and giveaways throughout the day. Meet small-town romance author Denise Latham from 10 AM to noon.'});
 }
 if(!items.some(e=>e.start?.date==='2026-11-08'&&/veterans.? day car show/i.test(e.title||''))){
  items.push({id:'veterans-day-car-show-2026-11-08',title:'Veterans Day Car Show — Norfolk Aggie',start:{date:'2026-11-08',time:'08:00'},venue:'Norfolk Aggie',address:'400 Main Street, Walpole, MA',category:'community',organizer:'Norfolk Aggie Ag Mechanics Club',source_id:'norfolk-aggie-car-show-date-change-flyer',public_access:'public',publish_candidate:true,curated_default:true,price:'$20 entry',notes:'DATE CHANGE: Rescheduled to Sunday, November 8. Gates open at 8 AM; trophies awarded at noon. Proceeds donated to Home Base veterans organization. Follow Norfolk Aggie Ag Mech Club for updates.'});
 }
 // Public community meetup shared November 6, 2026.
 if(!items.some(e=>e.start?.date==='2026-11-07'&&/castle island norwood meet.?up/i.test(e.title||''))){
  items.push({id:'castle-island-norwood-samoyed-meetup-2026',title:'Castle Island Norwood Meet Up — Boston Samoyeds',start:{date:'2026-11-07',time:'13:00'},venue:'Castle Island Brewing — Norwood',address:'31 Astor Avenue, Norwood, MA 02062',category:'community',organizer:'Lauren Soto and Boston Samoyeds',source_id:'boston-samoyeds-facebook-event',source_url:'https://www.castleislandbeer.com/norwood',public_access:'public',publish_candidate:true,curated_default:true,notes:'Public dog meetup. Dogs must be leashed. Indoor space and outdoor space if weather permits; food truck anticipated by organizer. Venue link provides location details.'});
 }
 // Flyer-verified Norwood High School Drama performances. Keep each first in its date's agenda.
 for (const [day,hour] of [['18','19:00'],['20','19:00'],['21','19:00'],['22','14:00']]) {
  const date='2026-11-'+day;
  if(!items.some(e=>e.start?.date===date && /it's a wonderful life/i.test(e.title||''))){
   items.push({id:'wonderful-life-nhs-2026-'+day,title:"It's a Wonderful Life — Norwood High School Drama",start:{date,time:hour},venue:'Norwood High School',address:'245 Nichols Street, Norwood, MA 02062',category:'arts',organizer:'Norwood High School Drama',source_id:'nhs-drama-wonderful-life-flyer',source_url:'https://gofan.co/app/school/MA14680_1?utm_source=GoFan&utm_medium=qrcode&utm_campaign=HQDashboardSchoolLink',purchase_url:'https://gofan.co/app/school/MA14680_1?utm_source=GoFan&utm_medium=qrcode&utm_campaign=HQDashboardSchoolLink',public_access:'public',publish_candidate:true,curated_default:true,agenda_priority:-100,price:'$10 general admission; $5 students and seniors',notes:'Norwood High School Drama presents It’s a Wonderful Life. Tickets $10 general admission, $5 students and seniors. Ticket link is the school’s GoFan ticketing page.'});
  }
 }
 // Official October 16 Town notice: November 2 hybrid information session for Town Meeting members.
 // End time is not published; display until the following day and allow normal event expiry.
 if(!items.some(e=>e.start?.date==='2026-11-02'&&/town meeting.*information session|information session.*town meeting/i.test(e.title||''))){
  items.push({id:'town-meeting-info-session-2026-11-02',title:'Town Meeting Information Session — Fall Special Town Meetings',start:{date:'2026-11-02',time:'18:30'},venue:'George Usevich Lecture Hall, Norwood High School',address:'245 Nichols Street, Norwood, MA 02062',category:'government',organizer:'Town of Norwood',source_id:'norwood-town-meeting-official-notice',source_url:'https://cms5.revize.com/revize/norwoodma25/Town%20Meeting/INFO%20SESSION%20NOV%202.pdf?t=202610161121230',public_access:'public',publish_candidate:true,curated_default:true,verification_status:'official_town_notice_2026-10-16',notes:'Information session for Town Meeting members about the Fall 2026 Special Town Meeting warrants and Yellow Sheets. In-person and virtual participation offered; Town and Norwood Community Media plan to record the session. Special Town Meetings begin November 16. Meeting end time not specified in the notice.'});
 }
 // An article headline describing Craft Affair is not a separate calendar event.
 // Preserve the actual craft fair record and its verified date/time.
 items=items.filter(e=>!(e.start?.date==='2026-10-17'&&e.source_id==='norwood-town-news'&&/a tradition of treasures/i.test(e.title||'')&&/craft affair/i.test(e.notes||'')));
 // Manually verified 2026 community event: keep visible until the automated source path
 // reliably discovers it, then this compatibility entry can be removed.
 if(!items.some(e=>e.start?.date==='2026-10-17'&&/\ba craft affair\b/i.test(e.title||'')&&/norwood high school/i.test(e.venue||''))){
   items.push({
     id:'2026-10-17-a-craft-affair-norwood',
     title:'A Craft Affair at Norwood',
     start:{date:'2026-10-17',time:'09:00'},
     end:{date:'2026-10-17',time:'14:30'},
     venue:'Norwood High School',
     address:'245 Nichols St, Norwood, MA 02062',
     category:'market',
     source_id:'norwood-craft-affair',
     source_url:'https://www.inasnapri.com/events',
     public_access:'public',
     publish_candidate:true,
     curated_default:true,
     verification_status:'manual_verified_2026-09-29',
     notes:'Annual public craft fair at Norwood High School.'
   });
 }
 // Flyer-verified Backstage Boosters performances; guard against duplicates from feeds.
 if(!items.some(e=>e.id==='fantasy-footsteps-2026-10-17'||(e.start?.date==='2026-10-17'&&/fantasy footsteps/i.test(e.title||'')))){
  items.push({id:'fantasy-footsteps-2026-10-17',title:'Fantasy Footsteps',start:{date:'2026-10-17',time:'18:00'},end:{date:'2026-10-17',time:'19:30'},venue:'Norwood High School',address:'245 Nichols St, Norwood, MA 02062',category:'arts',organizer:'Backstage Boosters',source_id:'backstage-boosters-flyer',public_access:'public',publish_candidate:true,curated_default:true,verification_status:'flyer_verified_2026-10-11',price:'$10 per person (cash only)',notes:'Family-friendly, stroller-friendly interactive fairy-tale theater. Wear your favorite costume and tour the sparkling halls while enjoying six original live skits. $10 per person; cash only.'});
 }
 if(!items.some(e=>e.id==='fantasy-footsteps-2026-10-18'||(e.start?.date==='2026-10-18'&&/fantasy footsteps/i.test(e.title||'')))){
  items.push({id:'fantasy-footsteps-2026-10-18',title:'Fantasy Footsteps',start:{date:'2026-10-18',time:'17:30'},end:{date:'2026-10-18',time:'18:30'},venue:'Norwood High School',address:'245 Nichols St, Norwood, MA 02062',category:'arts',organizer:'Backstage Boosters',source_id:'backstage-boosters-flyer',public_access:'public',publish_candidate:true,curated_default:true,verification_status:'flyer_verified_2026-10-11',price:'$10 per person (cash only)',notes:'Family-friendly, stroller-friendly interactive fairy-tale theater. Wear your favorite costume and tour the sparkling halls while enjoying six original live skits. $10 per person; cash only.'});
 }
 if(!items.some(e=>e.id==='fantasy-footsteps-2026-10-24'||(e.start?.date==='2026-10-24'&&/fantasy footsteps/i.test(e.title||'')))){
  items.push({id:'fantasy-footsteps-2026-10-24',title:'Fantasy Footsteps',start:{date:'2026-10-24',time:'18:00'},end:{date:'2026-10-24',time:'19:30'},venue:'Norwood High School',address:'245 Nichols St, Norwood, MA 02062',category:'arts',organizer:'Backstage Boosters',source_id:'backstage-boosters-flyer',public_access:'public',publish_candidate:true,curated_default:true,verification_status:'flyer_verified_2026-10-11',price:'$10 per person (cash only)',notes:'Family-friendly, stroller-friendly interactive fairy-tale theater. Wear your favorite costume and tour the sparkling halls while enjoying six original live skits. $10 per person; cash only.'});
 }
 if(!items.some(e=>e.id==='fantasy-footsteps-2026-10-25'||(e.start?.date==='2026-10-25'&&/fantasy footsteps/i.test(e.title||'')))){
  items.push({id:'fantasy-footsteps-2026-10-25',title:'Fantasy Footsteps',start:{date:'2026-10-25',time:'17:30'},end:{date:'2026-10-25',time:'18:30'},venue:'Norwood High School',address:'245 Nichols St, Norwood, MA 02062',category:'arts',organizer:'Backstage Boosters',source_id:'backstage-boosters-flyer',public_access:'public',publish_candidate:true,curated_default:true,verification_status:'flyer_verified_2026-10-11',price:'$10 per person (cash only)',notes:'Family-friendly, stroller-friendly interactive fairy-tale theater. Wear your favorite costume and tour the sparkling halls while enjoying six original live skits. $10 per person; cash only.'});
 }
 // Public board/committee meetings are maintained separately for the time-sensitive
 // alert system, but they also belong in the community calendar.
 try{
   const r=await fetch('data/civic-notices.json?fresh='+Date.now(),{cache:'no-store'});
   if(r.ok){
     const data=await r.json(), notices=Array.isArray(data)?data:(data.notices||[]);
     for(const n of notices){
       if(!['meeting','community_meeting'].includes(n.kind)||!n.date||n.cancelled===true||n.status==='cancelled')continue;
       const id='civic-meeting-'+String(n.date)+'-'+String(n.title||'meeting').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
       const civicTitleKey=s=>String(s||'').toLowerCase().replace(/\b(meeting|hearing|session)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
       // Treat source-title variants such as "Airport Commission" and
       // "Airport Commission Meeting" as the same civic event.
       const same=items.find(e=>e.id===id||(e.start?.date===n.date&&civicTitleKey(e.title)===civicTitleKey(n.title)&&(!n.start_time||!e.start.time||String(e.start.time).slice(0,5)===String(n.start_time).slice(0,5))));
       if(same){same.category='civic_meeting';same.calendar_ids=[...new Set([...(same.calendar_ids||[]),'town-meetings'])];continue;}
       items.push({
         id,
         title:/\b(meeting|hearing|session)\b/i.test(n.title||'')?n.title:(n.title||'Public')+' Meeting',
         start:{date:n.date,time:n.start_time||null},
         end:{date:n.date,time:n.end_time||null},
         venue:n.venue||'Town of Norwood',
         address:n.address||null,
         category:'civic_meeting',
         source_id:'town-civic-meetings',
         source_url:n.url&&!/calendar_data_handler/i.test(n.url)?n.url:'https://www.norwoodma.gov/calendar.php',
         calendar_ids:['town-meetings'],
         public_access:'public',
         publish_candidate:true,
         verification_status:'civic_notice',
         notes:'Come back to Norwood.ma at meeting time to watch live when a live stream is available.'
       });
     }
   }
 }catch(e){}
 const today=dateKey(new Date());return items.filter(e=>{const text=[e.title,e.series,e.notes,e.organizer,e.venue].filter(Boolean).join(' ').toLowerCase();if(/norwood blood drives|september 2026/.test(text)&&/blood/.test(text))return false;return (e.end?.date||e.start?.date||'')>=today&&e.publish_candidate!==false;}).sort((a,b)=>(a.start?.date||'').localeCompare(b.start?.date||'')||(a.start?.time||'99:99').localeCompare(b.start?.time||'99:99'));
}
function groupEvents(items){
 const now=new Date(),today=dateKey(now),tom=new Date(now);tom.setDate(tom.getDate()+1);const tomorrow=dateKey(tom);
 const next7=new Date(now);next7.setDate(next7.getDate()+7);const next7Key=dateKey(next7);
 // Sections must be contiguous date ranges. Never pull a later Saturday/Sunday
 // ahead of intervening weekdays merely to create a "This weekend" bucket.
 const g={today:[],tomorrow:[],next:[],save:[]};
 for(const e of items){const d=e.start?.date||'',end=e.end?.date||d;const activeToday=d<=today&&end>=today;if(activeToday)g.today.push(e);else if(d<today)continue;else if(d===tomorrow)g.tomorrow.push(e);else if(d>today&&d<=next7Key)g.next.push(e);else if(d>next7Key)g.save.push(e);}
 Object.keys(g).forEach(k=>{
  g[k]=diversifySameDayEvents(g[k]);
  // Within each What's Happening section, ongoing multi-day events follow
  // the day's ordinary/single-day events so they do not crowd out today's items.
  g[k]=g[k].map((e,i)=>({e,i})).sort((a,b)=>{
    const aMulti=!!(a.e.end?.date&&a.e.end.date!==a.e.start?.date);
    const bMulti=!!(b.e.end?.date&&b.e.end.date!==b.e.start?.date);
    return Number(aMulti)-Number(bMulti)||a.i-b.i;
  }).map(x=>x.e);
});
 return g;
}
function eventLinks(e){const links=[];const add=(url,label)=>{if(url&&!links.some(x=>x.url===url))links.push({url,label})};add(e.registration_url,'Participate / register');add(e.donation_url,'Donate / support');add(e.purchase_url,'Purchase / order');add(window.NorwoodEventAgenda?.venueSchedule?.(e),'Venue entertainment schedule');add((/\.(?:json|xml|ics|csv)(?:[?#]|$)|\/api\/|calendar_data_handler|\/feed\/?(?:[?#]|$)/i.test(String(e.source_url||'')) ? (e.source_id==='town-civic-meetings'||e.category==='civic_meeting' ? 'https://www.norwoodma.gov/' : '') : e.source_url),'Official event information');add(e.field_status_url,'Check field status');(Array.isArray(e.links)?e.links:[]).forEach(x=>{if(typeof x==='string')add(x,'More information');else if(x&&x.url)add(x.url,x.label||'More information')});return links;}
function eventDateType(e){
 const start=String(e.start?.date||''),end=String(e.end?.date||'');
 if(e.recurrence||e.recurring===true||e.schedule_days||e.selected_dates||e.occurrence_dates)return 'recurring';
 if(end&&start&&end!==start)return 'range';
 return 'single';
}
function eventDateBadge(e){
 const type=eventDateType(e);
 const label=type==='recurring'?'Recurring dates':type==='range'?'Multi-day event':'Single-day event';
 const symbol=type==='recurring'?'▦':type==='range'?'▤':'▣';
 return '<span class="event-duration-indicator" aria-label="'+label+'" title="'+label+'">'+symbol+'</span>';
}
function eventRow(e){
 const d=parseLocalDate(e.start?.date),day=d?d.getDate():'',mon=d?d.toLocaleDateString([],{month:'short'}).toUpperCase():'',dow=d?d.toLocaleDateString([],{weekday:'short'}).toUpperCase():'';
 const civic=e.category==='civic_meeting'?'<p class="civic-watch-note">Come back to Norwood.ma at meeting time to watch live.</p>':'';
 const multi=!!(e.end?.date&&e.start?.date&&e.end.date!==e.start.date);
 const range=multi?`<p class="event-date-range"><strong>Dates:</strong> ${esc(shortDate(e.start.date))} – ${esc(shortDate(e.end.date))}</p>`:'';
 return `<a class="event-row ${eventClass(e.category)}" href="events.html?event=${encodeURIComponent(e.id||'')}" data-event-details="${esc(e.id||'')}"><div class="event-date">${eventDateBadge(e)}<small>${multi?'THROUGH':dow}</small><b>${multi?`${day}–${parseLocalDate(e.end.date)?.getDate()||''}`:day}</b><span>${multi&&parseLocalDate(e.end.date)?.getMonth()!==d?.getMonth()?`${mon}–${parseLocalDate(e.end.date).toLocaleDateString([],{month:'short'}).toUpperCase()}`:mon}</span></div><div class="event-body"><div class="event-kind-line"><span class="event-kind">${esc(eventKind(e.category))}</span>${paidAdmissionIcon(e)}</div><h3>${esc(e.title)}</h3>${range}<p>${esc(eventSummary(e))}</p>${civic}</div><span class="event-arrow">+</span></a>`;
}
function eventMatchesCalendar(e,key){
 if(!key||key==='all')return true;
 const cat=String(e.category||'').toLowerCase();
 const text=[e.title,e.notes,e.venue,e.category].filter(Boolean).join(' ').toLowerCase();
 const rules={
  arts:()=>['live_music','music_community','performance','school_theatre','music','arts','open_mic','comedy'].includes(cat),
  family:()=>['family','families','kids','children','child','storytime','teen','youth','school','craft'].some(x=>text.includes(x)),
  sports:()=>['sports','sports_education'].includes(cat)||['5k','race','skating','sport','fitness','walk'].some(x=>text.includes(x)),
  fundraisers:()=>cat.includes('fundraiser')||['fundraiser','fundraising','benefit','charity'].some(x=>text.includes(x)),
  'food-markets':()=>['food','food_culture','market','market_festival'].includes(cat)||['market','fair','food','dinner','brunch'].some(x=>text.includes(x))
 };return rules[key]?rules[key]():true;
}
let allEventsForPage=[],eventView='list';
function eventSearchText(e){return [e.title,e.notes,e.venue,e.address,e.town,e.category,e.organizer].filter(Boolean).join(' ').toLowerCase();}
let calendarCursor=new Date(),calendarSelected='';
function renderCalendarView(items){
 const byDate=new Map();for(const e of items){const k=e.start?.date;if(!k)continue;if(!byDate.has(k))byDate.set(k,[]);byDate.get(k).push(e)}
 if(!calendarSelected){calendarSelected=dateKey(new Date());calendarCursor=new Date(new Date().getFullYear(),new Date().getMonth(),1)}
 const y=calendarCursor.getFullYear(),m=calendarCursor.getMonth(),first=new Date(y,m,1),days=new Date(y,m+1,0).getDate(),lead=first.getDay();
 const cells=[];for(let i=0;i<lead;i++)cells.push('<span class="month-empty" aria-hidden="true"></span>');
 for(let day=1;day<=days;day++){const k=dateKey(new Date(y,m,day)),count=(byDate.get(k)||[]).length;cells.push(`<button class="month-day ${k===calendarSelected?'selected':''} ${count?'has-events':''}" data-calendar-date="${k}" aria-pressed="${k===calendarSelected}"><span>${day}</span>${count?`<small>${count} event${count===1?'':'s'}</small>`:''}</button>`)}
 const chosen=diversifySameDayEvents((byDate.get(calendarSelected)||[]).slice()),selectedDate=parseLocalDate(calendarSelected);
 return `<section class="month-calendar"><div class="month-nav"><button type="button" data-month-step="-1" aria-label="Previous month">‹</button><h2>${calendarCursor.toLocaleDateString([],{month:'long',year:'numeric'})}</h2><button type="button" data-month-step="1" aria-label="Next month">›</button></div><div class="month-weekdays" aria-hidden="true">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<b>'+x+'</b>').join('')}</div><div class="month-grid">${cells.join('')}</div></section><section class="event-period calendar-selection"><div class="event-period-head"><h2>${selectedDate?selectedDate.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'}):'Select a day'}</h2></div><div class="event-list">${chosen.length?chosen.map(eventRow).join(''):'<p>No events currently listed for this day.</p>'}</div></section>`;
}
// Combine Temple Beth David's individual feed entries into one day-level listing.
const templeBethDavidGroups=new Map();
function isTempleBethDavidEvent(e){
 const source=String(e.source_id||'').toLowerCase();
 const org=[e.organizer,e.venue].filter(Boolean).join(' ').toLowerCase();
 return /temple[-_ ]beth[-_ ]david|beth[-_ ]david/.test(source)||/temple beth david/.test(org);
}
function consolidateTempleBethDavid(items){
 templeBethDavidGroups.clear();
 const result=[];
 for(const e of items){
  if(!isTempleBethDavidEvent(e)||!e.start?.date){result.push(e);continue;}
  const date=e.start.date,id='temple-beth-david-day-'+date;
  if(!templeBethDavidGroups.has(id)){
   templeBethDavidGroups.set(id,[]);
   result.push({...e,id,title:'Temple Beth David event',start:{date},end:{date},notes:'Select to see Temple Beth David events and links for this day.',cost:null,recurrence:null,recurring:false,calendar_ids:e.calendar_ids});
  }
  templeBethDavidGroups.get(id).push(e);
 }
 return result;
}
function openTempleBethDavidDetails(id){
 const events=templeBethDavidGroups.get(id),dlg=$('#eventDetailsDialog'),box=$('#eventDetailsContent');
 if(!events?.length||!dlg||!box)return false;
 const date=events[0].start.date;
 const dateLabel=parseLocalDate(date)?.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric',year:'numeric'})||date;
 box.innerHTML='<p class="eyebrow">Temple Beth David</p><h2 id="eventDetailsTitle">Events for '+esc(dateLabel)+'</h2>'+
 events.map(e=>{
  const times=[e.start?.time&&formatEventTime(e.start.time),e.end?.time&&formatEventTime(e.end.time)].filter(Boolean).join('–');
  const links=eventLinks(e);
  return '<section class="event-popup-facts"><h3>'+esc(e.title||'Event')+'</h3>'+
   (times?'<p><strong>Time:</strong> '+esc(times)+'</p>':'')+
   (e.venue?'<p><strong>Location:</strong> '+esc(e.venue)+'</p>':'')+
   (e.description?'<p>'+esc(e.description)+'</p>':'')+(e.notes&&e.notes!==e.description?'<p>'+esc(e.notes)+'</p>':'')+
   (links.length?'<div class="event-popup-websites">'+links.map(l=>'<a href="'+esc(l.url)+'" target="_blank" rel="noopener">'+esc(l.label)+' ↗</a>').join('')+'</div>':'')+eventPopupSharedActions(e)+'</section>';
 }).join('');
 dlg.showModal();return true;
}
function calendarListings(items, defaultOnly=false){
 const filtered=window.NORWOOD_CALENDAR_FILTER?.(items,defaultOnly)||[];
 return window.NorwoodEventAgenda?.deduplicate?.(filtered)||filtered;
}
function renderEventsPage(items){
 const host=$('#eventPeriods'); if(!host)return;
 const params=new URLSearchParams(location.search);
 const eventId=params.get('event');
 const calendarKey=params.get('calendar')||'all';
 const q=($('#eventSearch')?.value||'').trim().toLowerCase();
 items=calendarListings(items).filter(e=>eventMatchesCalendar(e,calendarKey)).filter(e=>!q||eventSearchText(e).includes(q));
 items=consolidateTempleBethDavid(items);
 const recreationGrouped=window.NorwoodEventAgenda?.groupRecreationPrograms?.(items)||items;
 if(eventId){
   const e=items.find(x=>String(x.id||'')===eventId)||recreationGrouped.find(x=>String(x.id||'')===eventId);
   if(e){
     // Use the same event row and action decorator as the main calendar.
     // A shared link presents it expanded, without maintaining a second detail template.
     host.innerHTML='<section class="event-period event-shared-detail"><div class="event-period-head"><p class="eyebrow">Event details</p><h2>'+esc(e.title)+'</h2></div><div class="event-agenda-list">'+window.NorwoodEventAgenda.row(e)+'</div><p class="event-full-calendar-link"><a href="events.html">See full Norwood.ma event calendar →</a></p></section>';
     const entry=host.querySelector('.event-agenda-entry');if(entry)entry.open=true;
     decorateAgendaSharing(e.recreation_group?e.grouped_events:[e]);
     const st=$('#eventsStatus');if(st)st.textContent='Showing full event information';
     return;
   }
 }
 const labels={all:'All community events',arts:'Arts, music & entertainment',family:'Family & kids',sports:'Sports & active events',fundraisers:'Fundraisers & benefits','food-markets':'Food, markets & fairs'};
 const title=document.querySelector('.events-hero h1'), intro=document.querySelector('.events-hero p:not(.eyebrow)');
 if(calendarKey!=='all'&&labels[calendarKey]){if(title)title.textContent=labels[calendarKey];if(intro)intro.textContent='A filtered Norwood.ma calendar view. Use the event link for the latest details.';}
 items=recreationGrouped;
 if(eventView==='calendar') host.innerHTML=renderCalendarView(items);
 else {
  const g=groupEvents(items),sections=[['today','Today'],['tomorrow','Tomorrow'],['next','Next few days'],['save','Save the date']];
  host.innerHTML=window.NorwoodEventAgenda.render(sections.flatMap(([k])=>g[k]));
  decorateAgendaSharing(items);
 }
 const st=$('#eventsStatus');if(st)st.textContent='';
}
function decorateAgendaSharing(items,root){
 const host=root||document.querySelector('#eventPeriods');if(!host)return;
 const shareable=items.flatMap(e=>e?.recreation_group?(e.grouped_events||[]):[e]);
 const byId=new Map(shareable.map(e=>[String(e.id||''),e]));
 host.querySelectorAll('.event-agenda-entry').forEach(entry=>{
  const id=entry.id.replace(/^agenda-/,'');const e=byId.get(id);if(!e)return;
  const summary=entry.querySelector('summary'),detail=entry.querySelector('.event-agenda-detail');if(!summary||!detail)return;
  const shareUrl=new URL('events.html',location.href);shareUrl.searchParams.set('event',id);
  const share=document.createElement('button');share.type='button';share.className='event-agenda-share';share.setAttribute('aria-label','Share '+(e.title||'event'));share.dataset.shareEvent=shareUrl.href;share.dataset.shareTitle='Event: '+(e.title||'Norwood event');share.dataset.shareText=eventShareMessage(e,shareUrl.href);
  share.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.2m-6.6 8.8 6.6 4.2"/></svg><span>Share</span>';
  summary.appendChild(share);
  const icon=(url,label)=>'<img src="'+esc(url)+'" alt="" width="15" height="15" loading="lazy"><span class="sr-only">'+esc(label)+'</span>';
  const link=(url,label,ico,download=false)=>'<a href="'+esc(url)+'" '+(download?'download="norwood-event.ics"':'target="_blank" rel="noopener"')+' title="'+esc(label)+'" aria-label="'+esc(label)+'">'+icon(ico,label)+'</a>';
  const cal= e.start?.date?'<div class="event-agenda-service"><strong>Add to calendar:</strong>'+link(googleCalendarUrl(e),'Google Calendar','https://calendar.google.com/googlecalendar/images/favicons_2020q4/calendar_31.ico')+'<button type="button" class="event-ics-download" data-ics-event="'+esc(String(e.id||''))+'" title="Download for Apple Calendar" aria-label="Download for Apple Calendar"><img src="https://www.apple.com/favicon.ico" alt="" width="15" height="15"></button>'+link(outlookCalendarUrl(e),'Outlook Calendar','assets/outlook-calendar-icon.svg')+'</div>':'';
  const q=eventMapQuery(e);
  const dirs=q?'<div class="event-agenda-service"><strong>Get directions:</strong>'+link('https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(q),'Google Maps','https://www.google.com/favicon.ico')+link('https://maps.apple.com/?daddr='+encodeURIComponent(q)+'&dirflg=d','Apple Maps','https://www.apple.com/favicon.ico')+'</div>':'';
  const official=eventLinks(e).find(x=>x.label!=='Venue entertainment schedule'&&/official|event|register|tickets/i.test(x.label))||eventLinks(e)[0];
  const schedule=window.NorwoodEventAgenda?.venueSchedule?.(e);
  const website=(official&&official.url!==schedule?'<div class="event-agenda-service"><a class="event-agenda-website" href="'+esc(official.url)+'" target="_blank" rel="noopener">Event website ↗</a></div>':'')+(schedule?'<div class="event-agenda-service"><a class="event-agenda-website" href="'+esc(schedule)+'" target="_blank" rel="noopener">Venue entertainment schedule ↗</a></div>':'');
  detail.querySelector('.event-agenda-links')?.remove();
  const updateLive=async()=>{
   try{
    const response=await fetch('data/ncm-now-playing.json?fresh='+Date.now(),{cache:'no-store'});
    if(!response.ok)return;
    const url=window.NorwoodEventAgenda.liveLink(e,await response.json());
    detail.querySelector('.event-calendar-watch-live')?.remove();
    if(url)detail.insertAdjacentHTML('afterbegin','<p class="event-calendar-watch-live"><a href="'+esc(url)+'" target="_blank" rel="noopener">Watch Live →</a></p>');
   }catch(_){}
  };
  if(/town meeting|committee|commission|board|information session/i.test(e.title||'')){
   updateLive();const liveTimer=setInterval(()=>{if(!entry.isConnected){clearInterval(liveTimer);return;}updateLive();},60000);
  }

  detail.querySelectorAll('p').forEach(p=>{if(p.textContent.includes('&nbsp;'))p.textContent=p.textContent.replace(/&nbsp;/g,' ');});
  detail.insertAdjacentHTML('beforeend','<div class="event-agenda-services">'+website+cal+dirs+'</div>');
  detail.querySelectorAll('[data-ics-event]').forEach(btn=>btn.addEventListener('click',()=>downloadEventIcs(e)));
 });
}
function renderHomeEvents(items){
 const host=$('#homeEvents');if(!host)return;
 const today=dateKey(new Date());
 const visible=calendarListings(items,true).filter(e=>(e.end?.date||e.start?.date||'')>=today);
 const groupedVisible=window.NorwoodEventAgenda?.groupRecreationPrograms?.(visible)||visible;
 const ranked=groupedVisible.map((e,i)=>({e,i})).sort((a,b)=>{
   const aStart=a.e.start?.date||'',bStart=b.e.start?.date||'';
   const aEnd=a.e.end?.date||aStart,bEnd=b.e.end?.date||bStart;
   const aOngoing=aStart<today&&aEnd>=today,bOngoing=bStart<today&&bEnd>=today;
   const aDisplay=aOngoing?today:aStart,bDisplay=bOngoing?today:bStart;
   // Chronology comes first: never let a priority event on a later date jump
   // ahead of ordinary events happening sooner.
   if(aDisplay!==bDisplay)return aDisplay.localeCompare(bDisplay);
   const aTier=eventDisplayTier(a.e),bTier=eventDisplayTier(b.e);
   if(aTier!==bTier)return aTier-bTier;
   if(aOngoing!==bOngoing)return Number(aOngoing)-Number(bOngoing);
   const t=(a.e.start?.time||'99:99').localeCompare(b.e.start?.time||'99:99');
   return t||a.i-b.i;
 }).map(x=>x.e);
 const limit=window.matchMedia('(max-width:850px)').matches?5:7;
 host.innerHTML=diversifyAdjacentOrganizations(ranked).slice(0,limit).map(e=>`<a href="events.html?event=${encodeURIComponent(e.id||'')}" data-event-details="${esc(e.id||'')}"><b>${esc(shortDate(e.start?.date))} · ${esc(e.title)} ${paidAdmissionIcon(e)}</b><span>${esc(eventSummary(e))}</span></a>`).join('')||'<span class="muted">No upcoming events currently verified.</span>';
}
function eventImageUrl(e){
 return [e.thumbnail_url,e.thumbnail,e.image_url,e.image,e.photo_url,e.photo,e.flyer_url].find(x=>typeof x==='string'&&/^https?:\/\//i.test(x))||'';
}
function eventLocationText(e){return [e.venue,e.address].filter(Boolean).join(' · ');}
function eventMapQuery(e){return String(e.address||e.venue||'').trim();}
function eventDateLabel(e){
 const a=parseLocalDate(e.start?.date),b=parseLocalDate(e.end?.date||e.start?.date);
 const one=a?a.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric',year:'numeric'}):(e.start?.date||'');
 if(!b||!e.end?.date||e.end.date===e.start?.date)return one;
 return one+' – '+b.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric',year:'numeric'});
}
function eventCalendarStamp(date,time){
 if(!date)return'';
 const d=String(date).replaceAll('-','');
 return time?d+'T'+String(time).replace(':','')+'00':d;
}
function eventNextDate(date){
 const d=parseLocalDate(date);if(!d)return date;d.setDate(d.getDate()+1);return dateKey(d);
}
function eventCalendarRange(e){
 const timed=!!(e.start?.time&&e.start.time!=='00:00');
 if(!timed)return {start:eventCalendarStamp(e.start?.date),end:eventCalendarStamp(eventNextDate(e.end?.date||e.start?.date)),allDay:true};
 return {start:eventCalendarStamp(e.start?.date,e.start?.time),end:eventCalendarStamp(e.end?.date||e.start?.date,e.end?.time||e.start?.time),allDay:false};
}
function eventCalendarDescription(e){
 const parts=[],context=eventTitleContext(e);
 if(context)parts.push(context);
 if(e.description)parts.push(e.description);
 if(e.notes&&e.notes!==e.description)parts.push(e.notes);
 if(e.organizer)parts.push('Organizer: '+e.organizer);
 if(e.cost)parts.push('Admission: '+e.cost);
 const links=eventExternalLinks(e);
 if(links.length){
   parts.push('More information:\n'+links.map(x=>x.label+': '+x.url).join('\n'));
 }
 return parts.filter(Boolean).join('\n\n');
}
function googleCalendarUrl(e){
 const r=eventCalendarRange(e),p=new URLSearchParams({action:'TEMPLATE',text:e.title||'Norwood event',dates:r.start+'/'+r.end});
 const where=eventLocationText(e),details=eventCalendarDescription(e);if(where)p.set('location',where);if(details)p.set('details',details);
 return 'https://calendar.google.com/calendar/render?'+p.toString();
}
function appleCalendarHref(e){
 const r=eventCalendarRange(e),loc=eventLocationText(e),desc=eventCalendarDescription(e);
 const safe=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
 const dt=r.allDay?';VALUE=DATE:':':';
 const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Norwood.ma//Events//EN','BEGIN:VEVENT','UID:'+safe((e.id||Date.now())+'@norwood.ma'),'DTSTART'+dt+r.start,'DTEND'+dt+r.end,'SUMMARY:'+safe(e.title),loc?'LOCATION:'+safe(loc):'',desc?'DESCRIPTION:'+safe(desc):'','END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\r\n');
 return 'data:text/calendar;charset=utf-8,'+encodeURIComponent(ics);
}
function outlookCalendarUrl(e){
 const r=eventCalendarRange(e),p=new URLSearchParams({path:'/calendar/action/compose',rru:'addevent',subject:e.title||'Norwood event',body:eventCalendarDescription(e),location:eventLocationText(e)});
 const iso=(date,time)=>date?date+'T'+(time||'00:00')+':00':'';
 p.set('startdt',iso(e.start?.date,e.start?.time));p.set('enddt',iso(e.end?.date||e.start?.date,e.end?.time||e.start?.time));
 if(r.allDay)p.set('allday','true');
 return 'https://outlook.office.com/calendar/0/deeplink/compose?'+p.toString();
}
function downloadEventIcs(e){
 const href=appleCalendarHref(e),blob=new Blob([decodeURIComponent(href.split(',').slice(1).join(','))],{type:'text/calendar;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='norwood-event.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function eventExternalLinks(e){
 const links=eventLinks(e),seen=new Set(),out=[];
 for(const x of links){if(!x.url||seen.has(x.url))continue;seen.add(x.url);out.push(x);if(out.length===3)break}
 return out;
}
function brandIcon(src,alt){return '<img class="event-brand-icon" src="'+src+'" alt="'+alt+'">';}
function eventShareMessage(e,url){
 const lines=[e.title||'Norwood event'];
 if(e.start?.date){const date=eventDateLabel(e);const time=e.start.time&&e.start.time!=='00:00'?formatEventTime(e.start.time):'';lines.push([date,time].filter(Boolean).join(' · '));}
 const venue=eventLocationText(e);if(venue)lines.push(venue);
 lines.push('Event details on Norwood.ma: '+url);
 return lines.join('\n');
}
function eventPopupSharedActions(e, options={}){
 const q=eventMapQuery(e), links=eventExternalLinks(e);
 const maps=q?'<div class="event-popup-actions"><strong>Directions:</strong><a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q)+'" target="_blank" rel="noopener">Google Maps</a><a href="https://maps.apple.com/?q='+encodeURIComponent(q)+'" target="_blank" rel="noopener">Apple Maps</a></div>':'';
 const hasDate=!!e.start?.date;
 const calendars=hasDate?'<div class="event-popup-actions"><strong>Add to Calendar:</strong><a href="'+esc(googleCalendarUrl(e))+'" target="_blank" rel="noopener">Google Calendar</a><a href="'+esc(appleCalendarHref(e))+'" download="norwood-event.ics">Apple / Outlook (.ics)</a></div>':'';
 const eventUrl=new URL('events.html',location.href);eventUrl.searchParams.set(options.rec?'rec':'event',String(e.id||''));
 const shareUrl=eventUrl.href, shareTitle=(e.title||'Norwood event')+' — Norwood.ma',shareText=eventShareMessage(e,shareUrl);
 const sharing='<div class="event-popup-actions"><strong>Share event:</strong><button type="button" data-share-event="'+esc(shareUrl)+'" data-share-title="'+esc(shareTitle)+'" data-share-text="'+esc(shareText)+'">Share / more apps</button><a href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(shareUrl)+'" target="_blank" rel="noopener">Facebook</a><a href="https://twitter.com/intent/tweet?text='+encodeURIComponent(shareText)+'" target="_blank" rel="noopener">X</a><a href="https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(shareUrl)+'" target="_blank" rel="noopener">LinkedIn</a><a href="https://wa.me/?text='+encodeURIComponent(shareText)+'" target="_blank" rel="noopener">WhatsApp</a><button type="button" data-copy-event="'+esc(shareUrl)+'">Copy link</button><button type="button" data-copy-event="'+esc(shareText)+'">Copy event description</button></div>';
 const websites=links.length?'<div class="event-popup-websites"><strong>More information:</strong>'+links.map(x=>'<a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.label)+' ↗</a>').join('')+'</div>':'';
 const cost=e.cost||e.fees;
 const costNote='<p class="event-popup-notes"><strong>'+(cost?(/free|no charge/i.test(String(cost))?'Cost: ':'Reported cost (confirm with organizer): ')+esc(cost):'Cost not confirmed — check with organizer')+'</strong></p>';
 return '<div class="event-popup-quick-actions">'+(hasDate?'<details class="event-action-menu"><summary>＋ Add to Calendar</summary>'+calendars+'</details>':'')+'<details class="event-action-menu"><summary>↗ Share</summary>'+sharing+'</details>'+(q?'<details class="event-action-menu"><summary>⌖ Directions</summary>'+maps+'</details>':'')+'</div>'+websites+'<details class="event-popup-more"><summary>More event information</summary>'+costNote+'</details>'+'<p class="event-popup-referral">Please let the event host or organizer know you found this event on Norwood.ma</p>';
}
function openEventDetails(id){
 const recreationGroup=window.NorwoodEventAgenda?.recreationGroup?.(id);
 if(recreationGroup){const dlg=$('#eventDetailsDialog'),box=$('#eventDetailsContent');if(!dlg||!box)return;box.innerHTML='<div class="event-popup-unified"><div class="event-agenda-list">'+window.NorwoodEventAgenda.row(recreationGroup)+'</div></div>';const entry=box.querySelector('.event-agenda-recreation-group');if(entry)entry.open=true;decorateAgendaSharing(recreationGroup.grouped_events,box);dlg.showModal();return;}
 const e=allEventsForPage.find(x=>String(x.id||'')===String(id||''));
 const dlg=$('#eventDetailsDialog'),box=$('#eventDetailsContent');
 if(!e||!dlg||!box)return;
 box.innerHTML='<div class="event-popup-unified"><div class="event-agenda-list">'+window.NorwoodEventAgenda.row(e)+'</div></div>';
 const entry=box.querySelector('.event-agenda-entry');if(entry)entry.open=true;
 decorateAgendaSharing([e],box);
 dlg.showModal();
}
function openRecreationProgramDetails(id){
 const r=(window.NORWOOD_RECREATION_PROGRAMS||[]).find(x=>String(x.id||'')===String(id||'')),dlg=$('#eventDetailsDialog'),box=$('#eventDetailsContent');if(!r||!dlg||!box)return;
 const range=[r.start_date&&shortDate(r.start_date),r.end_date&&r.end_date!==r.start_date&&shortDate(r.end_date)].filter(Boolean).join('–');
 const times=[r.start_time&&formatEventTime(r.start_time),r.end_time&&formatEventTime(r.end_time)].filter(Boolean).join('–');
 const notice=r.session_notice||((r.session_based&&!r.drop_in)?'This activity is part of a Recreation session. The session may already be underway, and advance registration may be required. Check MyRec for current availability before attending.':'');
 box.innerHTML='<p class="eyebrow">Norwood Recreation</p><h2 id="eventDetailsTitle">'+esc(r.name||r.program)+'</h2>'+(r.program&&r.program!==r.name?'<p><strong>Program:</strong> '+esc(r.program)+'</p>':'')+(range?'<p><strong>Session:</strong> '+esc(range)+'</p>':'')+(times?'<p><strong>Time:</strong> '+esc(times)+'</p>':'')+(r.ages?'<p><strong>Ages:</strong> '+esc(r.ages)+'</p>':'')+(r.venue?'<p><strong>Location:</strong> '+esc(r.venue)+'</p>':'')+(r.fees?'<p><strong>Fee:</strong> '+esc(r.fees)+'</p>':'')+(r.description?'<p>'+esc(r.description)+'</p>':'')+(notice?'<p class="event-session-notice"><strong>Session note:</strong> '+esc(notice)+'</p>':'')+'<div class="event-detail-links">'+(r.guide_url?'<p><a href="'+esc(r.guide_url)+'" target="_blank" rel="noopener">View Recreation Guide ↗</a></p>':'')+(r.registration_url?'<p><a href="'+esc(r.registration_url)+'" target="_blank" rel="noopener">Register / View Program on MyRec ↗</a></p>':'')+'</div>'+eventPopupSharedActions({id:r.id,title:r.name||r.program,start:{date:r.start_date,time:r.start_time},end:{date:r.end_date||r.start_date,time:r.end_time},venue:r.venue,notes:r.description,cost:r.fees,registration_url:r.registration_url,guide_url:r.guide_url},{rec:true});dlg.showModal();
}
async function events(){if(!$('#eventPeriods')&&!$('#homeEvents'))return;let items=await loadEvents();items=items.filter(e=>eventHasRealTitle(e)&&eventIsLocalBrewery(e));allEventsForPage=items;const eventId=new URLSearchParams(location.search).get('event');if(eventId&&!$('#eventPeriods'))setTimeout(()=>openEventDetails(eventId),0);const recId=new URLSearchParams(location.search).get('rec');if(recId)setTimeout(()=>openRecreationProgramDetails(recId),0);renderEventsPage(items);renderHomeEvents(items);
 const runEventSearch=()=>renderEventsPage(allEventsForPage); $('#eventSearch')?.addEventListener('input',runEventSearch); $('#eventSearchButton')?.addEventListener('click',runEventSearch); $('#eventSearch')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runEventSearch();}});
 document.querySelectorAll('[data-event-view]').forEach(b=>b.addEventListener('click',()=>{eventView=b.dataset.eventView;document.querySelectorAll('[data-event-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderEventsPage(allEventsForPage);})); document.addEventListener('click',e=>{const share=e.target.closest('[data-share-event]');if(share){e.preventDefault();if(navigator.share)navigator.share({title:share.dataset.shareTitle,text:share.dataset.shareText||share.dataset.shareTitle,url:share.dataset.shareEvent}).catch(()=>{});else navigator.clipboard?.writeText(share.dataset.shareEvent).then(()=>{const label=share.querySelector('span');if(label)label.textContent='Copied';}).catch(()=>{});return}const copy=e.target.closest('[data-copy-event]');if(copy){e.preventDefault();navigator.clipboard?.writeText(copy.dataset.copyEvent);copy.textContent='Copied';return}const detail=e.target.closest('[data-event-details]');if(detail){e.preventDefault();openEventDetails(detail.dataset.eventDetails);return}const close=e.target.closest('.event-details-close');if(close){$('#eventDetailsDialog')?.close();return}const day=e.target.closest('[data-calendar-date]');if(day){calendarSelected=day.dataset.calendarDate;renderEventsPage(allEventsForPage);return}const step=e.target.closest('[data-month-step]');if(step){calendarCursor=new Date(calendarCursor.getFullYear(),calendarCursor.getMonth()+Number(step.dataset.monthStep),1);calendarSelected=dateKey(calendarCursor);renderEventsPage(allEventsForPage)}});
}events();

if(document.querySelector('#transitMap') && window.L){
const map=L.map('transitMap',{scrollWheelZoom:false}).setView([42.190,-71.198],14);
const basemap=L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles &copy; Esri — Source: Esri, HERE, Garmin, USGS, NGA, EPA, USDA, NPS'}).addTo(map);
let vehicleLayer=L.layerGroup().addTo(map),stopLayer=L.layerGroup().addTo(map),railStopLayer=L.layerGroup().addTo(map),shapeLayer=L.layerGroup().addTo(map),railShapeLayer=L.layerGroup().addTo(map);
function vehicleIcon(kind,bearing){const emoji=kind==='bus'?'🚌':'🚆',bg=kind==='bus'?'#F2C100':'#785a91';return L.divIcon({className:'',html:`<div class="vehicle transit-vehicle" style="background:${bg};transform:rotate(${Number.isFinite(bearing)?bearing:0}deg)"><span style="display:block;transform:rotate(${Number.isFinite(bearing)?-bearing:0}deg)">${emoji}</span><i class="direction-arrow">▲</i></div>`,iconSize:[34,34],iconAnchor:[17,17]})}
function decodePolyline(str){let index=0,lat=0,lng=0,coords=[];while(index<str.length){let b,shift=0,result=0;do{b=str.charCodeAt(index++)-63;result|=(b&0x1f)<<shift;shift+=5}while(b>=0x20);lat+=(result&1)?~(result>>1):(result>>1);shift=0;result=0;do{b=str.charCodeAt(index++)-63;result|=(b&0x1f)<<shift;shift+=5}while(b>=0x20);lng+=(result&1)?~(result>>1):(result>>1);coords.push([lat/1e5,lng/1e5])}return coords}
const mbtaGet=u=>fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});function direction(route,v){const id=v.attributes.direction_id;return route?.attributes?.direction_destinations?.[id]||route?.attributes?.direction_names?.[id]||`Direction ${id}`}function busDir(v){return Number(v.attributes.direction_id)===0?'Inbound → Forest Hills':'Outbound → Walpole'}function railDir(v){const d=Number(v.attributes.direction_id);return d===1?'Inbound → Boston':'Outbound → Franklin/Foxboro'}function statusText(s){return String(s||'Live vehicle').toLowerCase().replaceAll('_',' ').replace(/^./,x=>x.toUpperCase())}function when(x){
 const value=x.attributes?.departure_time||x.attributes?.arrival_time;
 const dt=new Date(value||''), now=new Date(), diff=dt-now;
 if(!Number.isFinite(diff)||diff < -60000)return 'No current prediction';
 const min=Math.round(diff/60000);
 const eta=dt.toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
 if(diff>120*60000){
  const day=d=>d.toLocaleDateString('en-CA',{timeZone:'America/New_York'});
  const tomorrow=new Date(now);tomorrow.setDate(tomorrow.getDate()+1);
  const prefix=day(dt)===day(now)?'':day(dt)===day(tomorrow)?'Tomorrow at ':dt.toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric'})+' at ';
  return 'Est. '+prefix+eta;
 }
 return min<=0?'Due · est. '+eta:min+' min · est. '+eta;
}
function nearestPassedStop(v,stops){if(!stops.length)return'';const lat=v.attributes.latitude,lon=v.attributes.longitude;let best=null,bd=1e9;for(const s of stops){const a=s.attributes;if(!a.latitude)continue;const d=(a.latitude-lat)**2+(a.longitude-lon)**2;if(d<bd){bd=d;best=s}}return best?.attributes?.name||''}function stationTimes(pred){const groups={inbound:[],outbound:[]};pred.forEach(z=>(Number(z.attributes.direction_id)===1?groups.inbound:groups.outbound).push(when(z)));return `<div class="dir"><span>Inbound</span><span>${groups.inbound.slice(0,2).map(esc).join(' · ')||'No prediction'}</span></div><div class="dir"><span>Outbound</span><span>${groups.outbound.slice(0,2).map(esc).join(' · ')||'No prediction'}</span></div>`}

// MBTA schedules are a fallback, not live predictions. Fetch them separately so a
// prediction endpoint failure does not hide published service times.
async function railTimesForStop(stopId,fetchJSON){
 const base='https://api-v3.mbta.com/';
 const query='filter[route]=CR-Franklin&filter[stop]='+encodeURIComponent(stopId)+'&page[limit]=100';
 const [predResult,schedResult]=await Promise.allSettled([
  fetchJSON(base+'predictions?'+query),
  fetchJSON(base+'schedules?'+query)
 ]);
 const upcoming=items=>(items||[]).filter(x=>{
  const a=x.attributes||{},time=Date.parse(a.departure_time||a.arrival_time||'');
  return Number.isFinite(time)&&time>=Date.now()-60000;
 }).sort((a,b)=>Date.parse(a.attributes.departure_time||a.attributes.arrival_time)-Date.parse(b.attributes.departure_time||b.attributes.arrival_time));
 const predictions=upcoming(predResult.status==='fulfilled'?predResult.value.data:[]);
 const schedules=upcoming(schedResult.status==='fulfilled'?schedResult.value.data:[]);
 const grouped={inbound:[],outbound:[]};
 for(const dir of [0,1]){
  const live=predictions.filter(x=>Number(x.attributes.direction_id)===dir).slice(0,2);
  const fallback=schedules.filter(x=>Number(x.attributes.direction_id)===dir).slice(0,2);
  const values=live.length?live:fallback;
  grouped[dir===1?'inbound':'outbound']=values.map(x=>live.length?when(x):'Scheduled '+new Date(x.attributes.departure_time||x.attributes.arrival_time).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}));
 }
 return grouped;
}
function railTimesMarkup(grouped){
 return '<div class="dir"><span>Inbound</span><span>'+((grouped.inbound||[]).map(esc).join(' · ')||'No upcoming scheduled service')+'</span></div>'+
 '<div class="dir"><span>Outbound</span><span>'+((grouped.outbound||[]).map(esc).join(' · ')||'No upcoming scheduled service')+'</span></div>';
}

async function mbta(){try{const [br,tr,bv,tv,bs,rs,bh,rh]=await Promise.all([mbtaGet('https://api-v3.mbta.com/routes/34E'),mbtaGet('https://api-v3.mbta.com/routes/CR-Franklin'),mbtaGet('https://api-v3.mbta.com/vehicles?filter[route]=34E'),mbtaGet('https://api-v3.mbta.com/vehicles?filter[route]=CR-Franklin'),mbtaGet('https://api-v3.mbta.com/stops?filter[route]=34E'),mbtaGet('https://api-v3.mbta.com/stops?filter[route]=CR-Franklin'),mbtaGet('https://api-v3.mbta.com/shapes?filter[route]=34E'),mbtaGet('https://api-v3.mbta.com/shapes?filter[route]=CR-Franklin')]);vehicleLayer.clearLayers();stopLayer.clearLayers();railStopLayer.clearLayers();shapeLayer.clearLayers();railShapeLayer.clearLayers();
const localBusStops=(bs.data||[]).filter(x=>x.attributes.latitude>42.15&&x.attributes.latitude<42.23&&x.attributes.longitude>-71.24&&x.attributes.longitude<-71.15);(bv.data||[]).filter(v=>v.attributes.latitude).forEach(v=>{const loc=nearestPassedStop(v,localBusStops);L.marker([v.attributes.latitude,v.attributes.longitude],{icon:vehicleIcon('bus',v.attributes.bearing)}).bindPopup(`<b>34E · ${esc(busDir(v))}</b><br>${loc?`Last reported near <span class="bus-location">${esc(loc)}</span><br>`:''}${esc(statusText(v.attributes.current_status))}<br>Updated: ${new Date(v.attributes.updated_at).toLocaleTimeString()}`).addTo(vehicleLayer)});
(tv.data||[]).filter(v=>v.attributes.latitude).forEach(v=>{const toward=direction(tr.data,v);L.marker([v.attributes.latitude,v.attributes.longitude],{icon:vehicleIcon('train',v.attributes.bearing)}).bindPopup(`<b>Franklin/Foxboro · Toward ${esc(toward)}</b><br>${esc(statusText(v.attributes.current_status))}`).addTo(vehicleLayer)});
localBusStops.forEach(x=>L.circleMarker([x.attributes.latitude,x.attributes.longitude],{radius:5,color:'#003B71',weight:2,fillColor:'#fff',fillOpacity:1}).bindPopup(`<b>${esc(x.attributes.name)}</b><br>34E stop`).addTo(stopLayer));
const localRail=(rs.data||[]).filter(x=>/Norwood Central|Norwood Depot|Windsor Gardens/i.test(x.attributes.name));let stationCards=[];for(const x of localRail){const times=railTimesMarkup(await railTimesForStop(x.id,mbtaGet));stationCards.push(`<div class="station-arrivals"><b>${esc(x.attributes.name)}</b>${times}</div>`);L.circleMarker([x.attributes.latitude,x.attributes.longitude],{radius:8,color:'#785a91',weight:3,fillColor:'#fff',fillOpacity:1}).bindTooltip(esc(x.attributes.name),{permanent:true,direction:'top',className:'station-label',offset:[0,-8]}).bindPopup(`<b>🚆 ${esc(x.attributes.name)}</b><br>Franklin/Foxboro Line${times}`).addTo(railStopLayer)}document.querySelector('#selectedInfo').innerHTML=stationCards.join('');if(localRail.length>=3&&!map._norwoodInitialStationsFit){const bounds=L.latLngBounds(localRail.map(x=>[x.attributes.latitude,x.attributes.longitude]));map.invalidateSize();map.fitBounds(bounds,{padding:[32,38],maxZoom:14,animate:false});map._norwoodInitialStationsFit=true;}
(bh.data||[]).forEach(x=>x.attributes.polyline&&L.polyline(decodePolyline(x.attributes.polyline),{color:'#003B71',weight:5,opacity:.72}).addTo(shapeLayer));(rh.data||[]).forEach(x=>x.attributes.polyline&&L.polyline(decodePolyline(x.attributes.polyline),{color:'#785a91',weight:4,opacity:.7,dashArray:'8 6'}).addTo(railShapeLayer));$('#busStatus').textContent=`34E: ${bv.data?.length||0} live bus${bv.data?.length===1?'':'es'} · tap a bus for direction`;$('#railStatus').textContent=`Franklin/Foxboro: Norwood Central + Depot + Windsor Gardens · ${tv.data?.length||0} live train${tv.data?.length===1?'':'s'}`;$('#mapUpdated').textContent='LIVE · '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});}catch(e){$('#busStatus').textContent='Live MBTA data unavailable';$('#railStatus').textContent='Live MBTA data unavailable';$('#mapUpdated').textContent='MBTA CONNECTION ISSUE'}}mbta();setInterval(mbta,20000);
}


async function homeTransitAlerts(){
 const box=document.querySelector('#homeTransitAlerts');if(!box)return;
 try{const r=await fetch('https://api-v3.mbta.com/alerts?filter[route]=34E,CR-Franklin');if(!r.ok)throw Error(r.status);const j=await r.json(),alerts=j.data||[];
  if(!alerts.length){box.hidden=true;box.innerHTML='';return;}
  box.innerHTML='<span class="home-transit-alert-label">SERVICE ALERT'+(alerts.length===1?'':'S')+'</span><b>'+alerts.length+' current MBTA alert'+(alerts.length===1?'':'s')+'</b><small>View alert details →</small>';box.hidden=false;
 }catch(e){box.hidden=true;}
}homeTransitAlerts();setInterval(homeTransitAlerts,60000);

document.querySelector('#moreNews')?.addEventListener('click',function(){let feed=document.querySelector('#newsFeed');let open=feed.classList.toggle('expanded');this.textContent=open?'Show fewer headlines ↑':'Show more local headlines ↓'});
async function timely(){
 const box=document.querySelector('#timelyItems'),alert=document.querySelector('#timelyAlert');
 if(!box||!alert)return;
 // The site-wide strip is reserved for broadly relevant, genuinely urgent town information.
 // Transit service alerts belong in the homepage transit card and detailed Transit page instead.
 box.innerHTML='';alert.hidden=true;
} timely();

function featuredCommunity(){
 const data=window.NORWOOD_FEATURED||null, section=document.querySelector('#featuredCommunity'); if(!data||!section||!data.enabled)return;
 const today=new Date(); const starts=data.starts?new Date(data.starts+'T00:00:00'):null, expires=data.expires?new Date(data.expires+'T23:59:59'):null;
 if((starts&&today<starts)||(expires&&today>expires))return;
 document.querySelector('#featuredEyebrow').textContent=data.eyebrow||'AROUND TOWN';
 document.querySelector('#featuredTitle').textContent=data.title||''; document.querySelector('#featuredSummary').textContent=data.summary||'';
 const a=document.querySelector('#featuredLink'); if(data.url){a.href=data.url;a.textContent=(data.link_label||'Learn more')+' →';}else a.hidden=true; section.hidden=false;
}
featuredCommunity();


/* Rotate Hey, Norwood! notices in pairs every 20 seconds when more than two exist. */
(function initHeyNorwoodRotation(){
  const section=document.querySelector('.good-to-know-section .good-to-know');
  if(!section) return;
  const items=Array.from(section.querySelectorAll('.good-to-know-item'));
  if(items.length<=2) return;
  let start=0;
  function showPair(){
    const visible=new Set([start,(start+1)%items.length]);
    items.forEach((item,index)=>{
      item.hidden=!visible.has(index);
    });
  }
  showPair();
  window.setInterval(()=>{
    start=(start+2)%items.length;
    showPair();
  },20000);
})();
