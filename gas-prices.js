(()=>{'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const root=document.querySelector('#gasStations');
const money=v=>Number.isFinite(Number(v))?'$'+Number(v).toFixed(2):'—';
const reportDate=t=>{const d=new Date(t);return Number.isNaN(d.getTime())?'Date unavailable':new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric',day:'numeric',year:'2-digit',hour:'numeric',minute:'2-digit',hour12:true}).format(d);};
const reportedAt=(p,f='regular')=>{const m=p.fuel_reports?.[f];return m?(m.observed_at||m.updated||''):(!p.fuel_reports||f==='regular'?(p.observed_at||p.updated||p.reported_at||p.price_updated_at||p.checked||''):'');};
const reportLabel=(p,f='regular')=>{const m=p.fuel_reports?.[f],t=reportedAt(p,f);return m?.reported_text||(t?reportDate(t):'date unavailable');};
const gradeTitle=(p,f)=>{const m=p.fuel_reports?.[f],source=m?.source||p.source||'Source unavailable';return source+' · '+(m?.observed_at?'Checked on source ':'Reported ')+reportLabel(p,f);};
const gradeFresh=(p,f)=>{const t=Date.parse(reportedAt(p,f));if(Number.isFinite(t)){const age=Date.now()-t;return age>=0&&age<=48*3600000;}const ageText=p.fuel_reports?.[f]?.reported_text||'';const m=ageText.match(/seen\s+(\d+)\s+(minutes?|hours?|days?)\s+ago/i);if(!m)return false;const n=Number(m[1]),unit=m[2].toLowerCase(),age=n*(unit.startsWith('minute')?60000:unit.startsWith('hour')?3600000:86400000);return age<=48*3600000;};
const oldPrice=p=>!gradeFresh(p,'regular');
const gradePrice=(p,f)=>p[f]!=null&&p[f]!==''?money(p[f]):'—';
const gradeNote=(p,f)=>p[f]!=null&&!gradeFresh(p,f)?'<small class="gas-grade-note">Last report '+esc(reportLabel(p,f))+'</small>':'';
const fullAddress=s=>s.address+(s.nearby?', MA':', Norwood, MA');
const directions=s=>{const d=encodeURIComponent(fullAddress(s));return {
 google:'https://www.google.com/maps/dir/?api=1&destination='+d,
 apple:'https://maps.apple.com/?daddr='+d
};};
function render(prices={}){
 const stations=Object.entries(prices).map(([priceKey,p])=>({...p,name:p.display_name||priceKey,priceKey,address:p.address||'',phone:p.phone||'',nearby:!!p.nearby}));
 const rows=stations.map((s,i)=>({s,p:prices[s.priceKey]||{},i})).sort((a,b)=>{const astale=oldPrice(a.p),bstale=oldPrice(b.p);if(astale!==bstale)return astale?1:-1;if(astale)return a.i-b.i;const ap=Number(a.p.regular),bp=Number(b.p.regular),ah=Number.isFinite(ap)&&ap>0,bh=Number.isFinite(bp)&&bp>0;if(ah!==bh)return ah?-1:1;if(ah&&ap!==bp)return ap-bp;return a.i-b.i;});
 root.innerHTML=rows.map(({s,p})=>{const d=directions(s);return '<article class="gas-row"><div class="gas-station"><strong>'+esc(s.name)+(s.nearby?' <small>Nearby</small>':'')+'</strong><span>'+esc(fullAddress(s))+'</span></div><div class="gas-fuel regular"><span>Regular</span><b title="'+esc(gradeTitle(p,'regular'))+'">'+gradePrice(p,'regular')+'</b>'+gradeNote(p,'regular')+'</div><div class="gas-fuel"><span>Mid</span><b title="'+esc(gradeTitle(p,'midgrade'))+'">'+gradePrice(p,'midgrade')+'</b>'+gradeNote(p,'midgrade')+'</div><div class="gas-fuel"><span>Premium</span><b title="'+esc(gradeTitle(p,'premium'))+'">'+gradePrice(p,'premium')+'</b>'+gradeNote(p,'premium')+'</div><div class="gas-fuel"><span>Diesel</span><b title="'+esc(gradeTitle(p,'diesel'))+'">'+gradePrice(p,'diesel')+'</b>'+gradeNote(p,'diesel')+'</div><div class="gas-links"><div class="gas-directions" aria-label="Directions"><span>Directions:</span><a class="map-link" href="'+esc(d.google)+'" target="_blank" rel="noopener" aria-label="Directions in Google Maps" title="Google Maps"><img src="https://www.google.com/favicon.ico" alt="" width="16" height="16"></a><a class="map-link" href="'+esc(d.apple)+'" target="_blank" rel="noopener" aria-label="Directions in Apple Maps" title="Apple Maps"><img src="https://www.apple.com/favicon.ico" alt="" width="16" height="16"></a></div>'+(s.phone?'<a href="tel:'+esc(s.phone)+'">'+esc(s.phone)+'</a>':'')+((reportedAt(p)||p.fuel_reports?.regular?.reported_text)?'<small title="'+esc(gradeTitle(p,'regular'))+'">'+(oldPrice(p)?'Last report · ':'')+esc(reportLabel(p,'regular'))+'</small>':'<small>Report date unavailable</small>')+(p.fuel_reports?.regular?.source_url?'<a href="'+esc(p.fuel_reports.regular.source_url)+'" target="_blank" rel="noopener">Price source ↗</a>':'')+'</div></article>';}).join('');
}
render();
fetch('data/gas-prices.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(d&&d.stations){render(d.stations);const el=document.querySelector('#priceStatus');if(el)el.innerHTML='<strong>Prices:</strong> Reports from the past 48 hours appear first. Older reports remain visible with their last report dates; verify at the pump.';}}).catch(()=>{});
})();
