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
 const len=18+f*26+severity*78,width=1.2+severity*17;
 const route=Array.from({length:6},(_,i)=>{const t=1-i/5,bend=Math.sin(t*Math.PI)*(8+severity*10);return{x:clamp(fall.x+Math.cos(angle)*len*t-Math.sin(angle)*bend,-half+8,half-8),z:clamp(fall.z+Math.sin(angle)*len*t+Math.cos(angle)*bend,-half+8,half-8)};});
 const divisions=[...new Set((r.responding_divisions||[]).map(String))].filter(id=>DIV[id]);
 let units=divisions.map(id=>({name:'DIV '+id+' · '+DIV[id],source:'Recorded responding division'}));
 if(!units.length&&!historical){const org=(r.responding_organisations||[]).find(s=>/KDC|military|defen[cs]e|suppression/i.test(s));if(org)units=[{name:org,source:'Recorded response organisation; division unspecified'}];}
 const positions=units.map((u,i)=>{const a=angle+Math.PI*.45+(i/(Math.max(1,units.length)))*Math.PI*1.65;const radius=25+severity*40+R()*14;const x=clamp(fall.x+Math.cos(a)*radius,-half+12,half-12),z=clamp(fall.z+Math.sin(a)*radius,-half+12,half-12);
  const count=Math.round((8+f*34+severity*18+R()*10)/4)*4;
  return {...u,x:kind==='coastal'&&r.before_landfall!==true?Math.min(x,coast-12):x,z,count,id:'unit-'+i,kind:'personnel'};});
 const point={id:'epicentre',kind:'fall',x:fall.x,z:fall.z,name:r.outcome==='neutralised'?'Kaiju neutralisation area':'Evidence recovery location',source:'Illustrative position; exact coordinates not recorded',count:finite(r.neutralised_count)?r.neutralised_count:null};
 return {kind,half,coast,severity,route,width,fall,positions,point,historical,sea,damage:severity>0,structuralDamage:!historical&&severity>=.18&&(r.direct_destruction_jpy_2038==null||r.direct_destruction_jpy_2038>=1000000||r.residential_damaged>0||r.residential_destroyed>0),collapsePossible:!historical&&severity>=.36&&(r.direct_destruction_jpy_2038==null||r.direct_destruction_jpy_2038>=100000000||r.residential_destroyed>0),seed:hash(r.id+'|architecture-v3')};
}
export function buildSite(T,r){
 const S=scenarioModel(r),R=rng(S.seed),{kind,half,coast,severity,route,width,fall}=S;
 const scene=new T.Scene(),sky=kind==='offshore'?0x7896a6:0x9aaebc;
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0008);
 const ambient=new T.HemisphereLight(0xdcecff,0x736b5d,1.55),sun=new T.DirectionalLight(0xffedcf,2.7);
 sun.position.set(-95,160,75);sun.castShadow=true;sun.shadow.camera.left=-half*1.6;sun.shadow.camera.right=half*1.6;sun.shadow.camera.top=half*1.6;sun.shadow.camera.bottom=-half*1.6;sun.shadow.camera.near=1;sun.shadow.camera.far=550;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00035;sun.shadow.normalBias=.08;scene.add(ambient,sun,sun.target);
 const objects=new T.Group(),damageLayer=new T.Group(),routeLayer=new T.Group(),markerLayer=new T.Group(),personnelLayer=new T.Group(),vehicleLayer=new T.Group(),recoveryLayer=new T.Group();scene.add(objects,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer);recoveryLayer.visible=false;
 const palette={asphalt:0x3e484e,street:0x43494c,concrete:0x879294,walk:0x969b97,curb:0xb4b8af,paint:0xd5dbd7,yellow:0xe1b64a,soil:0x766d57,grass:0x637b5b,grass2:0x829171,field:0x929565,water:0x3d778d,foam:0xa6c8ca,window:0x345362,glass:0x5e8596,frame:0xa4b0b2,steel:0x66777e,roof:0x485158,stone:0xaaa99f,ivory:0xd7d4c7,tan:0xb6a18b,brick:0x926f5d,dark:0x5a6c73,white:0xc4cbd0,rubble:0x79756d,broken:0x4e504e,burnt:0x4b4945,trunk:0x716453,leaf:0x4c6b51,leaf2:0x668260,red:0xba6747,blue:0x3f7287,orange:0xc38d47,shadow:0x666e6c,navy:0x3b5567,olive:0x4b5347,uniform:0x3c453d,vest:0x687263,helmet:0x454b43,boots:0x242a2d,visor:0x222f3a,tyre:0x25282b,light:0xe3dbad,amber:0xc3a144,kdcMarker:0x66def0,rail:0x9ca5a7,seal:0x545d61,gravel:0x7c8179,earth:0x6b705c,kdcPawn:0x55bfc8,kdcEdge:0x254c55,kesPawn:0xe07532,kesEdge:0x78482d,kesIvory:0xf0e8d9,kesOrange:0xdc5918,kesCharcoal:0x313438,kesMarker:0xf0a052};
 const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,14),cone:new T.ConeGeometry(.707,1,4),tree:new T.IcosahedronGeometry(.5,1),rubble:new T.DodecahedronGeometry(.5,0),sphere:new T.SphereGeometry(.5,12,8)};
 const hullShape=new T.Shape();hullShape.moveTo(-.40,-.50);hullShape.lineTo(.40,-.50);hullShape.lineTo(.50,-.28);hullShape.lineTo(.48,.20);hullShape.lineTo(0,.50);hullShape.lineTo(-.48,.20);hullShape.lineTo(-.50,-.28);hullShape.closePath();G.hull=new T.ExtrudeGeometry(hullShape,{depth:1,bevelEnabled:true,bevelThickness:.045,bevelSize:.035,bevelSegments:1,steps:1,curveSegments:1}).rotateX(-Math.PI/2).translate(0,-.5,0);
 const roofShape=new T.Shape();roofShape.moveTo(-.5,-.5);roofShape.lineTo(.5,-.5);roofShape.lineTo(0,.5);roofShape.closePath();G.gable=new T.ExtrudeGeometry(roofShape,{depth:1,bevelEnabled:false,steps:1}).translate(0,0,-.5);
 const mats={},batches=new Map(),dummy=new T.Object3D(),counts={ok:0,hit:0,ruin:0},footprints=[],members=[],vehicles=[],hitMeshes=[],recoveryMembers=[],recoveryVehicles=[],recoveryHitMeshes=[],formations=[];let batchLayer='environment';
 // Smooth, upright map-person silhouette: separate round head and gently tapered torso.
 const silhouette=new T.Shape();silhouette.moveTo(-.18,0);silhouette.bezierCurveTo(-.28,.05,-.34,.48,-.40,.68);silhouette.bezierCurveTo(-.66,.66,-.63,1.08,-.51,1.22);silhouette.bezierCurveTo(-.39,1.38,-.25,1.39,-.18,1.34);silhouette.quadraticCurveTo(0,1.24,.18,1.34);silhouette.bezierCurveTo(.25,1.39,.39,1.38,.51,1.22);silhouette.bezierCurveTo(.63,1.08,.66,.66,.40,.68);silhouette.bezierCurveTo(.34,.48,.28,.05,.18,0);silhouette.quadraticCurveTo(0,-.09,-.18,0);silhouette.closePath();
 G.pawn=new T.ExtrudeGeometry(silhouette,{depth:.28,bevelEnabled:true,bevelSize:.055,bevelThickness:.055,bevelSegments:2,curveSegments:7,steps:1}).translate(0,0,-.14);
 const mat=k=>mats[k]||(mats[k]=['kdcMarker','kesMarker'].includes(k)?new T.MeshBasicMaterial({color:palette[k]}):new T.MeshStandardMaterial({color:palette[k],roughness:k==='glass'?.28:k==='water'?.42:.87,metalness:k==='steel'?.34:k==='glass'?.14:0}));
 function part(g,k,x,y,z,w,h,d,ry=0,rz=0,rx=0){
  if(!(w>0&&h>0&&d>0))return;const key=batchLayer+'|'+g+'|'+k;
  if(!batches.has(key))batches.set(key,{g,k,layer:batchLayer,items:[]});const a=batches.get(key).items;a.push([x,y,z,w,h,d,ry,rz,rx]);return a.length-1;
 }
 const box=(k,x,y,z,w,h,d,ry=0,rz=0,rx=0)=>part('box',k,x,y,z,w,h,d,ry,rz,rx);
 const cyl=(k,x,y,z,w,h,d=w,ry=0,rz=0)=>part('cyl',k,x,y,z,w,h,d,ry,rz);
 const flat=(k,x,z,w,d,y=.02,angle=0)=>box(k,x,y-.025,z,w,.05,d,angle);
 const pick=a=>a[Math.floor(R()*a.length)];
 function distToTrack(x,z){let best=Infinity;for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);best=Math.min(best,Math.hypot(x-a.x-dx*t,z-a.z-dz*t));}return best;}
 function impact(x,z){if(!S.damage||x>coast)return 0;const core=Math.hypot(x-fall.x,z-fall.z),track=distToTrack(x,z),noise=.88+R()*.36;return Math.max(0,1-Math.min(track/(width*2.6+4),core/(width*3.2+4)))*noise*Math.min(1,.25+severity*1.25);}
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
  flat('shadow',x+1,z+.7,w+1.8,d+1.6,.16);footprints.push({x,z,w,d,h});
  if(S.collapsePossible&&damage>.60){counts.ruin++;const rem=.45+h*(.025+R()*.045);box('broken',x,rem/2,z,w*.83,rem,d*.84,0,(R()-.5)*.045);
   for(let j=0;j<6;j++){const xx=x+(R()-.5)*w*.82,zz=z+(R()-.5)*d*.82,hh=1+R()*Math.min(8,h*.40);box(base,xx,hh/2,zz,w*(.08+R()*.13),hh,.32+R()*.22,R()*3,(R()-.5)*.4);box('steel',xx,hh*.54,zz,.14,hh*1.2,.14,R()*3,(R()-.5)*.42);}
   for(let q=0;q<7;q++){const xx=x+(R()-.5)*w,zz=z+(R()-.5)*d;box(pick(['concrete','stone','broken']),xx,.42+R()*1.1,zz,w*(.14+R()*.25),.24+R()*.32,d*(.13+R()*.24),R()*6,(R()-.5)*.75,(R()-.5)*.58);}
   debris(x,z,w*.85,d*.85,16+Math.floor(severity*24));return;}
  if(S.structuralDamage&&damage>.27){counts.hit++;let hh=h*(.38+R()*.37);box(base,x,hh/2,z,w,hh,d);box('broken',x,hh+.07,z,w*.88,.14,d*.93);
   const rem=h-hh;box(base,x-w*.26,hh+rem*.34,z-d*.18,w*.43,rem*.68,d*.53,0,(R()-.5)*.045);
   facades(x,z,w,d,hh,type);for(let q=0;q<4;q++){let y=hh+q*Math.min(2.8,rem/5);box('concrete',x+w*.12,y,z+d*.18,w*.58,.22,d*.62,0,(R()-.5)*.14);for(const xx of [-.15,.37])box('steel',x+w*xx,hh+rem*.34,z+d*.40,.24,rem*.68,.24,0,(R()-.5)*.12);}debris(x,z,w*.78,d*.78,10+Math.floor(severity*13));return;}
  counts.ok++;box(base,x,h/2,z,w,h,d);
  facades(x,z,w,d,h,type);
  if(type==='house'){part('gable',pick(['roof','seal','brick']),x,h+.83,z,w*1.1,1.75,d*1.09,R()<.4?Math.PI/2:0);box('stone',x+w*.27,h+1.4,z-d*.12,.5,1.4,.5);box('ivory',x,h*.37,z+d*.5+.28,w*.65,.16,.6);for(const side of [-1,1]){box('frame',x+side*w*.5,h*.65,z,.16,.12,d*.86);box('window',x+side*(w*.5+.05),h*.66,z,.1,h*.22,d*.48);}}
  else if(type==='warehouse'){
   const roofType=Math.floor(R()*4);if(roofType===0)part('gable','roof',x,h+1,z,w*1.07,2,d*1.06);else if(roofType===1){for(let q=0;q<3;q++){part('gable','roof',x-w/3+q*w/3,h+.65,z,w/3*1.045,1.35,d*1.04);box('glass',x-w/3+q*w/3,h+.58,z,w*.11,.22,d*.85,0,.38);}}else{box('roof',x,h+.18,z,w*1.04,.36,d*1.04);for(let q=0;q<2+roofType;q++)box('glass',x-w*.35+q*w*.7/(roofType+1),h+.43,z,w*.075,.20,d*.65);}
   for(let q=0;q<Math.floor(d/1.9);q++){box('frame',x+w/2+.06,h*.53,z-d*.44+q*1.9,.12,h*.91,.07);box('frame',x-w/2-.06,h*.53,z-d*.44+q*1.9,.12,h*.91,.07);}
   box('dark',x,h*.18,z+d/2+.16,w*.94,.24,.32);box('steel',x+w*.28,h+1.05,z-d*.25,w*.15,.85,d*.17);box('concrete',x,h*.5,z+d/2+.32,w*.91,.16,.8);
  }
  else {box(type==='tower'?'dark':'roof',x,h+.15,z,w*1.025,.3,d*1.025);box('steel',x+w*.15,h+.65,z-d*.12,w*.32,1.2,d*.33);
   if(type==='tower'){box('frame',x,h+1,z,w*.71,1.8,d*.66);box('steel',x,h+3,z,.22,3,.22);}
   if(type==='apartment')box('ivory',x,h+.56,z+d*.35,w,.85,.22);}
 }
 const ground=kind==='offshore'?'water':kind==='woodland'||kind==='agricultural'?'grass2':'earth';
 flat(ground,0,0,half*5.2,half*5.2,-.045);
 if(kind!=='offshore'&&kind!=='agricultural'&&kind!=='woodland'){flat('gravel',(Math.min(coast,half)-half)/2,0,Math.min(coast,half)+half,half*2,.021);}
 if(kind!=='offshore'){for(let j=0;j<70;j++){const a=R()*Math.PI*2,rad=half*(1.07+R()*.95),x=Math.cos(a)*rad,z=Math.sin(a)*rad;if(x<coast-8)flat(pick(['grass','earth','gravel']),x,z,12+R()*36,8+R()*25,.008,R()*6);}}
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
    const variant=R();if(variant<.18){building(x-5,z-5,10+R()*3,9+R()*5,8+R()*6,'apartment');building(x+7,z+7,10+R()*4,9+R()*4,4+R()*3,'warehouse');}else if(variant<.36){building(x,z,18+R()*6,10+R()*5,5+R()*4,'warehouse');flat('asphalt',x,z-9,21,7,.14);for(let j=0;j<4;j++)flat('yellow',x-8+j*5,z-9,.13,6,.18);}else building(x+(R()-.5)*3,z,13+R()*11,11+R()*12,4+R()*8,'warehouse');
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
 // Damage geometry: visibly broken streets and rubble, not a uniform colour filter.
 if(S.damage&&!S.sea){const major=S.structuralDamage;for(let i=0;i<route.length-1;i++){const a=route[i],b=route[i+1];for(let j=0;j<(major?9:2);j++){const t=R(),x=a.x+(b.x-a.x)*t+(R()-.5)*width,z=a.z+(b.z-a.z)*t+(R()-.5)*width;if(x>coast)continue;flat('burnt',x,z,major?1+R()*width*.60:.30+R()*.75,major?.6+R()*4:.18+R()*.4,.23,R()*6.28);if(major&&R()<.75)debris(x,z,2+severity*2,2+severity*2,2+Math.floor(severity*4));}}}
 // Illustrative response assets share the incident seed but are independent of architecture.
 const Q=rng(hash(r.id+'|response-v4')),reserved=[],occupied=[];
 const openGround=(x,z,margin=.7)=>Math.abs(x)<half-4&&Math.abs(z)<half-4&&x<coast-3&&!footprints.some(b=>Math.abs(x-b.x)<b.w/2+margin&&Math.abs(z-b.z)<b.d/2+margin);
 const free=(x,z,margin=1.1)=>openGround(x,z,margin)&&!reserved.some(b=>Math.hypot(x-b.x,z-b.z)<b.rad+margin)&&!occupied.some(b=>Math.hypot(x-b.x,z-b.z)<margin);
 function locate(x,z,margin,max=half*2){if(free(x,z,margin))return {x,z};for(let rad=2;rad<=max;rad+=2){const steps=Math.max(16,Math.ceil(rad*1.9));for(let j=0;j<steps;j++){const a=(j+.25)*Math.PI*2/steps,xx=x+Math.cos(a)*rad,zz=z+Math.sin(a)*rad;if(free(xx,zz,margin))return{x:xx,z:zz};}}return null;}
 // A single low-poly asset is assembled from beveled and curved reusable primitives.
 // These are visual props only; no real equipment specifications or tactical simulation.
 function local(x,y,z,yaw){const c=Math.cos(yaw),q=Math.sin(yaw);return(g,k,lx,ly,lz,w,h,d,ry=0,rz=0,rx=0)=>part(g,k,x+lx*c+lz*q,y+ly,z-lx*q+lz*c,w,h,d,yaw+ry,rz,rx);}
 function truck(x,z,yaw,transport){
  const l=local(x,0,z,yaw),L=transport?7.3:5.7;
  l('box','shadow',0,.13,0,3.2,.05,L+.6);l('box','boots',0,.70,0,2.3,.60,L*.94);
  for(const side of [-1,1])for(const az of transport?[-2.35,.85,2.35]:[-1.8,1.8]){
   l('cyl','tyre',side*1.15,.55,az,1.08,.48,1.08,0,Math.PI/2);
   l('cyl','steel',side*1.40,.55,az,.52,.12,.52,0,Math.PI/2);
  }
  l('hull','olive',0,1.30,-L*.32,2.35,1.12,L*.38,Math.PI);
  l('hull','uniform',0,2.10,-L*.22,2.27,1.20,2.03,Math.PI);
  l('box','visor',0,2.22,-L*.22-1.00,1.89,.45,.10,0,0,-.18);
  for(const side of [-1,1]){
   l('box','glass',side*1.145,2.20,-L*.23,.10,.46,1.16);
   l('box','steel',side*1.21,1.67,-L*.14,.08,.11,.30);
   l('box','amber',side*1.22,1.32,-L*.22,.08,.13,.83);
   l('box','boots',side*1.34,.91,-L*.20,.26,.14,.85);
   l('box','light',side*.82,1.37,-L*.48,.41,.23,.10);
   l('box','steel',side*1.03,1.27,-L*.49,.14,.18,.32);
  }
  if(transport){
   l('box','olive',0,1.47,L*.15,2.45,.43,L*.60);
   l('box','vest',0,2.10,L*.17,2.38,1.52,L*.57);
   l('gable','uniform',0,2.92,L*.17,2.39,.40,L*.58);
   for(const side of [-1,1])for(let j=0;j<4;j++)l('box','steel',side*1.205,2.05,-.60+j*.99,.07,1.42,.08);
   l('box','boots',0,1.92,L*.46,1.56,1.14,.12);
  }else{
   l('hull','olive',0,1.91,L*.11,2.55,1.50,L*.65);
   l('box','seal',0,2.72,L*.13,1.84,.12,L*.39);
   l('cyl','steel',0,2.83,L*.13,1.02,.17);
   for(const side of [-1,1]){l('box','visor',side*1.25,2.05,L*.16,.09,.28,1.18);l('box','steel',side*1.30,1.55,L*.18,.12,.21,L*.46);}
  }
  l('box','boots',0,1.07,-L*.51,2.36,.24,.23);
  l('box','light',-.84,1.45,L*.49,.23,.18,.10);l('box','red',.84,1.45,L*.49,.23,.18,.10);
  vehicles.push({kind:transport?'Transport truck':'Armoured truck',x,z,y:0,yaw});
 }
 function boat(x,z,yaw,transport){
  const l=local(x,.07,z,yaw),L=transport?22:17,W=transport?6.6:5.1;
  l('hull','navy',0,.58,0,W,1.4,L);l('hull','steel',0,1.25,0,W*.91,.24,L*.92);
  l('hull','white',0,2.30,-L*.20,W*.63,2.0,L*.23);
  l('box','visor',0,2.89,-L*.325,W*.54,.46,.12);
  for(const side of [-1,1]){
   l('box','glass',side*W*.32,2.87,-L*.20,.10,.46,L*.16);
   l('box','rail',side*W*.42,1.82,L*.12,.10,.09,L*.63);
   for(let q=0;q<6;q++)l('box','rail',side*W*.42,1.57,-L*.17+q*L*.11,.08,.55,.08);
   l('box','amber',side*W*.47,1.12,-L*.12,.06,.16,L*.46);
  }
  l('box','roof',0,3.35,-L*.20,W*.67,.18,L*.25);l('cyl','steel',0,4.16,-L*.19,.14,1.6);
  l('box','steel',0,4.78,-L*.19,1.55,.10,.12);
  l('cyl','white',0,4.18,-L*.19,.62,.27);
  for(const side of [-1,1])l('cyl','orange',side*W*.36,1.86,-L*.05,.62,.22,.62,0,Math.PI/2);
  l('box','seal',0,1.51,L*.38,W*.55,.13,L*.13);
  vehicles.push({kind:transport?'Maritime transport':'Military patrol boat',x,z,y:0,yaw});
  return {x,z,yaw,W,L,deck:1.45};
 }
 function helicopter(x,y,z,yaw){
  const l=local(x,y,z,yaw);
  l('sphere','olive',0,0,0,2.85,2.65,6.7);l('sphere','visor',0,.28,-2.14,2.65,1.75,2.35);
  l('box','uniform',0,-.58,.36,2.28,1.08,3.8);l('sphere','olive',0,.64,2.11,1.35,1.28,2.8);
  l('box','olive',0,.66,4.70,.63,.78,4.6,0,0,-.05);l('box','olive',0,1.35,6.85,.21,1.83,1.15,0,0,.12);
  for(const side of [-1,1]){
   l('box','glass',side*1.32,.18,-.21,.12,.74,1.8);
   l('box','amber',side*1.43,-.36,.67,.06,.13,1.2);
   l('box','steel',side*1.39,-1.18,0,.15,.17,4.58);for(const a of [-1,1])l('box','steel',side*1.0,-.94,a*1.32,.16,.76,.15,0,side*.40);
   l('box','olive',side*.85,1.02,.41,.75,.70,1.78);
  }
  l('cyl','steel',0,1.63,.16,.24,.68);l('cyl','boots',0,1.97,.16,.59,.20);
  l('box','boots',0,2.12,.16,13.8,.09,.38,.22);l('box','boots',0,2.15,.16,.38,.09,13.8,.22);
  l('cyl','steel',.13,1.46,6.95,.39,.18,.39,0,Math.PI/2);l('box','boots',.28,1.46,6.95,.07,2.0,.23,0,0,.39);
  l('box','boots',.28,1.46,6.95,.07,.23,2.0,0,0,.39);
  vehicles.push({kind:'KDC helicopter',x,z,y,yaw});
 }
 // One clean 3D map symbol per modelled individual, at human scale.
 function member(p,index,x,z,y,yaw,recovery=false){
  const l=local(x,y,z,yaw),id=p.id+'-'+String(index+1).padStart(3,'0'),m={id,name:(recovery?(p.isKES?'KES':'Recovery'):'KDC')+' member '+String(index+1).padStart(2,'0'),unit:p.name,unitId:p.id,x,z,y,yaw,kind:recovery?'recovery-member':'member',source:'Illustrative personnel placement; identity and position not recorded'};
  (recovery?recoveryMembers:members).push(m);
  l('cyl',recovery?'kesMarker':'kdcMarker',0,.065,0,1.05,.05,1.05);
  l('cyl',recovery?'kesCharcoal':'kdcEdge',0,.115,0,.81,.06,.81);
  l('pawn',recovery?'kesEdge':'kdcEdge',0,.19,0,.77,1,.94);
  l('pawn',recovery?'kesPawn':'kdcPawn',0,.20,-.012,.68,.96,1.04);
  l('sphere',recovery?'kesEdge':'kdcEdge',0,1.79,0,.61,.61,.61);
  l('sphere',recovery?'kesIvory':'kdcPawn',0,1.79,-.024,.51,.51,.53);
 }
 // Orderly display formations, not a tactical simulation: regular aligned ranks and parked columns.
 const allGround=[];
 function reserveFormation(p,shape,yaw,maxRadius=half*2){
  const c=Math.cos(yaw),sn=Math.sin(yaw),slots=(x,z)=>shape.map(a=>({...a,x:x+a.lx*c+a.lz*sn,z:z-a.lx*sn+a.lz*c}));
  function accept(x,z){const list=slots(x,z);for(const a of list){if(!openGround(a.x,a.z,a.margin)||reserved.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<b.rad+a.margin)||allGround.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<b.margin+a.margin))return null;}return list;}
  // Prefer nearby open ground; search regular grid-aligned locations to keep complete formations intact.
  let best=null,bestScore=Infinity;
  for(let x=-half+6;x<=half-6;x+=2)for(let z=-half+6;z<=half-6;z+=2){const score=(x-p.x)**2+(z-p.z)**2;if(score>maxRadius**2||score>=bestScore)continue;const a=accept(x,z);if(a){bestScore=score;best={x,z,slots:a,yaw};}}
  return best;
 }
 function groundRank(p){
  const vehicleCount=2+(p.count>=40?1:0);
  // Search alternate rectangular blocks, preserving rows and common headings.
  const configs=[{files:4,step:1.5,vehicles:vehicleCount},{files:3,step:1.5,vehicles:vehicleCount},{files:2,step:1.5,vehicles:vehicleCount},{files:4,step:1.5,vehicles:0},{files:2,step:1.5,vehicles:0}];
  const headings=[0,Math.PI/2,Math.PI,Math.PI*1.5];let best=null;
  for(const cfg of configs){
   const rows=Math.ceil(p.count/cfg.files),shape=[];
   for(let j=0;j<p.count;j++){const row=Math.floor(j/cfg.files),col=j%cfg.files;shape.push({kind:'member',index:j,lx:(col-(cfg.files-1)/2)*cfg.step,lz:(row-(rows-1)/2)*cfg.step,margin:.58,row,col});}
   // Trucks form a parked line alongside the ranks, where the site has sufficient clearance.
   for(let j=0;j<cfg.vehicles;j++)shape.push({kind:'vehicle',index:j,lx:cfg.files*cfg.step/2+4.8,lz:(j-(cfg.vehicles-1)/2)*9.4,margin:3.95});
   for(const yaw of headings){const q=reserveFormation(p,shape,yaw);if(q){best=q;break;}}
   if(best)break;
  }
  if(!best){
   // Divide large groups into identical smaller inspection ranks in cramped districts.
   const chunk=8;let first=null;
   for(let j=0;j<p.count;j+=chunk){const size=Math.min(chunk,p.count-j),shape=Array.from({length:size},(_,k)=>({kind:'member',index:j+k,lx:(k%2-.5)*1.5,lz:(Math.floor(k/2)-(Math.ceil(size/2)-1)/2)*1.5,margin:.58,row:Math.floor(k/2),col:k%2}));
    let q=null;for(const yaw of headings){q=reserveFormation(p,shape,yaw);if(q)break;}if(!q)throw Error('No open formation surface: '+r.id);
    if(!first)first=q;placeRank(p,q);
   }
   best=first;
  }else placeRank(p,best);
  p.x=best.x;p.z=best.z;p.yaw=best.yaw;
  const existing=vehicles.filter(v=>v.unitId===p.id).length;
  if(existing===0){
   // Separate aligned vehicle column if a combined formation cannot fit.
   const shape=Array.from({length:vehicleCount},(_,j)=>({kind:'vehicle',index:j,lx:0,lz:(j-(vehicleCount-1)/2)*9.4,margin:3.95}));
   let q=null;for(const yaw of [p.yaw,...headings]){q=reserveFormation(p,shape,yaw);if(q)break;}
   if(q)placeRank(p,q);else{
    // Compact parking row (side by side) retains a common heading without clipping buildings.
    const row=shape.map((a,i)=>({...a,lx:(i-(vehicleCount-1)/2)*8.5,lz:0}));
    for(const yaw of headings){q=reserveFormation(p,row,yaw);if(q)break;}if(q)placeRank(p,q);
   }
  }
 }
 function placeRank(p,q){
  const record={unitId:p.id,yaw:q.yaw,x:q.x,z:q.z,slots:q.slots.map(a=>({...a}))};formations.push(record);
  for(const a of q.slots){allGround.push(a);if(a.kind==='vehicle'){batchLayer='vehicles';truck(a.x,a.z,q.yaw,a.index!==0);vehicles[vehicles.length-1].unitId=p.id;}else{batchLayer='personnel';member(p,a.index,a.x,a.z,.08,q.yaw);}}
 }
 // Maritime groups are displayed aboard aligned vessels. No personnel stand on water.
 const maritimeOnly=kind==='offshore'||kind==='coastal'&&r.before_landfall===true;
 const waterFree=(x,z)=>Math.abs(z)<half-12&&Math.abs(x)<half-5&&(kind!=='coastal'||x>coast+6)&&!vehicles.some(v=>/boat|Maritime/.test(v.kind)&&Math.abs(x-v.x)<9&&Math.abs(z-v.z)<25);
 function navalSlot(x,z){if(waterFree(x,z))return{x,z};for(let rad=4;rad<=half*2;rad+=4)for(let i=0;i<16;i++){const a=i*Math.PI/8,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a);if(waterFree(xx,zz))return{x:xx,z:zz};}return null;}
 const shipCount=S.positions.length;
 for(const [i,p] of S.positions.entries()){
  if(maritimeOnly){
   const columns=kind==='coastal'?2:3,col=i%columns,row=Math.floor(i/columns),rows=Math.ceil(shipCount/columns),x=kind==='coastal'?coast+19+col*24: (col-(Math.min(columns,shipCount)-1)/2)*22,z=clamp(fall.z+(row-(rows-1)/2)*30,-half+22,half-22),yaw=0;
   batchLayer='vehicles';const b=boat(x,z,yaw,true);vehicles[vehicles.length-1].unitId=p.id;p.x=x;p.z=z;p.deckY=b.deck;p.yaw=yaw;
   batchLayer='personnel';const cols=5,rankRows=Math.ceil(p.count/cols),slots=[];
   for(let j=0;j<p.count;j++){const lx=((j%cols)-(cols-1)/2)*.95,lz=-b.L*.02+Math.floor(j/cols)*Math.min(1.05,b.L*.39/Math.max(1,rankRows-1)),wx=b.x+lx,wz=b.z+lz;member(p,j,wx,wz,b.deck,yaw);slots.push({kind:'member',x:wx,z:wz,row:Math.floor(j/cols),col:j%cols});}
   formations.push({unitId:p.id,yaw,x,z,slots,maritime:true});
  }else groundRank(p);
 }
 batchLayer='vehicles';
 if(S.positions.length){
  if(kind==='coastal'||kind==='offshore'){
   const x=kind==='coastal'?coast+32:clamp(fall.x+42,-half+14,half-14),z=clamp(fall.z-42,-half+20,half-20);
   // Aligned naval display group, with a separate patrol vessel.
   const q=navalSlot(x,z);if(q)boat(q.x,q.z,0,false);
   if(kind==='coastal'&&!maritimeOnly){const a=navalSlot(coast+17,clamp(fall.z+20,-half+20,half-20));if(a)boat(a.x,a.z,0,true);}
  }
  const aerialCount=severity>.67?2:1;
  for(let j=0;j<aerialCount;j++){const x=clamp(fall.x-30-j*20,-half+15,half-15),z=clamp(fall.z+30,-half+15,half-15);helicopter(x,32+j*2,z,0);}
 }
 // Post-clearance civilian phase, based on the archive's recorded recovery authority.
 // A missing authority must not be silently replaced by KES.
 const authority=r.recovery_authority||null,isKES=!!authority&&/Kaid[oō]|\bKES\b/i.test(authority),recovery={available:!!authority&&!S.historical&&r.outcome==='neutralised',authority,isKES,members:recoveryMembers,vehicles:recoveryVehicles,point:null};
 if(recovery.available){
  const workerCount=4+Math.round(severity*4)*2;
  const p={id:'recovery',kind:'recovery',name:isKES?'KES · recovery team':authority,source:'Recorded recovery authority; illustrative post-clearance workforce',count:workerCount,isKES};
  batchLayer='recovery';
  function recoveryTruck(x,z,yaw,containment){
   const l=local(x,0,z,yaw),L=containment?7.8:5.4;
   l('box','kesCharcoal',0,.72,0,2.3,.55,L*.94);
   for(const side of [-1,1])for(const az of containment?[-2.6,.85,2.65]:[-1.6,1.6]){
    l('cyl','tyre',side*1.15,.54,az,1.02,.46,1.02,0,Math.PI/2);l('cyl','steel',side*1.40,.54,az,.50,.12,.50,0,Math.PI/2);
   }
   l('hull','kesIvory',0,1.78,-L*.28,2.36,1.64,2.35,Math.PI);
   l('box','visor',0,2.11,-L*.28-1.16,1.93,.52,.12);
   l('box','kesOrange',0,1.19,0,2.47,.40,L);
   l('box','kesIvory',0,2.04,L*.17,2.36,1.55,L*.56);
   l('box','kesOrange',0,2.87,L*.17,2.41,.15,L*.57);
   for(const side of [-1,1]){l('box','kesOrange',side*1.19,1.91,L*.17,.09,.28,L*.48);l('box','glass',side*1.19,2.13,-L*.28,.09,.43,.93);l('box','light',side*.85,1.33,-L*.5,.33,.20,.12);}
   if(containment){for(let j=0;j<4;j++)l('box','steel',0,2.88,-.3+j*.88,2.40,.07,.12);}
   else {l('cyl','kesOrange',0,3,-L*.27,.23,.18);l('box','steel',0,2.86,L*.17,1.45,.15,1.9);if(severity>.35){l('cyl','kesOrange',0,3.15,L*.17,.65,.45);l('box','kesOrange',0,3.67,L*.17,.28,1.25,.30,0,0,-.5);l('box','steel',0,4.24,L*.17+.65,.22,.25,1.65,0,0,-.15);l('box','steel',0,3.88,L*.17+1.43,.09,.6,.09);l('box','kesCharcoal',0,3.55,L*.17+1.43,.22,.13,.22);}}
   recoveryVehicles.push({kind:containment?'Sealed biological transport':severity>.35?'Recovery support / lifting vehicle':'Recovery support vehicle',x,z,y:0,yaw});
  }
  function recoveryBoat(x,z,yaw){
   const l=local(x,.07,z,yaw);l('hull','kesCharcoal',0,.58,0,6.5,1.4,20);l('hull','kesIvory',0,1.25,0,5.9,.25,18.7);l('hull','kesIvory',0,2.35,-4.3,4,1.9,4.8);l('box','visor',0,2.91,-6.6,3.6,.46,.11);
   for(const side of [-1,1]){l('box','kesOrange',side*3.0,1.1,0,.12,.28,15);l('box','rail',side*2.6,1.78,1,.1,.10,13);}
   l('box','kesOrange',0,3.35,-4.3,4.2,.17,5);l('cyl','steel',0,4.1,-4.2,.16,1.55);l('box','kesIvory',0,2.05,4.8,3.3,1.1,3.7);
   l('box','kesOrange',0,2.69,4.8,3.45,.17,3.8);recoveryVehicles.push({kind:'Biological recovery vessel',x,z,y:0,yaw});return 1.46;
  }
  if(maritimeOnly){
   const x=kind==='coastal'?coast+20:clamp(fall.x+12,-half+18,half-18),z=clamp(fall.z+9,-half+22,half-22),yaw=0,deck=recoveryBoat(x,z,yaw);
   p.x=x;p.z=z;p.deckY=deck;
   for(let j=0;j<workerCount;j++)member(p,j,x+(j%4-1.5)*1.05,z-1+Math.floor(j/4)*1.05,deck,yaw,true);
  }else{
   // Recovery is a different phase; its display may reuse the cleared KDC staging area.
   const clear=(x,z,m)=>openGround(x,z,m);
   function near(x,z,m){if(clear(x,z,m))return{x,z};for(let rad=2;rad<=half*2;rad+=2)for(let i=0;i<32;i++){const a=i*Math.PI/16,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a);if(clear(xx,zz,m))return{x:xx,z:zz};}return null;}
   const q=near(fall.x,fall.z,4);if(!q)throw Error('No recovery surface: '+r.id);p.x=q.x;p.z=q.z;
   const l=local(q.x,.06,q.z,0),scale=1+severity*2;
   // Sealed biological material and portable barriers, not a graphic carcass.
   l('box','kesCharcoal',0,.10,0,scale*2.5,.12,scale*1.8);l('box','kesIvory',0,.68*scale,0,scale*2.1,scale*1.15,scale*1.25);l('box','kesOrange',0,1.27*scale,0,scale*2.18,.13,scale*1.31);
   for(const side of [-1,1]){l('box','kesOrange',side*scale*1.10,.68*scale,0,.1,scale*.42,scale*1.30);l('box','steel',0,.22,side*scale*.78,scale*2.25,.16,.15);}
   const used=[{x:q.x,z:q.z,rad:scale*1.4}];
   const available=(x,z,m)=>clear(x,z,m)&&!used.some(a=>Math.hypot(x-a.x,z-a.z)<m+a.rad);
   function reserve(x,z,m){for(let rad=0;rad<=half*2;rad+=2)for(let i=0;i<32;i++){const a=i*Math.PI/16,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a);if(available(xx,zz,m)){used.push({x:xx,z:zz,rad:m});return{x:xx,z:zz};}}return null;}
   for(let j=0;j<2+(severity>.6?1:0);j++){const a=reserve(q.x+10+j*8,q.z+6,4.2);if(a)recoveryTruck(a.x,a.z,0,j===0);}
   for(let j=0;j<workerCount;j++){const a=reserve(q.x+Math.cos(j*2.4)*5,q.z+Math.sin(j*2.4)*5,.60);if(!a)throw Error('No recovery worker surface: '+r.id);member(p,j,a.x,a.z,.08,0,true);}
   // Orange containment cordon, removable with the recovery layer.
   for(const dx of [-3.5,3.5])for(const dz of [-3.5,3.5]){if(clear(q.x+dx,q.z+dz,.25)){cyl('kesOrange',q.x+dx,.55,q.z+dz,.16,1.1);box('kesIvory',q.x+dx,1.12,q.z+dz,.24,.18,.24);}}
  }
  recovery.point=p;
 }
 batchLayer='environment';
 // Instanced meshes limit draw calls; subtle per-instance material tint makes surfaces less uniform.
 const tint=new T.Color();for(const {g,k,items,layer} of batches.values()){
  const mesh=new T.InstancedMesh(G[g],mat(k),items.length);mesh.name=layer+' / '+g+' / '+k;mesh.castShadow=!['asphalt','street','paint','yellow','foam','water','earth','grass2','gravel','shadow','walk','curb','kdcMarker','kesMarker','burnt'].includes(k);mesh.receiveShadow=!['kdcMarker','kesMarker'].includes(k);
  const C=rng(hash(r.id+'|'+layer+'|'+g+'|'+k));
  items.forEach((a,i)=>{dummy.position.set(a[0],a[1],a[2]);dummy.scale.set(a[3],a[4],a[5]);dummy.rotation.set(a[8],a[6],a[7]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   if(layer==='environment'&&!['paint','yellow','foam','water'].includes(k)){const v=.86+C()*.14;tint.setRGB(v,v,v);mesh.setColorAt(i,tint);}
  });mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
  (layer==='personnel'?personnelLayer:layer==='vehicles'?vehicleLayer:layer==='recovery'?recoveryLayer:objects).add(mesh);
  if(layer==='personnel'&&g==='cyl'&&k==='kdcMarker'){mesh.userData.members=members;hitMeshes.push(mesh);}if(layer==='recovery'&&g==='cyl'&&k==='kesMarker'){mesh.userData.members=recoveryMembers;recoveryHitMeshes.push(mesh);}
 }
 const ring=(x,z,radius,color,opacity=.85,y=.23)=>{const m=new T.Mesh(new T.RingGeometry(Math.max(.1,radius-.35),radius,64),new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);return m;};
 if(S.damage){const zone=new T.Group();for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z;
  const area=new T.Mesh(new T.PlaneGeometry(width*(S.structuralDamage?2.2:.75),Math.hypot(dx,dz)+width*.3),new T.MeshBasicMaterial({color:0xed704f,transparent:true,opacity:S.structuralDamage?.22:.12,side:T.DoubleSide,depthWrite:false}));area.rotation.set(-Math.PI/2,0,-Math.atan2(dx,dz));area.position.set((a.x+b.x)/2,.245,(a.z+b.z)/2);zone.add(area);}
  zone.add(ring(fall.x,fall.z,Math.max(1.8,width*1.35),0xff8c5f,.85));damageLayer.add(zone);
 }
 // Separate route overlay: visible in minor incidents even if there is no structural damage.
 // Draw a translucent underlay plus an arrowed dashed route on top of geometry for analytical readability.
 if(!S.historical){
  const pts=route.map(p=>new T.Vector3(p.x,.55,p.z)),path=new T.BufferGeometry().setFromPoints(pts),line=new T.Line(path,new T.LineDashedMaterial({color:0xffb05a,dashSize:2.2,gapSize:1.4,transparent:true,opacity:.95,depthTest:false,depthWrite:false}));
  line.computeLineDistances();line.renderOrder=7;routeLayer.add(line);
  for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<.01)continue;
   const angle=Math.atan2(dx,dz),arrowShape=new T.Shape();arrowShape.moveTo(-.8,-.8);arrowShape.lineTo(0,1.15);arrowShape.lineTo(.8,-.8);arrowShape.lineTo(0,-.25);arrowShape.closePath();
   const arrow=new T.Mesh(new T.ShapeGeometry(arrowShape),new T.MeshBasicMaterial({color:0xffc075,side:T.DoubleSide,transparent:true,opacity:.92,depthTest:false,depthWrite:false}));arrow.rotation.set(-Math.PI/2,0,Math.PI+angle);arrow.position.set(a.x+dx*.55,.65,a.z+dz*.55);arrow.renderOrder=8;routeLayer.add(arrow);
  }
 }
 const markers=[S.point,...S.positions,...(recovery.point?[recovery.point]:[])];
 for(const p of markers){
  const color=p.kind==='fall'?0xffb74d:p.kind==='recovery'?0xf0a052:0x65d0e8,y=(p.deckY||0)+(p.kind==='fall'?2.8:2.4);
  // Group labels summarize the individual modelled members; each member has a selectable footprint.
  const group=new T.Group();(p.kind==='recovery'?recoveryLayer:markerLayer).add(group);p.object=group;const outline=ring(p.x,p.z,p.kind==='fall'?Math.max(2.5,Math.min(5.5,width*.65)):3.1,color,.93,.32+(p.deckY||0));if(p.kind==='fall'){outline.material.depthTest=false;outline.renderOrder=9;}group.add(outline);
  const stem=new T.Mesh(new T.CylinderGeometry(.10,.10,y,8),new T.MeshBasicMaterial({color,transparent:true,opacity:.8}));stem.position.set(p.x,y/2,p.z);group.add(stem);
  const pin=new T.Mesh(new T.OctahedronGeometry(p.kind==='fall'?.75:.52),new T.MeshBasicMaterial({color}));pin.position.set(p.x,y,p.z);group.add(pin);
  p.anchor=new T.Vector3(p.x,y+1.4,p.z);
 }
 const framePoints=[];
 function extent(x,z,w,d,h=0,y=0){for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2]){framePoints.push([x+dx,y,z+dz]);if(h>0)framePoints.push([x+dx,y+h,z+dz]);}}
 if(!S.sea)extent(0,0,half*2,half*2);
 for(const b of footprints)extent(b.x,b.z,b.w+1,b.d+1,b.h+3);
 for(const p of route)extent(p.x,p.z,Math.max(4,width*2.2),Math.max(4,width*2.2));
 for(const p of vehicles){const aircraft=p.kind==='KDC helicopter',water=/boat|Maritime/.test(p.kind);extent(p.x,p.z,aircraft?16:water?24:9,aircraft?16:water?24:9,aircraft?5:water?6:3,Math.max(0,p.y-(aircraft?2:0)));}
 for(const p of markers)extent(p.x,p.z,4,4,5,p.deckY||0);
 if(!framePoints.length)extent(0,0,half,half);
 const xs=framePoints.map(p=>p[0]),zs=framePoints.map(p=>p[2]),center=[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2];
 return {...S,scene,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer,recovery,recoveryHitMeshes,formations,markers,members,vehicles,hitMeshes,framePoints,frameCenter:center,epi:[fall.x,fall.z],counts,maxD:S.sea?100:140,half,footprints,ambient,sun,sky,drawBatches:batches.size};
}

// Distance required to contain the complete populated site in the camera frustum.
// The unoccupied surrounding terrain plane is deliberately excluded.
export function fitDistance(site,aspect,theta,phi,fov=54){
 const [cx,cz]=site.frameCenter,ct=Math.cos(theta),st=Math.sin(theta),cp=Math.cos(phi),sp=Math.sin(phi);
 const tv=Math.tan(fov*Math.PI/360)*.93,th=tv*Math.max(.3,aspect);
 let result=24;for(const p of site.framePoints){const x=p[0]-cx,y=p[1]-2,z=p[2]-cz,back=x*sp*st+y*cp+z*sp*ct,side=x*ct-z*st,up=-x*cp*st+y*sp-z*cp*ct;
  result=Math.max(result,back+Math.max(Math.abs(side)/th,Math.abs(up)/tv));}
 return Math.max(28,result+1.5);
}

// Close reconstruction browsing: never zoom farther out to fit the district.
// Smaller maritime scenes may use a tighter natural fit. Pan remains available at the limit.
export function zoomLimit(site,aspect,theta,phi,fov=54){
 return Math.min(site.maxD,fitDistance(site,aspect,theta,phi,fov));
}
