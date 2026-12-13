// Browser-side DOM to native SceneGraph display list. No screenshots or video.
window.exportRokuLayout = function() {
 const root=document.querySelector('#screen')||document.querySelector('#stage').parentElement;
 const bounds=root.getBoundingClientRect(), scale=1280/bounds.width, nodes=[];
 const rect=e=>{const r=e.getBoundingClientRect();return {x:Math.round((r.left-bounds.left)*scale),y:Math.round((r.top-bounds.top)*scale),w:Math.round(r.width*scale),h:Math.round(r.height*scale)}};
 const color=c=>{const a=c.match(/[\d.]+/g)?.map(Number)||[];return a.length>=3?'0x'+a.slice(0,3).concat(Math.round((a[3]??1)*255)).map(n=>Math.round(n).toString(16).padStart(2,'0')).join(''):'0xffffffff'};
 for(const e of [root,...root.querySelectorAll('*')]){
 const c=getComputedStyle(e),r=rect(e);if(!r.w||!r.h||c.visibility==='hidden'||c.display==='none')continue;
 if(c.backgroundColor!=='rgba(0, 0, 0, 0)'&&c.backgroundColor!=='transparent')nodes.push({...r,type:'rect',color:color(c.backgroundColor)});
 const bg=c.backgroundImage.match(/url\(["']?(.*?)["']?\)/);if(bg)nodes.push({...r,type:'image',uri:new URL(bg[1],location.href).href});
 if(e.tagName==='IMG')nodes.push({...r,type:'image',uri:e.currentSrc||e.src});
 for(const t of e.childNodes){if(t.nodeType!==3||!t.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(t);const b=range.getBoundingClientRect();nodes.push({type:'text',x:Math.round((b.left-bounds.left)*scale),y:Math.round((b.top-bounds.top)*scale),w:Math.round(b.width*scale)+12,h:Math.round(b.height*scale)+12,text:t.textContent.trim(),size:Math.round(parseFloat(c.fontSize)*scale),color:color(c.color),bold:Number(c.fontWeight)>=600});}
 }return {width:1280,height:720,nodes};
};