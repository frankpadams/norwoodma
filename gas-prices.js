(()=>{'use strict';
const stations=[
{name:'Norwood Gulf',address:'707 Neponset St',phone:'781-255-7368',map:'https://www.google.com/maps/search/?api=1&query=Norwood+Gulf+707+Neponset+St+Norwood+MA'},
{name:'Gulf — Broadway',address:'145 Broadway',map:'https://www.google.com/maps/search/?api=1&query=Gulf+145+Broadway+Norwood+MA'},
{name:"Mr. Frank's Food Mart",address:'917 Washington St',map:'https://www.google.com/maps/search/?api=1&query=Mr+Franks+Food+Mart+917+Washington+St+Norwood+MA'},
{name:'Sunoco — Route 1',address:'515 Providence Hwy',phone:'781-762-7380',map:'https://www.google.com/maps/search/?api=1&query=Sunoco+515+Providence+Hwy+Norwood+MA'},
{name:'Route 1 Auto Services',address:'305 Boston-Providence Turnpike',map:'https://www.google.com/maps/search/?api=1&query=Route+1+Auto+Services+305+Boston+Providence+Turnpike+Norwood+MA'},
{name:'Mobil — Route 1',address:'971 Providence Hwy',phone:'781-769-8945',map:'https://www.google.com/maps/search/?api=1&query=Mobil+971+Providence+Hwy+Norwood+MA'},
{name:'Marathon / Rojo',priceKey:'Irving Oil / Rojo',address:'69 Providence Hwy',phone:'781-762-8280',map:'https://www.google.com/maps/search/?api=1&query=Marathon+Rojo+69+Providence+Hwy+Norwood+MA'},
{name:"BJ's Gas Station",address:'1412–1420 Boston-Providence Turnpike',phone:'781-619-1250',map:'https://www.google.com/maps/search/?api=1&query=BJs+Gas+Norwood+MA'},
{name:'CITGO',address:'960 Boston Providence Hwy',phone:'781-769-8449',map:'https://www.google.com/maps/search/?api=1&query=Citgo+960+Boston+Providence+Hwy+Norwood+MA'},
{name:'Shell — Walpole Street',address:'491 Walpole St',phone:'781-551-9184',map:'https://www.google.com/maps/search/?api=1&query=Shell+491+Walpole+St+Norwood+MA'},
{name:'Mobil / On the Run — Norwood Center',address:'499 Washington St',phone:'781-769-6092',map:'https://www.google.com/maps/search/?api=1&query=Mobil+499+Washington+St+Norwood+MA'},
{name:'Shell — Pleasant Street',address:'238 Pleasant St',phone:'781-762-1952',map:'https://www.google.com/maps/search/?api=1&query=Shell+238+Pleasant+St+Norwood+MA'},
{name:'Costco Gas — Dedham',address:'200 Legacy Blvd, Dedham',phone:'781-251-9975',map:'https://www.google.com/maps/search/?api=1&query=Costco+Gas+200+Legacy+Blvd+Dedham+MA',nearby:true},
{name:'Costco Gas — Sharon',address:'160 Old Post Rd, Sharon',phone:'781-253-7640',map:'https://www.google.com/maps/search/?api=1&query=Costco+Gas+160+Old+Post+Rd+Sharon+MA',nearby:true}
];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const root=document.querySelector('#gasStations');
const money=v=>Number.isFinite(Number(v))?'$'+Number(v).toFixed(2):'—';
const reportDate=t=>{const d=new Date(t);return Number.isNaN(d.getTime())?'Date unavailable':new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric',day:'numeric',year:'2-digit',hour:'numeric',minute:'2-digit',hour12:true}).format(d);};
const reportedAt=(p,f='regular')=>{const m=p.fuel_reports?.[f];return m?(m.observed_at||m.updated||''):(!p.fuel_reports||f==='regular'?(p.observed_at||p.updated||p.reported_at||p.price_updated_at||p.checked||''):'');};
const gradeTitle=(p,f)=>{const m=p.fuel_reports?.[f],t=reportedAt(p,f),source=m?.source||p.source||'Source unavailable';return t?source+' · '+(m?.observed_at?'Checked on source ':'Reported ')+reportDate(t):'Report date unavailable';};
const gradeFresh=(p,f)=>{const t=Date.parse(reportedAt(p,f)),age=Date.now()-t;return Number.isFinite(t)&&age>=0&&age<=48*3600000;};
const oldPrice=p=>!gradeFresh(p,'regular');
const gradePrice=(p,f)=>gradeFresh(p,f)?money(p[f]):'—';
const gradeNote=(p,f)=>{const t=reportedAt(p,f);return p[f]!=null&&!gradeFresh(p,f)?'<small class="gas-grade-note">Last report '+esc(t?reportDate(t):'date unavailable')+'</small>':'';};
const fullAddress=s=>s.address+(s.nearby?', MA':', Norwood, MA');
const directions=s=>{const d=encodeURIComponent(fullAddress(s));return {
 google:'https://www.google.com/maps/dir/?api=1&destination='+d,
 apple:'https://maps.apple.com/?daddr='+d
};};
function render(prices={}){
 const rows=stations.map((s,i)=>({s,p:prices[s.name]||prices[s.priceKey]||{},i})).sort((a,b)=>{const astale=oldPrice(a.p),bstale=oldPrice(b.p);if(astale!==bstale)return astale?1:-1;if(astale)return a.i-b.i;const ap=Number(a.p.regular),bp=Number(b.p.regular),ah=Number.isFinite(ap)&&ap>0,bh=Number.isFinite(bp)&&bp>0;if(ah!==bh)return ah?-1:1;if(ah&&ap!==bp)return ap-bp;return a.i-b.i;});
 root.innerHTML=rows.map(({s,p})=>{const d=directions(s);return '<article class="gas-row"><div class="gas-station"><strong>'+esc(s.name)+(s.nearby?' <small>Nearby</small>':'')+'</strong><span>'+esc(fullAddress(s))+'</span></div><div class="gas-fuel regular"><span>Regular</span><b title="'+esc(gradeTitle(p,'regular'))+'">'+gradePrice(p,'regular')+'</b>'+gradeNote(p,'regular')</div><div class="gas-fuel"><span>Mid</span><b title="'+esc(gradeTitle(p,'midgrade'))+'">'+gradePrice(p,'midgrade')+'</b>'+gradeNote(p,'midgrade')</div><div class="gas-fuel"><span>Premium</span><b title="'+esc(gradeTitle(p,'premium'))+'">'+gradePrice(p,'premium')+'</b>'+gradeNote(p,'premium')</div><div class="gas-fuel"><span>Diesel</span><b title="'+esc(gradeTitle(p,'diesel'))+'">'+gradePrice(p,'diesel')+'</b>'+gradeNote(p,'diesel')</div><div class="gas-links"><div class="gas-directions" aria-label="Directions"><span>Directions:</span><a class="map-link" href="'+esc(d.google)+'" target="_blank" rel="noopener" aria-label="Directions in Google Maps" title="Google Maps"><img src="https://www.google.com/favicon.ico" alt="" width="16" height="16"></a><a class="map-link" href="'+esc(d.apple)+'" target="_blank" rel="noopener" aria-label="Directions in Apple Maps" title="Apple Maps"><img src="https://www.apple.com/favicon.ico" alt="" width="16" height="16"></a></div>'+(s.phone?'<a href="tel:'+esc(s.phone)+'">'+esc(s.phone)+'</a>':'')+(reportedAt(p)?'<small title="'+esc(new Date(reportedAt(p)).toLocaleString('en-US',{timeZone:'America/New_York'}))+'">'+(oldPrice(p)?(p.observed_at?'Last source check · ':'Last report · '):(p.observed_at?'Checked on source ':'Reported '))+esc(reportDate(reportedAt(p)))+'</small>':'<small>Report date unavailable</small>')+(p.fuel_reports?.regular?.source_url?'<a href="'+esc(p.fuel_reports.regular.source_url)+'" target="_blank" rel="noopener">Price source ↗</a>':'')+'</div></article>';}).join('');
}
render();
fetch('data/gas-prices.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(d&&d.stations){render(d.stations);const el=document.querySelector('#priceStatus');if(el)el.innerHTML='<strong>Prices:</strong> Only reports from the past 48 hours are shown. Older cached prices are hidden; their last report dates remain visible.';}}).catch(()=>{});
})();
