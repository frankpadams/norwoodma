// Local desktop screensaver preferences. Ordinary /tv/ visits are unchanged.
(function(){
 const q=new URLSearchParams(location.search);
 if(q.get('desktop')!=='1')return;
 const keys=['news','events','weather','transit','fundraisers','photos','trivia','gas','hey','dinner'];
 const raw=q.get('modules'),modules=raw===null?new Set(keys):new Set(raw.split(',').filter(k=>keys.includes(k)));
 const speed=[8,15,30].includes(Number(q.get('speed')))?Number(q.get('speed')):15;
 const theme=['auto','dark','light'].includes(q.get('theme'))?q.get('theme'):'auto';
 const qr=q.get('qr')!=='0',clock=q.get('clock')!=='0';
 window.NorwoodDesktop=Object.freeze({speed,theme,qr,clock,has:key=>modules.has(key==='giving'?'fundraisers':key==='photo'?'photos':key)});
 const root=document.documentElement,media=matchMedia('(prefers-color-scheme: light)');
 function apply(){root.classList.toggle('desktop-light',theme==='light'||(theme==='auto'&&media.matches))}
 apply();if(theme==='auto')media.addEventListener?.('change',apply);
 root.classList.toggle('desktop-no-qr',!qr);root.classList.toggle('desktop-no-clock',!clock);
})();
