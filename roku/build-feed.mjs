// Generate Roku's JSON feed from the same source files used by the website.
// Run from repo root: node roku/build-feed.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
const read=(p)=>fs.readFileSync(p,'utf8');
const load=(p,k)=>{const ctx={window:{}};vm.runInNewContext(read(p),ctx,{timeout:3000});return ctx.window[k]||[]};
const config=JSON.parse(read('tv/channel-config.json'));
const now=new Date();
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const cutoff=new Date(today+'T12:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()+config.eventDays);
const last=cutoff.toISOString().slice(0,10);
const slides=[];
const photoData=load('data/hero-photos-data.js','NORWOOD_HERO_PHOTOS');
const photoAssets=photoData.filter(x=>/Frank P. Adams/i.test(x.creator||'')&&/^assets\//.test(x.url||'')).map(x=>{const ext=x.url.split('.').pop().toLowerCase();if(!['jpg','jpeg','png'].includes(ext))return null; if(!fs.existsSync(x.url)||fs.statSync(x.url).size>500000)return null;const hash=crypto.createHash('sha256').update(fs.readFileSync(x.url)).digest('hex').slice(0,16);return {url:new URL(x.url,'https://www.norwood.ma/').href,key:hash+'.'+ext,title:x.title,credit:x.license||x.creator}}).filter(Boolean).slice(0,8);
const backgrounds=photoAssets.slice(0,4);
const add=(type,title,lines,extra={})=>{const c=config.slides.find(x=>x.type===type);if(c?.enabled)slides.push({type,title,lines,seconds:c.seconds,...extra})};
const pages=(type,title,rows,n=7)=>{for(let i=0;i<rows.length;i+=n)add(type,title,rows.slice(i,i+n))};
const civic=/^(Norwood Town Hall|Town Hall|Morrill Memorial Library|Norwood High School|Coakley Middle School|Norwood Town Common|Town Common|Norwood Civic Center|Civic Center)$/i;
const events=load('data/events-data.js','NORWOOD_EVENTS').filter(e=>e.publish_candidate===true&&e.public_access==='public'&&e.start?.date>=today&&e.start.date<=last&&(!e.town||e.town==='Norwood')&&civic.test(e.venue||'')&&!/cancel/i.test(e.title||'')).sort((a,b)=>a.start.date.localeCompare(b.start.date)||Number(/common/i.test(b.venue))-Number(/common/i.test(a.venue))||String(a.start.time||'').localeCompare(String(b.start.time||'')));
pages('events','Upcoming events',events.map(e=>[e.start.date.slice(5),e.start.time,e.title].filter(Boolean).join('  ·  ')));
const news=load('data/news-data.js','NORWOOD_NEWS').filter(n=>n.localVerified&&n.title&&!n.sponsored&&!n.isSponsored&&!n.advertisement&&!n.promotional&&!/sponsored|advertorial|advertisement|paid partnership|promotional content|affiliate content/i.test([n.title,n.category,n.type,n.label,...(Array.isArray(n.tags)?n.tags:[])].join(' '))&&now-new Date(n.date)>=0&&now-new Date(n.date)<=8*86400000).sort((a,b)=>new Date(b.date)-new Date(a.date));
const seen=new Set();pages('news','Norwood headlines',news.filter(n=>{const k=n.title.trim().toLowerCase();if(seen.has(k)||n.url&&seen.has(n.url))return false;seen.add(k);if(n.url)seen.add(n.url);return true}).map(n=>n.title+'  ·  '+n.source));
const trivia=load('data/trivia-questions.js','NORWOOD_TRIVIA_QUESTIONS').filter(x=>x.q&&Array.isArray(x.a)&&x.a.length===4&&Number.isInteger(x.c)&&x.c>=0&&x.c<4);
if(trivia.length){const offset=Math.floor(Date.parse(today+'T00:00:00Z')/86400000)*8;for(let i=0;i<Math.min(8,trivia.length);i++){const q=trivia[(offset+i)%trivia.length];add('trivia',q.q,q.a.map((a,i)=>'ABCD'[i]+'. '+a),{seconds:15});add('trivia','Answer: '+q.a[q.c],[q.fact||q.a[q.c]],{seconds:8});}}
const restaurants=load('data/restaurants-data.js','NORWOOD_RESTAURANTS').filter(r=>r.name&&r.dinner_spinner!==false&&r.food_menu!==false&&(!String(r.municipality||r.city||r.coverage||'').trim()||String(r.municipality||r.city||r.coverage).trim().toLowerCase()==='norwood')).map(r=>r.name);
for(const asset of photoAssets)add('photos',asset.title,[],{asset,credit:asset.credit,seconds:8});
add('station','Explore Norwood.ma',['Local news, events, restaurants and community resources.','www.Norwood.ma']);
const order=new Map(config.slides.map((s,i)=>[s.type,i]));slides.sort((a,b)=>order.get(a.type)-order.get(b.type));
fs.writeFileSync('tv/channel-feed.json',JSON.stringify({version:1,refreshSeconds:config.refreshSeconds,restaurants,backgrounds,slides})+'\n');
console.log('Generated',slides.length,'slides');
