/* theme.js — APPEARANCE: light/dark mode, accent color, animated backgrounds, and custom wallpapers.
   Defaults are {mode:'system', effect:'none', wp:null}, so the app looks exactly as before until you change it.
   Effects are drawn on a fixed canvas behind the page. Static wallpapers and looping videos use a second
   fixed layer. Both pause when the tab is hidden and become static when the OS asks for reduced motion. */
const THEME_DEF={mode:'system',effect:'none',speed:1,intensity:1,accent:'',wp:null};
const THEME_EFFECTS=[['none','None'],['aurora','Aurora'],['stars','Stars'],['grid','Grid'],['waves','Waves'],['particles','Particles']];
const THEME_PRESETS=[['','Default'],['#6366f1','Indigo'],['#8b5cf6','Violet'],['#0ea5e9','Sky'],['#10b981','Emerald'],['#f43f5e','Rose'],['#f59e0b','Amber']];
const themeCfg=()=>({...THEME_DEF,...(S.theme||{})});
const reducedMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

function themeIsDark(){
  const t=document.documentElement.dataset.theme;
  return t? t=='dark' : matchMedia('(prefers-color-scheme:dark)').matches;
}
function themeOnColor(hex){
  const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex||'');
  if(!m)return'#fff';
  const r=parseInt(m[1],16),g=parseInt(m[2],16),b=parseInt(m[3],16);
  return(0.299*r+0.587*g+0.114*b)>150?'#0b1020':'#fff';
}
function themeColor(c,a){
  c=(c||'').trim();
  if(c.startsWith('#')){
    let h=c.slice(1);
    if(h.length==3)h=h.split('').map(x=>x+x).join('');
    if(h.length==6)return`rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${a})`;
  }
  const m=c.match(/rgba?\(([^)]+)\)/);
  if(m){const p=m[1].split(',').map(x=>parseFloat(x));return`rgba(${p[0]},${p[1]},${p[2]},${a})`}
  return c;
}
function applyTheme(){
  const c=themeCfg(),h=document.documentElement;
  if(c.mode=='light'||c.mode=='dark')h.dataset.theme=c.mode;else delete h.dataset.theme;
  if(c.accent){h.style.setProperty('--ac',c.accent);h.style.setProperty('--on',themeOnColor(c.accent))}
  else{h.style.removeProperty('--ac');h.style.removeProperty('--on')}
  fxApply();
  wpApply().catch(e=>wpStatus('Wallpaper error: '+e.message,true));
}

/* ---------- animated background ---------- */
const FX={raf:0,type:'none',t:0,t0:0,w:0,h:0,dpr:1,stars:[],parts:[]};
function fxCanvas(){
  let c=document.getElementById('fx');
  if(!c){c=document.createElement('canvas');c.id='fx';c.setAttribute('aria-hidden','true');document.body.prepend(c)}
  return c;
}
function fxSize(c){
  FX.dpr=Math.min(2,window.devicePixelRatio||1);
  FX.w=window.innerWidth;FX.h=window.innerHeight;
  c.width=Math.round(FX.w*FX.dpr);c.height=Math.round(FX.h*FX.dpr);
  const x=c.getContext('2d');x.setTransform(FX.dpr,0,0,FX.dpr,0,0);
  FX.stars=Array.from({length:90},()=>({x:Math.random(),y:Math.random(),z:.35+Math.random()*.9,p:Math.random()*Math.PI*2}));
  FX.parts=Array.from({length:48},()=>({x:Math.random(),y:Math.random(),vx:(Math.random()-.5)*.012,vy:(Math.random()-.5)*.012,r:1+Math.random()*1.6}));
}
function fxStop(){
  if(FX.raf)cancelAnimationFrame(FX.raf);
  FX.raf=0;FX.type='none';
  const c=document.getElementById('fx');
  if(c){c.classList.remove('on');const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height)}
  document.body.classList.remove('fx-on');
}
function fxApply(){
  const c=themeCfg();
  if(c.effect=='none'){fxStop();return}
  const cv=fxCanvas();
  cv.classList.add('on');document.body.classList.add('fx-on');
  if(FX.raf)cancelAnimationFrame(FX.raf);
  FX.type=c.effect;FX.t0=performance.now();FX.t=0;fxSize(cv);
  const loop=ts=>{
    if(FX.type=='none')return;
    FX.t=(ts-FX.t0)/1000;
    if(!document.hidden)fxDraw();
    FX.raf=reducedMotion()?0:requestAnimationFrame(loop);
  };
  FX.raf=requestAnimationFrame(loop);
}
function fxDraw(){
  const cv=document.getElementById('fx');if(!cv)return;
  const x=cv.getContext('2d'),w=FX.w,h=FX.h,dark=themeIsDark(),c=themeCfg();
  const accent=getComputedStyle(document.documentElement).getPropertyValue('--ac').trim()||'#3f4fd8';
  const speed=Math.max(.1,+c.speed||1),intensity=Math.max(.1,+c.intensity||1),t=FX.t;
  x.clearRect(0,0,w,h);
  if(FX.type=='aurora'){
    const cols=[accent,dark?'#7c3aed':'#a5b4fc',dark?'#0891b2':'#bae6fd'];
    for(let i=0;i<3;i++){
      const px=w*(.5+Math.sin(t*.10*speed+i*2.1)*.28),py=h*(.5+Math.cos(t*.08*speed+i*1.7)*.30);
      const r=Math.min(w,h)*(.34+.10*Math.sin(t*.12*speed+i))*(.85+.35*intensity);
      const g=x.createRadialGradient(px,py,0,px,py,r);
      g.addColorStop(0,themeColor(cols[i],.20*intensity));g.addColorStop(1,themeColor(cols[i],0));
      x.fillStyle=g;x.fillRect(0,0,w,h);
    }
  }else if(FX.type=='stars'){
    const col=dark?'#e2e8f0':'#334155';
    for(const s of FX.stars){
      const py=(s.y+t*.008*speed*s.z)%1,px=(s.x+t*.0015*speed)%1;
      const a=(.20+.60*Math.abs(Math.sin(t*.7+s.p)))*intensity,sz=s.z*1.5;
      x.fillStyle=themeColor(col,Math.min(1,a));x.fillRect(px*w,py*h,sz,sz);
    }
  }else if(FX.type=='grid'){
    const horizon=h*.56,glow=x.createLinearGradient(0,horizon-90,0,horizon+30);
    glow.addColorStop(0,themeColor(accent,0));glow.addColorStop(.5,themeColor(accent,.16*intensity));glow.addColorStop(1,themeColor(accent,0));
    x.fillStyle=glow;x.fillRect(0,horizon-90,w,120);
    x.strokeStyle=themeColor(accent,.20*intensity);x.lineWidth=1;
    for(let i=-12;i<=12;i++){x.beginPath();x.moveTo(w/2,horizon);x.lineTo(w/2+i*(w/9),h);x.stroke()}
    for(let k=0;k<14;k++){
      const z=((k+t*.25*speed)%14)/14,y=horizon+(h-horizon)*z*z;
      x.strokeStyle=themeColor(accent,(.05+.18*z)*intensity);x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();
    }
  }else if(FX.type=='waves'){
    for(let i=0;i<3;i++){
      x.beginPath();
      for(let px=0;px<=w;px+=6){
        const py=h*(.30+i*.16)+Math.sin(px*.006+t*(1.1+i*.25)*speed+i)*h*(.035+.015*i)*(.8+.4*intensity);
        px?x.lineTo(px,py):x.moveTo(px,py);
      }
      x.strokeStyle=themeColor(accent,(.20-i*.04)*intensity);x.lineWidth=1.4;x.stroke();
    }
  }else if(FX.type=='particles'){
    const pos=[];
    for(const p of FX.parts){
      const px=((p.x+t*p.vx*speed)%1+1)%1,py=((p.y+t*p.vy*speed)%1+1)%1;
      pos.push([px*w,py*h,p.r]);
      x.fillStyle=themeColor(accent,.55*intensity);x.beginPath();x.arc(px*w,py*h,p.r,0,7);x.fill();
    }
    for(let i=0;i<pos.length;i++)for(let j=i+1;j<pos.length;j++){
      const dx=pos[i][0]-pos[j][0],dy=pos[i][1]-pos[j][1],d=Math.hypot(dx,dy);
      if(d<130){x.strokeStyle=themeColor(accent,(1-d/130)*.18*intensity);x.lineWidth=1;x.beginPath();x.moveTo(pos[i][0],pos[i][1]);x.lineTo(pos[j][0],pos[j][1]);x.stroke()}
    }
  }
}
window.addEventListener('resize',()=>{if(FX.type!='none'){const c=document.getElementById('fx');if(c){fxSize(c);if(reducedMotion())fxDraw()}}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&FX.type!='none'&&!FX.raf)fxApply()});

/* ---------- custom wallpaper (static image or live video) ----------
   Uploaded files are stored in IndexedDB, not in S/localStorage. Only the file id, name, and
   display options are saved/synced, so account settings stay small and the media never reaches
   the server. A URL can be used instead; it is loaded directly by the browser. */
const WP={db:null,url:'',video:null,gen:0,sig:''};
const wpSig=wp=>wp?JSON.stringify({t:wp.type||'image',id:wp.id||'',url:wp.url||''}):'';
function wpLayer(){
  let l=document.getElementById('wp');
  if(!l){
    l=document.createElement('div');l.id='wp';l.setAttribute('aria-hidden','true');
    l.innerHTML='<div class="wp-media"></div><div class="wp-dim"></div>';
    document.body.prepend(l);
  }
  return l;
}
function wpStatus(msg,err){
  const e=document.getElementById('wpMsg');
  if(e){e.textContent=msg;e.className='mt-1 text-xs '+(err?'text-er':'text-mu')}
}
function wpOpenDb(){
  return new Promise((res,rej)=>{
    if(!window.indexedDB)return rej(new Error('This browser does not support local file storage. Use a wallpaper URL instead.'));
    const r=indexedDB.open('luna.wallpapers.v1',1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('files'))r.result.createObjectStore('files')};
    r.onsuccess=()=>res(r.result);
    r.onerror=()=>rej(r.error||new Error('Could not open wallpaper storage.'));
  });
}
async function wpDb(){if(!WP.db)WP.db=await wpOpenDb();return WP.db}
function wpReq(mode,fn){
  return wpDb().then(db=>new Promise((res,rej)=>{
    const tx=db.transaction('files',mode);let out;
    const q=fn(tx.objectStore('files'));if(q)q.onsuccess=()=>{out=q.result};
    tx.oncomplete=()=>res(out);tx.onerror=()=>rej(tx.error||new Error('Wallpaper storage failed.'));
  }));
}
const wpGet=id=>wpReq('readonly',s=>s.get(id));
const wpPut=(id,b)=>wpReq('readwrite',s=>s.put(b,id));
const wpDel=id=>wpReq('readwrite',s=>s.delete(id));
function wpClearLayer(){
  const v=document.querySelector('#wp video');
  if(v){try{v.pause()}catch(e){}v.removeAttribute('src');try{v.load()}catch(e){}}
  WP.video=null;
  if(WP.url){URL.revokeObjectURL(WP.url);WP.url=''}
  document.getElementById('wp')?.remove();
  document.body.classList.remove('wp-on');
}
function wpStop(){WP.gen++;WP.sig='';wpClearLayer()}
function wpStyle(){
  const wp=themeCfg().wp,media=document.querySelector('#wp .wp-media'),dim=document.querySelector('#wp .wp-dim');
  if(!wp||!media||!dim)return;
  const fit=wp.fit=='contain'?'contain':'cover';
  const blur=Math.max(0,Math.min(30,+wp.blur||0));
  const amount=Math.max(0,Math.min(.85,+wp.dim||0));
  media.style.filter=blur?`blur(${blur}px)`:'';
  media.style.transform=blur?`scale(${(1+Math.min(blur,30)/200).toFixed(3)})`:'';
  const v=media.querySelector('video');
  if(v)v.style.objectFit=fit;
  else{media.style.backgroundSize=fit;media.style.backgroundPosition='center';media.style.backgroundRepeat='no-repeat'}
  dim.style.opacity=String(amount);
}
function wpVideoMotion(){
  if(!WP.video)return;
  if(reducedMotion()&&!themeCfg().wp?.motion){WP.video.pause();wpStatus('Live wallpaper paused because reduced motion is on.')}
  else if(!document.hidden)WP.video.play().catch(()=>{});
}
async function wpApply(){
  const wp=themeCfg().wp;
  if(!wp||(!wp.id&&!wp.url)){wpStop();return}
  const sig=wpSig(wp);
  if(sig==WP.sig){wpStyle();return}
  const gen=++WP.gen;
  let src=String(wp.url||''),newUrl='';
  if(wp.id&&!src){
    let blob;
    try{blob=await wpGet(wp.id)}
    catch(e){if(gen==WP.gen){wpStop();wpStatus('Could not read the wallpaper file: '+e.message,true)}return}
    if(gen!=WP.gen)return;
    if(!blob){wpStop();wpStatus('This wallpaper file is not stored on this device. Upload it again or use a URL.',true);return}
    newUrl=URL.createObjectURL(blob);
  }
  if(gen!=WP.gen){if(newUrl)URL.revokeObjectURL(newUrl);return}
  wpClearLayer();
  WP.url=newUrl;WP.video=null;
  if(newUrl)src=newUrl;
  const layer=wpLayer(),media=layer.querySelector('.wp-media');
  layer.classList.add('on');document.body.classList.add('wp-on');
  if((wp.type||'image')=='video'){
    const v=document.createElement('video');
    v.muted=true;v.loop=true;v.playsInline=true;v.autoplay=!reducedMotion()||!!wp.motion;v.preload='auto';v.disablePictureInPicture=true;
    v.setAttribute('aria-hidden','true');
    const freeze=()=>{try{v.pause();v.currentTime=Math.min(.1,v.duration||.1)}catch(e){}};
    v.addEventListener('loadedmetadata',()=>{if(reducedMotion()&&!wp.motion)freeze()},{once:true});
    v.addEventListener('loadeddata',()=>{if(reducedMotion()&&!wp.motion)freeze();else if(!document.hidden)v.play().catch(()=>{})},{once:true});
    v.addEventListener('error',()=>{if(gen==WP.gen)wpStatus('The wallpaper video could not be loaded. Check the URL or file format.',true)});
    v.src=src;WP.video=v;media.appendChild(v);
  }else{
    media.style.backgroundImage=`url("${src.replace(/"/g,'%22')}")`;
  }
  WP.sig=sig;
  wpStyle();
}
function wpPatch(patch){
  const wp=themeCfg().wp;if(!wp)return;
  S.theme={...themeCfg(),wp:{...wp,...patch}};save();
  wpStyle();
}
async function wpSetFile(file,kind){
  if(!file)return;
  const type=kind||(String(file.type).startsWith('video/')?'video':'image');
  const okType=type=='video'?/^video\//i.test(file.type)||/\.(mp4|webm|ogv|ogg|mov|m4v)$/i.test(file.name):/^image\//i.test(file.type)||/\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(file.name);
  if(!okType)return wpStatus(`Choose ${type=='video'?'a video':'an image'} file.`,true);
  if(file.size>300*1024*1024)return wpStatus('That file is larger than 300 MB. Use a smaller file or a URL.',true);
  const wp=themeCfg().wp||{},id='wp-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  wpStatus('Saving wallpaper in this browser…');
  try{await wpPut(id,file)}
  catch(e){return wpStatus('Could not save the wallpaper: '+e.message,true)}
  const old=wp.id;
  S.theme={...themeCfg(),wp:{type,id,name:file.name,url:'',fit:wp.fit||'cover',dim:wp.dim??.2,blur:wp.blur||0,motion:!!wp.motion}};
  save();
  try{await wpApply()}catch(e){return wpStatus('Could not show the wallpaper: '+e.message,true)}
  renderTheme();wpStatus(`${type=='video'?'Live video':'Image'} saved in this browser.`);
  if(old)wpDel(old).catch(()=>{});
}
function wpUseUrl(kind){
  const raw=String($('#thWpUrl')?.value||'').trim();
  if(!raw)return wpStatus('Paste an image or video URL first.',true);
  let u;try{u=new URL(raw)}catch(e){return wpStatus('That URL is not valid. Include http:// or https://.',true)}
  if(u.protocol!='http:'&&u.protocol!='https:')return wpStatus('Only http:// and https:// URLs are supported.',true);
  if(raw.length>2000)return wpStatus('That URL is too long.',true);
  const wp=themeCfg().wp||{},old=wp.id,name=(u.hostname+u.pathname).slice(0,90)||u.href;
  S.theme={...themeCfg(),wp:{type:kind||'image',id:'',name,url:u.href,fit:wp.fit||'cover',dim:wp.dim??.2,blur:wp.blur||0,motion:!!wp.motion}};
  save();wpApply().catch(e=>wpStatus('Could not show the wallpaper: '+e.message,true));
  renderTheme();wpStatus('Wallpaper URL applied. If it stays empty, the site may block direct media loading.');
  if(old)wpDel(old).catch(()=>{});
}
function wpRemove(){
  const old=themeCfg().wp;
  S.theme={...themeCfg(),wp:null};save();wpStop();renderTheme();
  if(old?.id)wpDel(old.id).catch(()=>{});
}
async function wpClearAll(){
  const old=themeCfg().wp;wpStop();
  if(old?.id)try{await wpDel(old.id)}catch(e){}
}
document.addEventListener('visibilitychange',()=>{
  if(!WP.video)return;
  if(document.hidden)WP.video.pause();
  else if(!reducedMotion()||themeCfg().wp?.motion)WP.video.play().catch(()=>{});
});
const wpMotionQuery=matchMedia('(prefers-reduced-motion:reduce)');
if(wpMotionQuery.addEventListener)wpMotionQuery.addEventListener('change',()=>wpVideoMotion());

/* ---------- settings panel (Settings > Appearance) ---------- */
function renderTheme(){
  const box=$('#pvs');if(!box)return;
  const dlg=box.closest('dialog'),scroll=dlg?dlg.scrollTop:0;
  const c=themeCfg(),wp=c.wp||{},hasWp=!!(wp.id||wp.url),isVideo=wp.type=='video';
  const modeOpts=[['system','Follow the system'],['light','Light'],['dark','Dark']];
  const effectBtns=THEME_EFFECTS.map(([v,n])=>`<button type="button" data-th-effect="${v}" class="btn px-2 py-1.5 text-sm ${c.effect==v?'border-ac font-semibold text-ac':''}">${n}</button>`).join('');
  const swatches=THEME_PRESETS.map(([v,n])=>`<button type="button" data-th-accent="${v}" title="${n}" aria-label="${n}" class="h-7 w-7 rounded-full border ${v?'border-bd':'border-dashed border-mu'} ${c.accent==v?'ring-2 ring-ac ring-offset-2 ring-offset-sf':''}" style="${v?`background:${v}`:'background:linear-gradient(135deg,var(--sf) 45%,var(--mu) 45%,var(--mu) 55%,var(--sf) 55%)'}"></button>`).join('');
  const fitOpts=[['cover','Cover the screen'],['contain','Fit inside']].map(([v,n])=>`<option value="${v}" ${wp.fit==v?'selected':''}>${n}</option>`).join('');
  const wpLabel=hasWp?`${isVideo?'Live video':'Image'} · ${esc(String(wp.name||wp.url||'wallpaper'))}`:'No custom wallpaper.';
  box.innerHTML=`<div class="grid gap-3">
    <div class="rounded-lg border border-bd p-3"><b class="text-sm">Color mode</b><p class="mb-2 mt-0.5 text-xs text-mu">The default follows your operating system.</p>
      <select id="thMode" class="field w-full text-sm">${modeOpts.map(([v,n])=>`<option value="${v}" ${c.mode==v?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="rounded-lg border border-bd p-3"><b class="text-sm">Custom wallpaper</b><p class="mb-2 mt-0.5 text-xs text-mu">A static image (or animated GIF/WebP) or a looping video behind the app. Uploaded files are stored in this browser only and are not synced; URL wallpapers are loaded from the web. Default is none.</p>
      <div class="flex flex-wrap items-center gap-2">
        <label class="filebtn text-sm">Upload image<input id="thWpImage" type="file" accept="image/*" class="sr-only"></label>
        <label class="filebtn text-sm">Upload live video<input id="thWpVideo" type="file" accept="video/*" class="sr-only"></label>
        ${hasWp?'<button type="button" id="thWpRemove" class="btn text-sm">Remove wallpaper</button>':''}
      </div>
      <div class="mt-2 flex flex-wrap gap-2">
        <input id="thWpUrl" class="field min-w-[180px] flex-1 text-sm text-tx" placeholder="https://example.com/wallpaper.jpg or .mp4" autocomplete="off">
        <button type="button" class="btn text-sm" data-wp-url="image">Use image URL</button>
        <button type="button" class="btn text-sm" data-wp-url="video">Use video URL</button>
      </div>
      <p id="wpMsg" class="mt-1 break-all text-xs text-mu">${wpLabel}</p>
      ${hasWp?`<div class="mt-2 grid gap-3 sm:grid-cols-2">
        <label class="grid gap-1 text-sm"><span class="text-xs text-mu">Fit</span><select id="thWpFit" class="field w-full text-sm">${fitOpts}</select></label>
        <label class="grid gap-1 text-sm"><span class="flex justify-between text-xs text-mu"><span>Dim</span><b id="thWpDimV" class="text-tx">${Math.round((wp.dim??.2)*100)}%</b></span><input id="thWpDim" type="range" min="0" max="0.85" step="0.05" value="${wp.dim??.2}" class="accent-ac"></label>
        <label class="grid gap-1 text-sm"><span class="flex justify-between text-xs text-mu"><span>Blur</span><b id="thWpBlurV" class="text-tx">${Math.round(+wp.blur||0)} px</b></span><input id="thWpBlur" type="range" min="0" max="30" step="1" value="${+wp.blur||0}" class="accent-ac"></label>
        ${isVideo?`<label class="flex items-center gap-2 self-end text-sm"><input id="thWpMotion" type="checkbox" class="accent-ac" ${wp.motion?'checked':''}> Keep playing with reduced motion</label>`:''}
      </div>`:''}
    </div>
    <div class="rounded-lg border border-bd p-3"><b class="text-sm">Animated background</b><p class="mb-2 mt-0.5 text-xs text-mu">Decorative only. Default is None, so the original appearance is unchanged.</p>
      <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">${effectBtns}</div></div>
    <div class="rounded-lg border border-bd p-3"><b class="text-sm">Accent color</b><p class="mb-2 mt-0.5 text-xs text-mu">Default uses the original palette.</p>
      <div class="flex flex-wrap items-center gap-2">${swatches}<label class="ml-1 flex items-center gap-1.5 text-xs text-mu">Custom<input id="thAccent" type="color" value="${c.accent||'#3f4fd8'}" class="h-7 w-9 cursor-pointer rounded border border-bd bg-sf p-0.5"></label></div></div>
    <div class="grid gap-3 rounded-lg border border-bd p-3 sm:grid-cols-2">
      <label class="grid gap-1 text-sm"><span class="flex justify-between text-xs text-mu"><span>Animation speed</span><b id="thSpeedV" class="text-tx">${(+c.speed).toFixed(1)}×</b></span><input id="thSpeed" type="range" min="0.2" max="3" step="0.1" value="${c.speed}" class="accent-ac"></label>
      <label class="grid gap-1 text-sm"><span class="flex justify-between text-xs text-mu"><span>Intensity</span><b id="thIntV" class="text-tx">${(+c.intensity).toFixed(1)}×</b></span><input id="thIntensity" type="range" min="0.2" max="2" step="0.1" value="${c.intensity}" class="accent-ac"></label>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2"><p class="text-xs text-mu">Effects and live wallpapers pause when this tab is hidden; reduced motion makes them static.</p><button type="button" id="thReset" class="btn text-sm">Reset appearance</button></div>
  </div>`;
  if(dlg)dlg.scrollTop=scroll;
  if(wp.id)wpGet(wp.id).then(b=>{if(!b)wpStatus('This wallpaper file is not stored on this device. Upload it again or use a URL.',true)}).catch(()=>{});
}
function themeSet(k,v,rerender){
  S.theme={...themeCfg(),[k]:v};save();applyTheme();
  if(rerender)renderTheme();
}
document.addEventListener('change',e=>{
  if(e.target.id=='thMode')themeSet('mode',e.target.value,false);
  else if(e.target.id=='thAccent')themeSet('accent',e.target.value,false);
  else if(e.target.id=='thSpeed'){themeSet('speed',+e.target.value,false);$('#thSpeedV').textContent=(+e.target.value).toFixed(1)+'×'}
  else if(e.target.id=='thIntensity'){themeSet('intensity',+e.target.value,false);$('#thIntV').textContent=(+e.target.value).toFixed(1)+'×'}
  else if(e.target.id=='thWpImage'||e.target.id=='thWpVideo'){
    const f=e.target.files?.[0],kind=e.target.id=='thWpVideo'?'video':'image';e.target.value='';
    if(f)wpSetFile(f,kind);
  }
  else if(e.target.id=='thWpFit')wpPatch({fit:e.target.value});
  else if(e.target.id=='thWpDim')wpPatch({dim:+e.target.value});
  else if(e.target.id=='thWpBlur')wpPatch({blur:+e.target.value});
  else if(e.target.id=='thWpMotion'){wpPatch({motion:e.target.checked});wpVideoMotion()}
});
document.addEventListener('input',e=>{
  if(e.target.id=='thSpeed'){const v=+e.target.value;S.theme={...themeCfg(),speed:v};applyTheme();$('#thSpeedV').textContent=v.toFixed(1)+'×'}
  else if(e.target.id=='thIntensity'){const v=+e.target.value;S.theme={...themeCfg(),intensity:v};applyTheme();$('#thIntV').textContent=v.toFixed(1)+'×'}
  else if(e.target.id=='thWpDim'||e.target.id=='thWpBlur'){
    const wp=themeCfg().wp;if(!wp)return;
    const k=e.target.id=='thWpDim'?'dim':'blur',v=+e.target.value;
    S.theme={...themeCfg(),wp:{...wp,[k]:v}};wpStyle();
    const out=document.getElementById(k=='dim'?'thWpDimV':'thWpBlurV');
    if(out)out.textContent=k=='dim'?Math.round(v*100)+'%':v+' px';
  }
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-th-effect],[data-th-accent],[data-wp-url],#thReset,#thWpRemove');if(!b)return;
  if(b.id=='thReset'){
    const old=themeCfg().wp;
    S.theme={mode:'system',effect:'none',speed:1,intensity:1,accent:'',wp:null};
    save();applyTheme();renderTheme();
    if(old?.id)wpDel(old.id).catch(()=>{});
  }
  else if(b.id=='thWpRemove')wpRemove();
  else if(b.dataset.wpUrl)wpUseUrl(b.dataset.wpUrl);
  else if(b.dataset.thEffect!=null)themeSet('effect',b.dataset.thEffect,true);
  else if(b.dataset.thAccent!=null)themeSet('accent',b.dataset.thAccent,true);
});

applyTheme();
