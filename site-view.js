'use strict';
(()=>{
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const hashId=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const esc=v=>String(v??'Unknown').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let T,dlg,records,run=null,opener=null;

function shell(){
  if(dlg)return;
  dlg=document.createElement('dialog');dlg.id='nk-site';dlg.setAttribute('aria-label','Simulated site view');
  dlg.innerHTML='<div class="nk-site-bar"><strong id="nk-site-title">SITE VIEW</strong><span>SIMULATED RECONSTRUCTION · GENERATED GEOMETRY · NOT A REAL PLACE</span><div><button type="button" data-v="over">Overview</button> <button type="button" data-v="street">Street</button> <button type="button" data-v="top">Top</button> <button type="button" data-v="close" aria-label="Close site view">×</button></div></div><canvas id="nk-site-canvas" tabindex="0" aria-label="3D site model. Drag or use arrow keys to look around, scroll or plus and minus to zoom."></canvas><div id="nk-site-info" aria-live="polite"></div><div class="nk-site-exit" role="status" hidden><span>Keep zooming out to return to the map</span><i><em></em></i></div>';
  document.body.append(dlg);
  dlg.addEventListener('click',e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v==='close')dlg.close();else if(v&&run)run.view(v);});
  dlg.addEventListener('close',()=>{stop();dlg.getAnimations().forEach(a=>a.cancel());$('nk-map')?.getAnimations().forEach(a=>a.cancel());document.documentElement.style.overflow='';(opener&&opener.isConnected?opener:document.getElementById('nk-map'))?.focus?.({preventScroll:true});});
}

function build(r){
  const R=rng(hashId(r.id)),f=r.fortitude,lg=r.direct_destruction_jpy_2038?Math.log10(r.direct_destruction_jpy_2038):null;
  const sev=clamp(f!=null&&lg!=null?(f/10+(lg-4)/8)/2:f!=null?f/10:lg!=null?(lg-4)/8:.3,.08,.95);
  const sea=r.domain==='offshore'?'all':r.domain==='coastal'?'east':null,N=sea==='all'?3:7,P=9,half=N*P/2;
  const scene=new T.Scene();scene.background=new T.Color(0x050b12);scene.fog=new T.Fog(0x050b12,70,200);
  scene.add(new T.AmbientLight(0x8aa4bd,1.2));const sun=new T.DirectionalLight(0xffffff,1.3);sun.position.set(30,50,20);scene.add(sun);
  const mk=c=>new T.MeshLambertMaterial({color:c}),ln=c=>new T.LineBasicMaterial({color:c});
  const M={ok:[mk(0x10283b),ln(0xffc400)],hit:[mk(0x2b1713),ln(0xff6a3d)],ruin:[mk(0x1c0f0c),ln(0xff3d2e)]};
  const box=new T.BoxGeometry(1,1,1),edges=new T.EdgesGeometry(box);
  const add=(k,x,y,z,w,h,d,ry=0,rz=0)=>{const m=new T.Mesh(box,M[k][0]);m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(0,ry,rz);m.add(new T.LineSegments(edges,M[k][1]));scene.add(m);};
  const flat=(w,d,c,x,y,z)=>{const g=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:c}));g.rotation.x=-Math.PI/2;g.position.set(x,y,z);scene.add(g);};
  flat(280,280,sea==='all'?0x0a3552:0x08131d,0,0,0);
  const grid=new T.GridHelper(280,56,0x16324a,0x0f2233);grid.position.y=.02;scene.add(grid);
  if(sea==='east'){const x0=half-2*P;flat(140-x0,280,0x0a3552,(x0+140)/2,.03,0);}
  if(sea==='all')add('ok',0,-.3,0,N*P+2,.6,N*P+2);
  // kaiju track: a straight swath whose width and length scale with recorded severity
  const th=R()*Math.PI,c=[(R()-.5)*half*.6,(R()-.5)*half*.6],dx=Math.cos(th),dz=Math.sin(th),L=half*(.35+sev),W=2.5+sev*8;
  const a=[c[0]-dx*L,c[1]-dz*L],b=[c[0]+dx*L,c[1]+dz*L],sx=b[0]-a[0],sz=b[1]-a[1],len2=sx*sx+sz*sz;
  const near=(x,z)=>{const t=clamp(((x-a[0])*sx+(z-a[1])*sz)/len2,0,1);return [a[0]+sx*t,a[1]+sz*t];};
  const dist=(x,z)=>{const p=near(x,z);return Math.hypot(x-p[0],z-p[1]);};
  const lw=2.2,counts={ok:0,hit:0,ruin:0};
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    if(sea==='east'&&i>=N-2)continue;
    const cx=-half+P*(i+.5),cz=-half+P*(j+.5);
    for(const [ox,oz] of [[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]]){
      const x=cx+ox,z=cz+oz,w=lw+R()*.6,d=lw+R()*.6,dd=Math.hypot(cx,cz)/half;
      const h=sea==='all'?1+R()*2.5:1.5+R()*R()*16*(1-dd*.7)+(R()<.12?8:0),k=dist(x,z);
      if(k<W/2){const h2=h*(.08+R()*.1);add('ruin',x,h2/2,z,w*(.9+R()*.3),h2,d,R()*3,(R()-.5)*.2);
        for(let q=0;q<2;q++)add('ruin',x+(R()-.5)*4,.25,z+(R()-.5)*4,.4+R()*.8,.4+R()*.5,.4+R()*.8,R()*3);counts.ruin++;}
      else if(k<W/2+3+5*sev&&R()<.45+.5*sev){const h2=h*(.5+R()*.2);add('hit',x,h2/2,z,w,h2,d,0,(R()-.5)*.08);counts.hit++;}
      else{add('ok',x,h/2,z,w,h,d);counts.ok++;}
    }
  }
  if(sea==='all')for(let q=0;q<3;q++){const s=R()<.5?-1:1;add('ok',s*(half+14+R()*20),.6,(R()-.5)*60,8,1.2,2.5,R()*3);}
  const e=near(0,0),m=new T.Mesh(new T.CylinderGeometry(.35,.35,40,12),new T.MeshBasicMaterial({color:0xffc400,transparent:true,opacity:.35}));
  m.position.set(e[0],20,e[1]);scene.add(m);
  const ring=new T.Mesh(new T.RingGeometry(3,3.4,48),new T.MeshBasicMaterial({color:0xffc400,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(e[0],.06,e[1]);scene.add(ring);
  return {scene,sev,epi:e,half,counts};
}

async function open(id,from,opt={}){
  shell();opener=from;const mapEl=$('nk-map'),fx=opt.dive&&mapEl&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(fx){mapEl.style.transformOrigin=(opt.origin||[0,0]).join('px ')+'px';mapEl.animate([{transform:'scale(1)',opacity:1,filter:'none'},{transform:'scale(2.6)',opacity:0,filter:'blur(4px) brightness(1.5)'}],{duration:900,easing:'ease-in',fill:'forwards'});await new Promise(r=>setTimeout(r,520));}
  dlg.showModal();document.documentElement.style.overflow='hidden';
  if(fx)dlg.animate([{opacity:0},{opacity:1}],{duration:650,fill:'backwards'});
  const info=$('nk-site-info');info.textContent='Loading site model…';$('nk-site-canvas').focus({preventScroll:true});
  try{T=T||await import('./vendor/three.module.min.js');records=records||(await(await fetch('data/incidents.json?v=20261208-nkir4')).json()).records;}
  catch{info.textContent='Site view could not load its 3D library.';return;}
  const r=records.find(x=>x.id===id);if(!r){info.textContent='Record not found.';return;}
  stop();
  let renderer;try{renderer=new T.WebGLRenderer({canvas:$('nk-site-canvas'),antialias:true});}catch{info.textContent='Site view needs WebGL, which this browser or device has not enabled.';return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const S=build(r),cam=new T.PerspectiveCamera(55,1,.1,400),half=S.half;
  const o={th:.7,ph:1,dist:half*2.4},w={x:0,z:0,yaw:0,pitch:.05};let mode='orbit',spin=!matchMedia('(prefers-reduced-motion:reduce)').matches;
  const view=v=>{spin=false;
    if(v==='over'){mode='orbit';Object.assign(o,{th:.7,ph:1,dist:half*2.4});}
    else if(v==='top'){mode='orbit';Object.assign(o,{th:0,ph:.06,dist:half*2.7});}
    else{mode='walk';const sx=Math.round((S.epi[0]+half)/9)*9-half;w.x=sx;w.z=clamp(S.epi[1]+22,-half-8,half+8);w.yaw=Math.atan2(S.epi[0]-w.x,S.epi[1]-w.z);w.pitch=.05;}};
  let dv=null,out=0,outT=0;const exitMeter=dlg.querySelector('.nk-site-exit');
  const pose=(p,up,t)=>{const c=new T.PerspectiveCamera();c.up.set(...up);c.position.set(...p);c.lookAt(...t);c.updateMatrixWorld();return{p:c.position.clone(),q:c.quaternion.clone()};};
  const topPose=()=>pose([S.epi[0],half*3,S.epi[1]],[0,0,-1],[S.epi[0],0,S.epi[1]]);
  const fly=(a,b,dur,done)=>{dv={a,b,t0:performance.now(),dur,done};};
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const leave=()=>{if(dv&&dv.exit)return;if(matchMedia('(prefers-reduced-motion:reduce)').matches){dlg.close();return;}
    $('nk-map').style.transformOrigin=(opt.origin||[0,0]).join('px ')+'px';
    $('nk-map').animate([{transform:'scale(2.6)',opacity:0,filter:'blur(4px) brightness(1.5)'},{transform:'scale(1)',opacity:1,filter:'none'}],{duration:600,easing:'ease-out'});
    dlg.animate([{opacity:1},{opacity:0}],{duration:650,fill:'forwards'});
    fly({p:cam.position.clone(),q:cam.quaternion.clone()},topPose(),900,()=>dlg.close());dv.exit=true;};
  const push=(f,edge)=>{if(!edge||f<=1)return;out+=Math.log(f);exitMeter.hidden=false;exitMeter.querySelector('em').style.width=Math.min(100,out/1.1*100)+'%';clearTimeout(outT);outT=setTimeout(()=>{out=0;exitMeter.hidden=true;},900);if(out>=1.1){out=0;exitMeter.hidden=true;leave();}};
  const move=s=>{w.x=clamp(w.x+Math.sin(w.yaw)*s,-half-10,half+10);w.z=clamp(w.z+Math.cos(w.yaw)*s,-half-10,half+10);};
  const look=(dx,dy)=>{if(dv)return;spin=false;if(mode==='orbit'){o.th-=dx*.006;o.ph=clamp(o.ph-dy*.006,.05,1.5);}else{w.yaw-=dx*.005;w.pitch=clamp(w.pitch-dy*.004,-1,1);}};
  const zoom=f=>{if(dv)return;spin=false;if(mode==='orbit'){o.dist=clamp(o.dist*f,12,half*4);push(f,o.dist>=half*4-.01);}else{move((1-f)*30);push(f,Math.hypot(w.x-S.epi[0],w.z-S.epi[1])>=30);}};
  const pts=new Map();let gap=0;const cv=$('nk-site-canvas');
  const on=(t,fn,opt)=>{cv.addEventListener(t,fn,opt);run.off.push(()=>cv.removeEventListener(t,fn,opt));};
  run={off:[],view,raf:0,renderer,scene:S.scene};
  for(const t of ['pointerdown','wheel','keydown'])on(t,()=>{if(dv)dv.skip=true;},{passive:true});
  on('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);gap=0;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';});
  on('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){const [m,n]=[...pts.values()],g=Math.hypot(m[0]-n[0],m[1]-n[1]);if(gap)zoom(gap/g);gap=g;}else look(dx,dy);});
  for(const t of ['pointerup','pointercancel'])on(t,e=>{pts.delete(e.pointerId);gap=0;cv.style.cursor='grab';});
  on('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0012));},{passive:false});
  on('keydown',e=>{const k=e.key;let used=true;
    if(k==='ArrowLeft')look(-14,0);else if(k==='ArrowRight')look(14,0);
    else if(k==='ArrowUp'){if(mode==='walk')move(1.5);else look(0,-14);}else if(k==='ArrowDown'){if(mode==='walk')move(-1.5);else look(0,14);}
    else if(k==='+'||k==='=')zoom(.85);else if(k==='-')zoom(1.18);else used=false;if(used)e.preventDefault();});
  const ro=new ResizeObserver(()=>{const W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();});ro.observe(cv);run.off.push(()=>ro.disconnect());
  $('nk-site-title').textContent=r.id+' · SITE VIEW';
  const c=S.counts,n=v=>v==null?'Unknown':Number(v).toLocaleString('en-GB');
  info.innerHTML='<b>'+esc(r.location)+'</b><br>Fortitude '+esc(r.fortitude==null?'?':r.fortitude)+' · Displaced '+n(r.displaced)+' · Civilian deaths '+n(r.civilian_fatalities)+'<br><span style="color:#ffc400">▮</span> intact '+c.ok+' <span style="color:#ff6a3d">▮</span> damaged '+c.hit+' <span style="color:#ff3d2e">▮</span> destroyed '+c.ruin+'<br><small>Buildings are generated from this record\'s id. Damage scales with its recorded fortitude and destruction; it is not a survey.</small>';
  const frame=()=>{if(!run)return;if(spin)o.th+=.0025;
    if(dv){const t=Math.min(1,(performance.now()-dv.t0)/dv.dur),e=ease(dv.skip?1:t);cam.position.lerpVectors(dv.a.p,dv.b.p,e);cam.quaternion.slerpQuaternions(dv.a.q,dv.b.q,e);if(t>=1||dv.skip){const d=dv,fn=d.done;dv=d.exit?d:null;d.done=null;fn?.();}}
    else if(mode==='orbit'){cam.position.set(o.dist*Math.sin(o.ph)*Math.sin(o.th),2+o.dist*Math.cos(o.ph),o.dist*Math.sin(o.ph)*Math.cos(o.th));cam.lookAt(0,2,0);}
    else{cam.position.set(w.x,1.7,w.z);cam.lookAt(w.x+Math.sin(w.yaw)*Math.cos(w.pitch),1.7+Math.sin(w.pitch),w.z+Math.cos(w.yaw)*Math.cos(w.pitch));}
    renderer.render(S.scene,cam);run.raf=requestAnimationFrame(frame);};
  if(opt.dive&&!matchMedia('(prefers-reduced-motion:reduce)').matches){view('street');const st=pose([w.x,1.7,w.z],[0,1,0],[w.x+Math.sin(w.yaw)*Math.cos(w.pitch),1.7+Math.sin(w.pitch),w.z+Math.cos(w.yaw)*Math.cos(w.pitch)]),tp=topPose();cam.position.copy(tp.p);cam.quaternion.copy(tp.q);fly(tp,st,2800);}
  frame();
}
function stop(){if(!run)return;cancelAnimationFrame(run.raf);run.off.forEach(f=>f());run.scene.traverse(o=>o.geometry?.dispose());run.renderer.dispose();run.renderer.forceContextLoss();run=null;}
let busy=false;
window.nkSitePreload=()=>{if(!T)import('./vendor/three.module.min.js').then(m=>T=m).catch(()=>{});};
window.nkSiteDive=(id,from,origin)=>{if(busy||dlg?.open)return;busy=true;open(id,from,{dive:true,origin}).finally(()=>busy=false);};
document.addEventListener('click',e=>{const b=e.target.closest('[data-site]');if(!b)return;e.preventDefault();e.stopPropagation();open(b.dataset.site,b);},true);
})();
