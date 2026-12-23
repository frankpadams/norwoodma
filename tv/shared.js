/* Shared data-only TV helpers. No downloaded executable configuration. */
(function () {
  'use strict';
  const zone='America/New_York', day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const compact=t=>new Date(t).toLocaleTimeString('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit'}).replace(/:00(?= [AP]M)/,'');
  function notices(data,now=Date.now(),today=day()){
    const rows=(Array.isArray(data?.notices)?data.notices:[]).filter(n=>n.title&&Date.parse(n.starts)<=now&&Date.parse(n.expires)>now);
    if(now-Date.parse(data?.generated_at)>43200000||!Number.isFinite(Date.parse(data?.generated_at)))return rows;
    for(const period of ['morning','night']){
      const passes=(data.iss_passes||[]).filter(p=>p.date===today&&p.period===period&&Date.parse(p.end)>now).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
      if(!passes.length)continue;
      rows.push({id:'iss-'+today+'-'+period,kind:'iss',title:'International Space Station visible over Norwood '+(period==='night'?'tonight':'this morning')+'!',detail:passes.map(p=>p.time+' ('+p.direction+')').join(' • ')+' · Look for a bright dot moving rapidly across the sky, weather permitting.',expires:passes.at(-1).end,url:'https://spotthestation.nasa.gov/'});
    }
    return rows;
  }
  function config(data,platform='web'){
    const cfg=data&&typeof data==='object'?data:{};
    const override=platform==='web'&&cfg.web&&typeof cfg.web==='object'?cfg.web:{};
    return {...cfg,...override,slideEnabled:{...cfg.slideEnabled,...override.slideEnabled},slideSeconds:{...cfg.slideSeconds,...override.slideSeconds}};
  }
  function activeScreens(cfg,today=day(),platform='web'){
    return (Array.isArray(cfg.customSlides)?cfg.customSlides:[]).filter(s=>s&&s.id&&s.title&&s.enabled!==false&&(!s.platform||s.platform===platform||s.platform==='both')&&(!s.startDate||s.startDate<=today)&&(!s.endDate||s.endDate>=today)&&['announcement','information','image','list','statistics'].includes(s.template||'announcement'));
  }
  function imageUrl(value){try{const u=new URL(value,location.origin+'/');return u.protocol==='https:'?u.href:''}catch{return ''}}
  window.NorwoodTVShared={day,compact,notices,config,activeScreens,imageUrl};
})();
