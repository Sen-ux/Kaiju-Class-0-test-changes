// Kaiju Class-0 | deterministic illustrative incident reconstruction.
// Geometry and deployment estimates are NOT archived positions, surveys or headcounts.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const DIV={'01':'Shinonome','02':'Kurogane','03':'Kisaragi','04':'Hayate','05':'Minato','06':'Hakurei'};
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function scenarioModel(r){
 const R=rng(hash(r.id+'|site-v3')),env=r.environment||[],name=(r.location||'').toLowerCase();
 const has=(s)=>env.includes(s);
 const kind=r.domain==='offshore'?'offshore':r.domain==='coastal'?'coastal':has('industrial')||/quarry|freight|industrial|factory/.test(name)?'industrial':has('urban')?'urban':has('suburban')?'residential':has('agricultural')?'agricultural':has('woodland')||has('mountainous')?'woodland':'regional';
 const historical=r.record_type!=='incident';
 const f=finite(r.fortitude)?clamp(r.fortitude/10,0,1):.22;
 const d=finite(r.direct_destruction_jpy_2038)?clamp((Math.log10(Math.max(1,r.direct_destruction_jpy_2038))-5)/8,0,1):f*.55;
 const severity=historical||r.direct_destruction_jpy_2038===0||r.before_landfall===true&&kind==='coastal'?0:clamp(.38*f+.62*d,0,.98);
 const half=kind==='offshore'?108:126,coast=kind==='coastal'?48:Infinity;
 const sea=kind==='offshore',angle=R()*Math.PI*2;
 const fall={x:sea?(R()-.5)*35:kind==='coastal'?(r.before_landfall===true?77:24+R()*15):(R()-.5)*64,z:(R()-.5)*70};
 const len=12+severity*92,width=2+severity*17;
 const route=Array.from({length:6},(_,i)=>{const t=1-i/5,bend=Math.sin(t*Math.PI)*(8+severity*10);return{x:clamp(fall.x+Math.cos(angle)*len*t-Math.sin(angle)*bend,-half+8,half-8),z:clamp(fall.z+Math.sin(angle)*len*t+Math.cos(angle)*bend,-half+8,half-8)};});
 const divisions=[...new Set((r.responding_divisions||[]).map(String))].filter(id=>DIV[id]);
 let units=divisions.map(id=>({name:'DIV '+id+' · '+DIV[id],source:'Recorded responding division'}));
 if(!units.length&&!historical){const org=(r.responding_organisations||[]).find(s=>/KDC|military|defen[cs]e|suppression/i.test(s));if(org)units=[{name:org,source:'Recorded response organisation; division unspecified'}];}
 const positions=units.map((u,i)=>{const a=angle+Math.PI*.45+(i/(Math.max(1,units.length)))*Math.PI*1.65;const radius=25+severity*40+R()*14;const x=clamp(fall.x+Math.cos(a)*radius,-half+12,half-12),z=clamp(fall.z+Math.sin(a)*radius,-half+12,half-12);
  const count=Math.round((8+f*34+severity*18+R()*10)/4)*4;
  return {...u,x:kind==='coastal'&&r.before_landfall!==true?Math.min(x,coast-12):x,z,count,id:'unit-'+i,kind:'personnel'};});
 const point={id:'epicentre',kind:'fall',x:fall.x,z:fall.z,name:r.outcome==='neutralised'?'Kaiju neutralisation area':'Evidence recovery location',source:'Illustrative position; exact coordinates not recorded',count:finite(r.neutralised_count)?r.neutralised_count:null};
 return {kind,half,coast,severity,route,width,fall,positions,point,historical,sea,damage:severity>0,seed:hash(r.id+'|architecture-v3')};
}
export function buildSite(T,r){
 const S=scenarioModel(r),R=rng(S.seed),{kind,half,coast,severity,route,width,fall}=S;
 const scene=new T.Scene(),sky=kind==='offshore'?0x819eac:0x9ba9af;
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0034);
 const ambient=new T.HemisphereLight(0xe6f0ff,0x777268,2.0),sun=new T.DirectionalLight(0xffedcf,2.15);
 sun.position.set(-95,160,75);scene.add(ambient,sun);
 const objects=new T.Group(),damageLayer=new T.Group(),markerLayer=new T.Group();scene.add(objects,damageLayer,markerLayer);
 const palette={asphalt:0x3e484e,street:0x43494c,concrete:0x879294,walk:0x969b97,curb:0xb4b8af,paint:0xd5dbd7,yellow:0xe1b64a,soil:0x766d57,grass:0x637b5b,grass2:0x829171,field:0x929565,water:0x3d778d,foam:0xa6c8ca,window:0x345362,glass:0x5e8596,frame:0xa4b0b2,steel:0x66777e,roof:0x485158,stone:0xaaa99f,ivory:0xd7d4c7,tan:0xb6a18b,brick:0x926f5d,dark:0x5a6c73,white:0xc4cbd0,rubble:0x79756d,broken:0x4e504e,burnt:0x4b4945,trunk:0x716453,leaf:0x4c6b51,leaf2:0x668260,red:0xba6747,blue:0x3f7287,orange:0xc38d47,shadow:0x666e6c,navy:0x3b5567};
 const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,10),cone:new T.ConeGeometry(.707,1,4),tree:new T.IcosahedronGeometry(.5,1),rubble:new T.DodecahedronGeometry(.5,0)};
 const mats={},batches=new Map(),dummy=new T.Object3D(),counts={ok:0,hit:0,ruin:0},footprints=[];
 const mat=k=>mats[k]||(mats[k]=new T.MeshStandardMaterial({color:palette[k],roughness:k==='glass'?.35:.88,metalness:k==='steel'?.25:0}));
 function part(g,k,x,y,z,w,h,d,ry=0,rz=0,rx=0){
  if(!(w>0&&h>0&&d>0))return;const key=g+'|'+k;
  if(!batches.has(key))batches.set(key,{g,k,items:[]});batches.get(key).items.push([x,y,z,w,h,d,ry,rz,rx]);
 }
 const box=(k,x,y,z,w,h,d,ry=0,rz=0,rx=0)=>part('box',k,x,y,z,w,h,d,ry,rz,rx);
 const cyl=(k,x,y,z,w,h,d=w,ry=0,rz=0)=>part('cyl',k,x,y,z,w,h,d,ry,rz);
 const flat=(k,x,z,w,d,y=.02,angle=0)=>box(k,x,y-.025,z,w,.05,d,angle);
 const pick=a=>a[Math.floor(R()*a.length)];
 function distToTrack(x,z){let best=Infinity;for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);best=Math.min(best,Math.hypot(x-a.x-dx*t,z-a.z-dz*t));}return best;}
 function impact(x,z){if(!S.damage||x>coast)return 0;const core=Math.hypot(x-fall.x,z-fall.z),track=distToTrack(x,z),noise=.78+R()*.48;return Math.max(0,1-Math.min(track/(width*2.8+4),core/(width*3.5+4)))*noise;}
 function tree(x,z,s=1){cyl('trunk',x,s*1.35,z,.32*s,2.7*s);part('tree',pick(['leaf','leaf2']),x,s*3.55,z,3.8*s,4.4*s,3.8*s,R()*6);part('tree','leaf2',x+.7*s,s*3,z-.6*s,2.8*s,2.6*s,2.8*s);}
 function lamp(x,z){cyl('steel',x,2.2,z,.17,4.4);box('steel',x+.55,4.3,z,1.3,.12,.2);box('ivory',x+1.05,4.19,z,.45,.12,.32);}
 function car(x,z,ry=0){box(pick(['white','blue','tan','dark','red']),x,.66,z,1.75,1.0,3.8,ry);box('window',x,1.38,z,1.55,.52,1.9,ry);box('dark',x,.24,z,1.83,.38,3.1,ry);}
 function debris(x,z,w,d,n){for(let j=0;j<n;j++){const a=R()*6.283,rr=R()*.8+.2;part('rubble',pick(['rubble','stone','broken','burnt']),x+Math.cos(a)*w*rr,.2+R()*.26,z+Math.sin(a)*d*rr,.4+R()*1.7,.35+R()*.9,.4+R()*1.5,R()*6,.25*R());}}
 function facades(x,z,w,d,h,type){
  const floors=Math.max(1,Math.floor(h/3.1)),cols=Math.max(1,Math.floor(w/2.9)),sideCols=Math.max(1,Math.floor(d/3.1));
  if(type==='house'){for(const s of [-1,1]){box('window',x+s*w*.23,h*.57,z+d/2+.035,w*.21,h*.29,.09);box('frame',x+s*w*.23,h*.37,z+d/2+.08,w*.25,.11,.17);}box('dark',x,h*.25,z+d/2+.045,.95,h*.5,.10);return;}
  if(type==='warehouse'){for(let j=0;j<Math.min(4,cols);j++){box('dark',x-w*.36+j*w*.23,1.8,z+d/2+.08,w*.16,3.5,.12);box('steel',x-w*.36+j*w*.23,3.7,z+d/2+.33,w*.19,.18,.8);}box('glass',x,h*.78,z-d/2-.06,w*.8,.75,.13);return;}
  for(let j=0;j<floors;j++){let y=(j+.5)*h/floors;
   for(const s of [-1,1]){
    // Strip glazing and individual mullions are batched; silhouettes stay distinct.
    box(type==='tower'?'glass':'window',x,y,z+s*(d/2+.05),w*.84,Math.min(1.65,h/floors*.57),.09);
    box('frame',x,y,z+s*(d/2+.12),w*.89,.09,.13);
    for(let i=1;i<cols;i++)box('frame',x-w*.42+i*w*.84/cols,y,z+s*(d/2+.12),.09,Math.min(1.7,h/floors*.6),.15);
    box('window',x+s*(w/2+.06),y,z,.10,Math.min(1.6,h/floors*.55),d*.78);
    if(type==='apartment'&&j%2===0)box('concrete',x,y-.75,z+s*(d/2+.35),w*.74,.16,.8);
   }
  }
 }
 function building(x,z,w,d,h,type){
  const damage=impact(x,z),base=pick(['stone','ivory','tan','brick','white','concrete']);
  flat('shadow',x+.5,z+.6,w+1.1,d+1.2,.055);footprints.push({x,z,w,d});
  if(damage>.66){counts.ruin++;const rem=.8+h*(.05+R()*.10);box('broken',x,rem/2,z,w*.87,rem,d*.88,0,(R()-.5)*.04);
   for(let j=0;j<3;j++){const xx=x+(R()-.5)*w*.8,zz=z+(R()-.5)*d*.8,hh=1+R()*Math.min(6,h*.35);box(base,xx,hh/2,zz,w*(.1+R()*.14),hh,.45,R()*3,(R()-.5)*.20);}
   debris(x,z,w*.65,d*.65,8+Math.floor(severity*10));return;}
  if(damage>.30){counts.hit++;let hh=h*(.42+R()*.33);box(base,x,hh/2,z,w,hh,d);box('broken',x,hh+.07,z,w*.88,.14,d*.93);
   const rem=h-hh;box(base,x-w*.26,hh+rem*.34,z-d*.18,w*.43,rem*.68,d*.53,0,(R()-.5)*.045);
   facades(x,z,w,d,hh,type);debris(x,z,w*.58,d*.58,4+Math.floor(severity*6));return;}
  counts.ok++;box(base,x,h/2,z,w,h,d);
  facades(x,z,w,d,h,type);
  if(type==='house'){part('cone','roof',x,h+.85,z,w*1.07,1.9,d*1.07,Math.PI/4);box('stone',x+w*.27,h+1.4,z-d*.12,.5,1.4,.5);}
  else if(type==='warehouse'){box('roof',x,h+.2,z,w*1.045,.4,d*1.045);for(let j=0;j<3;j++)box('glass',x-w*.28+j*w*.28,h+.43,z,w*.11,.22,d*.72);}
  else {box(type==='tower'?'dark':'roof',x,h+.15,z,w*1.025,.3,d*1.025);box('steel',x+w*.15,h+.65,z-d*.12,w*.32,1.2,d*.33);
   if(type==='tower'){box('frame',x,h+1,z,w*.71,1.8,d*.66);box('steel',x,h+3,z,.22,3,.22);}
   if(type==='apartment')box('ivory',x,h+.56,z+d*.35,w,.85,.22);}
 }
 const ground=kind==='offshore'?'water':kind==='woodland'||kind==='agricultural'?'grass2':'concrete';
 flat(ground,0,0,half*5.2,half*5.2,-.045);
 if(kind==='offshore'||kind==='coastal'){
  const min=kind==='offshore'?-half*3:coast;flat('water',(min+half*3)/2,0,half*3-min,half*6,0);
  for(let i=0;i<90;i++){let x=min+R()*(half*2-min),z=(R()-.5)*half*4;flat('foam',x,z,2+R()*12,.12+R()*.2,.023,(R()-.5)*.25);}
 }
 const urban=kind==='urban'||kind==='industrial'||kind==='coastal'||kind==='residential'||kind==='regional';
 const P=36,road=7.6;
 if(urban){
  const cells=Math.floor(half/P);
  for(let i=-cells;i<=cells;i++){
   const x=i*P;if(x<coast-4){flat('asphalt',x,0,road,half*2,.06);flat('walk',x-road*.65,0,2,half*2,.12);flat('walk',x+road*.65,0,2,half*2,.12);}
   flat('asphalt',Math.min(coast,half)/2-half/2,i*P,Math.min(coast,half)+half,road,.07);
   for(let z=-half+5;z<half;z+=10)if(x<coast-4){flat('paint',x,z,.14,3.8,.095);if(Math.abs(z%P)>6)lamp(x+4.9,z);}
   for(let u=-half+5;u<Math.min(coast,half);u+=10)flat('paint',u,i*P,3.8,.14,.095);
   for(let j=-cells;j<=cells;j++){if(x>=coast-7)continue;for(let k=0;k<4;k++)flat('paint',x-2.8+k*1.8,j*P+5.5,.65,2.7,.13);}
  }
  for(let i=-cells;i<cells;i++)for(let j=-cells;j<cells;j++){
   const x=(i+.5)*P,z=(j+.5)*P;if(x+P*.38>=coast)continue;
   const park=R()<(kind==='residential'?.21:kind==='regional'?.30:.09);
   if(park){flat('grass',x,z,P-10,P-10,.14);for(let q=0;q<6;q++)tree(x+(R()-.5)*22,z+(R()-.5)*22,.75+R()*.5);flat('walk',x,z,2,P-10,.15);continue;}
   if(kind==='industrial'||kind==='coastal'&&R()<.63){
    building(x+(R()-.5)*3,z,15+R()*8,15+R()*7,4+R()*7,'warehouse');
    if(R()<.36){cyl('steel',x-10,2.4,z-10,4.1,4.8);cyl('roof',x-10,4.95,z-10,4.3,.35);}
    if(R()<.48)for(let q=0;q<3;q++)box(pick(['red','blue','orange']),x+10,1,z-9+q*3,5,2,2.3);
   }else if(kind==='urban'&&R()<.48){
    const h=14+Math.pow(R(),.65)*39;building(x,z,12+R()*8,12+R()*8,h,R()<.65?'tower':'apartment');
    if(R()<.55){building(x-10,z-10,6,6,5+R()*5,'apartment');}
   }else{for(const ox of [-6.8,6.8])for(const oz of [-6.8,6.8]){let tower=kind==='urban'&&R()<.6;building(x+ox+(R()-.5)*2,z+oz+(R()-.5)*2,7+R()*4,7+R()*4,tower?8+R()*15:3.5+R()*4,tower?'apartment':'house');}}
   if(R()<.35)car(x+P*.45-2,z-8);
  }
 }
 if(kind==='agricultural'||kind==='woodland'){
  flat('asphalt',0,0,6,half*2,.07);flat('street',0,0,half*2,5,.07);
  for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){
   const x=i*36+18,z=j*36+18;
   if(kind==='agricultural'){flat(pick(['grass','field','soil','grass2']),x,z,29,29,.03);for(let k=0;k<8;k++)flat('soil',x-12+k*3.2,z,.36,27,.065);if(R()<.19)building(x,z,8+R()*4,8,4,'house');}
   else for(let k=0;k<9;k++){const a=x+(R()-.5)*27,b=z+(R()-.5)*27;if(impact(a,b)<.45)tree(a,b,.7+R()*.8);else debris(a,b,2,2,2);}
  }
  for(let i=0;i<15;i++){const a=i*6.28/15,rad=half*1.7+R()*65;part('cone','grass',Math.cos(a)*rad,-2+R()*12,Math.sin(a)*rad,50+R()*80,28+R()*35,50+R()*80,R()*3);}
 }
 if(kind==='coastal'){box('concrete',coast-2,.35,0,4,.7,half*2);for(let i=0;i<3;i++){const z=-64+i*55;box('concrete',coast+9,.3,z,18,.6,8);for(const dx of [3,15])for(const dz of [-3,3])cyl('steel',coast+dx,.9,z+dz,.65,1.8);}}
 if(kind==='offshore'||kind==='coastal'){for(let i=0;i<(kind==='offshore'?Math.max(1,S.positions.length):3);i++){
  const u=S.positions[i],x=kind==='offshore'?(u?.x??-40+i*28):coast+27+R()*24,z=kind==='offshore'?(u?.z??-30+i*35):-72+i*63;
  box('navy',x,.7,z,6,1.4,17,0);box('white',x,2.1,z-2.6,4,1.7,5);box('window',x,2.65,z+.05,3.9,.55,.12);cyl('steel',x,4,z-2,.22,2.6);
 }}
 // Damage geometry: visibly broken streets and rubble, not a uniform colour filter.
 if(S.damage&&!S.sea){for(let i=0;i<route.length-1;i++){const a=route[i],b=route[i+1];for(let j=0;j<7;j++){const t=R(),x=a.x+(b.x-a.x)*t+(R()-.5)*width,z=a.z+(b.z-a.z)*t+(R()-.5)*width;if(x>coast)continue;flat('burnt',x,z,1+R()*width*.55,.4+R()*4,.19,R()*6.28);if(R()<.6)debris(x,z,1.4,1.4,2);}}}
 for(const {g,k,items} of batches.values()){const mesh=new T.InstancedMesh(G[g],mat(k),items.length);mesh.name=g+' / '+k;items.forEach((a,i)=>{dummy.position.set(a[0],a[1],a[2]);dummy.scale.set(a[3],a[4],a[5]);dummy.rotation.set(a[8],a[6],a[7]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();objects.add(mesh);}
 const ring=(x,z,radius,color,opacity=.85,y=.23)=>{const m=new T.Mesh(new T.RingGeometry(Math.max(.1,radius-.35),radius,64),new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);return m;};
 if(S.damage){const zone=new T.Group();for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z;
  const area=new T.Mesh(new T.PlaneGeometry(width*2.2,Math.hypot(dx,dz)+width*.4),new T.MeshBasicMaterial({color:0xed704f,transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false}));area.rotation.set(-Math.PI/2,0,-Math.atan2(dx,dz));area.position.set((a.x+b.x)/2,.245,(a.z+b.z)/2);zone.add(area);}
  const path=new T.BufferGeometry().setFromPoints(route.map(p=>new T.Vector3(p.x,.42,p.z)));const line=new T.Line(path,new T.LineDashedMaterial({color:0xfdb366,dashSize:3,gapSize:2,transparent:true,opacity:.9}));line.computeLineDistances();zone.add(line,ring(fall.x,fall.z,width*1.35,0xff8c5f,.85));damageLayer.add(zone);
 }
 // Keep illustrative response groups on open streets/ground, outside building footprints.
 const openGround=(x,z)=>!footprints.some(b=>Math.abs(x-b.x)<b.w/2+1.9&&Math.abs(z-b.z)<b.d/2+1.9);
 for(const p of S.positions){
  if(S.sea||p.x>coast)continue;
  if(!openGround(p.x,p.z)){
   const x0=p.x,z0=p.z;
   outer:for(let rad=3;rad<=30;rad+=3)for(let j=0;j<16;j++){const a=j*Math.PI/8,x=x0+rad*Math.cos(a),z=z0+rad*Math.sin(a);if(Math.abs(x)<half-5&&Math.abs(z)<half-5&&x<coast-4&&openGround(x,z)){p.x=x;p.z=z;break outer;}}
  }
 }
 const markers=[S.point,...S.positions];
 for(const p of markers){
  const color=p.kind==='fall'?0xffb74d:0x65d0e8,y=p.kind==='fall'?2.8:2.4;
  // No individual soldier models or false precise locations; one symbol per illustrative group.
  const group=new T.Group();markerLayer.add(group);p.object=group;group.add(ring(p.x,p.z,p.kind==='fall'?5.5:3.1,color,.96,.32));
  const stem=new T.Mesh(new T.CylinderGeometry(.10,.10,y,8),new T.MeshBasicMaterial({color,transparent:true,opacity:.8}));stem.position.set(p.x,y/2,p.z);group.add(stem);
  const pin=new T.Mesh(new T.OctahedronGeometry(p.kind==='fall'?.75:.52),new T.MeshBasicMaterial({color}));pin.position.set(p.x,y,p.z);group.add(pin);
  p.anchor=new T.Vector3(p.x,y+1.4,p.z);
 }
 return {...S,scene,damageLayer,markerLayer,markers,epi:[fall.x,fall.z],counts,maxD:half*2.9,half,footprints,ambient,sun,sky,drawBatches:batches.size};
}
