/* Local directory-to-development address matcher. No network APIs beyond local directory files. */
(function(root){
'use strict';
const suffix={ST:'STREET',STR:'STREET',RD:'ROAD',AVE:'AVENUE',AV:'AVENUE',LN:'LANE',DR:'DRIVE',CT:'COURT',CIR:'CIRCLE',PL:'PLACE',TER:'TERRACE',BLVD:'BOULEVARD',PKWY:'PARKWAY',HWY:'HIGHWAY',TPKE:'TURNPIKE',E:'EAST',W:'WEST',N:'NORTH',S:'SOUTH'};
const nonNorwood=/(?:,\s*|\s+)(?:EAST WALPOLE|WALPOLE|WESTWOOD|FOXBOROUGH|FOXBORO|DEDHAM|SHARON|CANTON|BOSTON|WEST ROXBURY|MEDFIELD|NEEDHAM|STOUGHTON|RANDOLPH)(?:,?\s+MA(?:SSACHUSETTS)?(?:\s+\d{5}(?:-\d{4})?)?)?\s*$/i;
function parseAddress(value){
 let s=String(value||'').trim().toUpperCase();
 if(!s||nonNorwood.test(s))return null;
 // A postal town or ZIP that isn't Norwood is not a local match.
 const zip=s.match(/\b(\d{5})(?:-\d{4})?\s*$/);if(zip&&zip[1]!=='02062')return null;
 if(/,\s*[^,]+\s*,?\s+MA(?:SSACHUSETTS)?(?:\s+\d{5}(?:-\d{4})?)?\s*$/i.test(s)&&!/\bNORWOOD(?:,?\s+MA)/i.test(s))return null;
 s=s.replace(/,?\s+NORWOOD(?:,?\s+MA(?:SSACHUSETTS)?(?:\s+02062(?:-\d{4})?)?)?\s*$/,'').replace(/,?\s+MA(?:SSACHUSETTS)?(?:\s+02062(?:-\d{4})?)?\s*$/,'').replace(/\s+02062(?:-\d{4})?\s*$/,'');
 s=s.replace(/\s+-\s+-\s*$/,'').replace(/\s+\([^)]*\)\s*$/,'').replace(/\s+-\s+[^0-9].*$/,'');
 let unit='';
 const u=s.match(/(?:,\s*|\s+)(?:SUITE|STE\.?|UNIT|APT\.?|APARTMENT|#)\s*#?\s*([A-Z0-9-]+)\s*$/);
 if(u){unit=u[1];s=s.slice(0,u.index);}
 s=s.replace(/[.,]/g,' ').replace(/\s*[-–]\s*/g,'-').replace(/\s*&\s*/g,'&').replace(/\s+/g,' ').trim();
 s=s.replace(/\b(?:BOSTON[- ](?:PROVIDENCE|PROV)|PROVIDENCE)\s+(?:TPKE|TURNPIKE|HWY|HIGHWAY)\b/g,'BOSTON PROVIDENCE HIGHWAY');
 s=s.split(' ').map(x=>suffix[x]||x).join(' ');
 const m=s.match(/^(\d+[A-Z]?)(?:([-&])(\d+[A-Z]?))?\s+(.+)$/);
 if(!m||!m[4]||/^(?:MA|NORWOOD)$/.test(m[4]))return null;
 const start=m[1],end=m[3]||start;
 if(m[2]&&(!/^\d+$/.test(start)||!/^\d+$/.test(end)))return null;
 if(m[2]&&Number(end)<Number(start))return null;
 return {street:m[4],start,end,range:!!m[2]&&start!==end,unit};
}
const nameKey=n=>String(n||'').toUpperCase().replace(/[+&]/g,' AND ').replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function normalizeListings(businesses,restaurants){
 const out=[];
 for(const b of businesses||[]){
  const row=Array.isArray(b)?{name:b[0],address:b[2]}:b;
  if(!row||!row.name||!row.address||row.town&&String(row.town).toLowerCase()!=='norwood')continue;
  if(/^(?:closed|permanently closed)$/i.test(row.status||'')||row.closed===true||row.active===false)continue;
  const address=parseAddress(row.address);if(address)out.push({name:row.name,address:row.address,parsed:address,source:'Business directory'});
 }
 for(const b of restaurants||[]){
  if(!b?.name||!b.address||b.town&&String(b.town).toLowerCase()!=='norwood'||b.closed===true||b.active===false||/closed/i.test(b.status||''))continue;
  const address=parseAddress(b.address);if(address)out.push({name:b.name,address:b.address,parsed:address,source:'Restaurant directory'});
 }
 return out;
}
function contains(range,single){
 if(!range.range||single.range||!(/^\d+$/.test(single.start)))return false;
 // A street number range permits only the matching side of a street when both endpoints agree.
 const a=Number(range.start),b=Number(range.end),n=Number(single.start);
 return n>=a&&n<=b&&((a%2!==b%2)||n%2===a%2);
}
function matches(q,b){
 if(q.street!==b.street)return null;
 // When a case specifies a suite, do not assign an unnamed or different tenant.
 if(q.unit&&q.unit!==b.unit)return null;
 if(q.start===b.start&&q.end===b.end)return q.unit?'Exact suite address':b.unit?'Listed tenant in building':'Exact street address';
 if(contains(q,b))return 'Within permit address range';
 if(contains(b,q))return 'Directory lists an address range including this property';
 return null;
}
function find(address,index){
 const q=parseAddress(address);if(!q)return [];
 const results=new Map();
 for(const b of index){const kind=matches(q,b.parsed);if(!kind)continue;
  const key=nameKey(b.name);
  if(!results.has(key))results.set(key,{name:b.name,address:b.address,kind,source:b.source});
 }
 return [...results.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
const api={parseAddress,normalizeListings,find};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
if(!root?.document)return;
let request;
function localData(globalName,path){
 if(Array.isArray(root[globalName]))return Promise.resolve(root[globalName]);
 return new Promise((resolve,reject)=>{
   const script=root.document.createElement('script');script.src=path;script.async=true;
   script.onload=()=>Array.isArray(root[globalName])?resolve(root[globalName]):reject(Error('Directory unavailable'));
   script.onerror=()=>{script.remove();reject(Error('Directory unavailable'));};
   root.document.head.append(script);
 });
}
root.norwoodDevelopmentBusinessMatches=address=>{
 if(!request)request=Promise.allSettled([
   localData('NORWOOD_BUSINESSES','data/businesses-data.js?v=20270101-development-directory'),
   localData('NORWOOD_RESTAURANTS','data/restaurants-data.js?v=20270101-development-directory')
 ]).then(results=>{
   if(results.every(r=>r.status==='rejected')){request=null;throw Error('Directories unavailable');}
   return normalizeListings(...results.map(r=>r.status==='fulfilled'?r.value:[]));
 });
 return request.then(index=>find(address,index));
};
})(typeof window!=='undefined'?window:null);
