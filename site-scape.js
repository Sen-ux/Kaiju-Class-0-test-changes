// Kaiju Class-0 | deterministic illustrative incident reconstruction.
// Geometry and deployment estimates are NOT archived positions, surveys or headcounts.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const DIV={'01':'Shinonome','02':'Kurogane','03':'Kisaragi','04':'Hayate','05':'Minato','06':'Hakurei'};
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function scenarioModel(r,context={}){
 const R=rng(hash(r.id+'|site-v3')),env=r.environment||[],name=(r.location||'').toLowerCase();
 const has=(s)=>env.includes(s);
 const style=context.style||null;
 // The register's coastal classification describes a region, not necessarily a waterfront.
 const coastalRegion=r.domain==='coastal'||!r.domain&&/coastline|coastal settlement/.test(name);
 const terrainClass=has('mountainous')||context.terrain==='mountainous'||/\bmountain(?:ous|s)?\b|\bravine\b|\buplands?\b|\bplateau\b/.test(name)?'mountainous':/\bhills?\b|\bfoothills?\b|\bvalley\b/.test(name)?'hills':has('woodland')||context.terrain==='woodland'||/\bwoodland\b|\bforest(?:ry)?\b/.test(name)?'woodland':has('agricultural')||context.terrain==='agricultural'?'agricultural':'lowland';
 const upland=['mountainous','hills','woodland'].includes(terrainClass);
 const portNamed=/\bharbou?r\b|\bport (?:district|terminal|facilities|sector)\b|\bfreight district\b|\bbay industrial sector\b/.test(name);
 const waterfrontNamed=portNamed||/\bshoreline\b|\bcoastline\b|\bestuary\b|\bcoastal settlement\b|\bcoastal redevelopment\b|\b(?:pacific|sea of japan) coast\b/.test(name);
 const coastMetres=finite(context.coastKm)?Math.max(0,context.coastKm*1000):null;
 const inlandKind=terrainClass==='agricultural'||style==='agricultural'?'agricultural':upland?'woodland':style==='industrial'||has('industrial')||style==='harbour'&&!portNamed||/quarry|freight|industrial|factory|logistics/.test(name)?'industrial':style==='suburban'||has('suburban')||/residential edge|outskirts/.test(name)?'residential':style==='metro'||style==='city'||has('urban')||coastalRegion&&['metropolitan','urban'].includes(context.urbanClass)&&!portNamed?'urban':style==='rural'?'rural':'regional';
 const historical=r.record_type!=='incident';
 const f=finite(r.fortitude)?clamp(r.fortitude/10,0,1):.22;
 const d=finite(r.direct_destruction_jpy_2038)?clamp((Math.log10(Math.max(1,r.direct_destruction_jpy_2038))-5)/8,0,1):f*.55;
 const severity=historical||r.direct_destruction_jpy_2038===0||r.before_landfall===true&&coastalRegion?0:clamp(.38*f+.62*d,0,.98);
 // Larger illustrative reconstruction extents allow meaningful travel before the final response.
 const observedTime=finite(r.response_seconds)&&r.response_seconds>0;
 const durationFactor=observedTime?clamp(.78+Math.log1p(r.response_seconds/300)*.20,.80,1.33):1.05;
 const len=historical?24:(50+f*155+Math.pow(f,1.75)*185+severity*95)*durationFactor;
 const width=1.4+severity*(9+48*Math.pow(f,2.05));
 const offshore=r.domain==='offshore';
 const half=historical?126:Math.round(Math.max(offshore?108:126,Math.min(offshore?260:310,len*.61+width*1.05+25)));
 // Use the same scale for shoreline distance and the model. Unknown locations fall back only to explicit shore descriptions.
 const localShore=coastalRegion&&!upland&&(r.before_landfall===true||(coastMetres!==null?coastMetres<=half-24:waterfrontNamed));
 const kind=offshore?'offshore':localShore?'coastal':inlandKind;
 const coast=localShore?clamp(coastMetres??half*.35,30,half-24):Infinity;
 const distantShore=!localShore&&coastMetres!==null&&coastMetres<=half*2.45&&(offshore||coastMetres>=half+12);
 const backgroundCoast=distantShore?(offshore?-Math.max(half+20,coastMetres):coastMetres):Infinity;
 const shoreNearby=localShore||distantShore;
 const harbour=localShore&&portNamed;
 const shoreType=offshore?'offshore':harbour?'harbour':localShore?'shoreline':distantShore?'distant':'inland';
 const northOffset=shoreNearby&&context.coastBearing!=null?context.coastBearing-90:0;
 const landscape=offshore?'marine':upland?(terrainClass==='mountainous'?'mountainous':terrainClass==='hills'?'hills':'woodland'):localShore?(harbour?'harbour':context.urbanClass==='metropolitan'?'metro-coast':context.urbanClass==='urban'?'city-coast':'coastal-town'):inlandKind==='urban'?(context.urbanClass==='metropolitan'?'metro':'city'):inlandKind==='regional'?'town':inlandKind==='residential'?'suburban':inlandKind;
 const metro=!['woodland','agricultural','rural','offshore','residential'].includes(kind)&&(context.urbanClass==='metropolitan'||landscape==='metro'||landscape==='metro-coast')&&!['early','postwar'].includes(context.era);
 const sea=kind==='offshore',angle=R()*Math.PI*2;
 const fall={x:sea?(R()-.5)*35:kind==='coastal'?(r.before_landfall===true?Math.min(half-15,coast+27):coast-12-R()*18):(R()-.5)*64,z:(R()-.5)*70};
 const P=rng(hash(r.id+'|route-v8')),morph=(r.morphology||'').toLowerCase(),count=Math.max(7,Math.min(22,Math.ceil(len/24)+3+Math.floor(P()*3)));
 const pattern=sea?'marine':kind==='coastal'?'shore':/burrow|parasite cluster/.test(morph)?'burrow':/agile|sensory|small|parasite/.test(morph)?'irregular':/heavy|colossal/.test(morph)?'broad':'curving';
 const turn=pattern==='irregular'||pattern==='burrow'?.88:pattern==='broad'?.30:.55,side=P()<.5?-1:1;
 const wet=sea||kind==='coastal'&&r.before_landfall===true;
 const minX=wet&&kind==='coastal'?coast+7:-half+10,maxX=kind==='coastal'&&!wet?coast-7:half-10;
 const minZ=-half+10,maxZ=half-10;
 const route=[{...fall,width:width*.96,energy:.94}];
 // Choose a broad illustrative course with room for movement rather than repeatedly clamping nodes at an edge.
 const room=a=>{const dx=Math.cos(a),dz=Math.sin(a);return Math.min(dx>0?(maxX-fall.x)/dx:dx<0?(minX-fall.x)/dx:Infinity,dz>0?(maxZ-fall.z)/dz:dz<0?(minZ-fall.z)/dz:Infinity);};
 let heading=angle,best=-Infinity;
 for(let k=0;k<24;k++){const a=angle+k*Math.PI/12,score=Math.min(room(a),len*.86)*(0.9+P()*.2);if(score>best){heading=a;best=score;}}
 let direction=heading,travel=0;
 for(let j=1;j<=count;j++){
  const last=route[route.length-1],step=Math.min(len-travel,len/count*(.84+P()*.32));if(step<.75)break;
  const bend=((P()-.5)*1.12+side*Math.sin(j*.95)*.45)*turn;
  // Limit cumulative rotation so the long route does not simply loop around its end.
  direction+=bend;let delta=Math.atan2(Math.sin(direction-heading),Math.cos(direction-heading));direction=heading+clamp(delta,-1.05,1.05);
  let next=null;
  for(const offset of [0,.45,-.45,.9,-.9,1.45,-1.45,2.05,-2.05,Math.PI]){
   const a=direction+offset,x=last.x+Math.cos(a)*step,z=last.z+Math.sin(a)*step;
   if(x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ){next={x,z};direction=a;break;}
  }
  if(!next){const x=clamp(last.x+Math.cos(direction)*step,minX,maxX),z=clamp(last.z+Math.sin(direction)*step,minZ,maxZ);if(Math.hypot(x-last.x,z-last.z)<1.5)break;next={x,z};}
  travel+=Math.hypot(next.x-last.x,next.z-last.z);
  route.push({...next,width:width*(.76+P()*.62),energy:(f>=.7?.68:.42)+P()*(f>=.7?.32:.58)});
 }
 if(route.length<2){route.push({x:clamp(fall.x-8,minX,maxX),z:clamp(fall.z+8,minZ,maxZ),width,energy:.6});}
 route.reverse();
 // Water-to-land emergence only where landfall is not ruled out by the archive.
 if(kind==='coastal'&&!wet&&P()<.48){const a=route[0];if(a.x>coast-65){route.unshift({x:Math.min(half-10,coast+22+P()*30),z:clamp(a.z+(P()-.5)*38,minZ,maxZ),width:width*.8,energy:.6},{x:coast,z:a.z,width:width*.9,energy:.7});}}
 const routeDistance=route.slice(1).reduce((n,b,i)=>n+Math.hypot(b.x-route[i].x,b.z-route[i].z),0);
 const endpointDistance=Math.hypot(route[0].x-fall.x,route[0].z-fall.z);
 const emergence={...route[0],id:'emergence',kind:'emergence',name:sea?'Initial detection area':'Kaiju emergence area',source:'Modelled initial detection / emergence position; exact route not recorded'};
 const wrecks=sea&&!historical&&r.direct_destruction_jpy_2038>=1000000&&/vessel|maritime/.test((r.infrastructure_summary||'').toLowerCase())&&r.fortitude>=4?Math.min(2,r.fortitude>=6&&P()>.5?2:1):0;
 const divisions=[...new Set((r.responding_divisions||[]).map(String))].filter(id=>DIV[id]);
 let units=divisions.map(id=>({name:'DIV '+id+' · '+DIV[id],source:'Recorded responding division'}));
 if(!units.length&&!historical){const org=(r.responding_organisations||[]).find(s=>/KDC|military|defen[cs]e|suppression/i.test(s));if(org)units=[{name:org,source:'Recorded response organisation; division unspecified'}];}
 const positions=units.map((u,i)=>{const a=angle+Math.PI*.45+(i/(Math.max(1,units.length)))*Math.PI*1.65;const radius=25+severity*40+R()*14;const x=clamp(fall.x+Math.cos(a)*radius,-half+12,half-12),z=clamp(fall.z+Math.sin(a)*radius,-half+12,half-12);
  const count=Math.round((8+f*34+severity*18+R()*10)/4)*4;
  return {...u,x:kind==='coastal'&&r.before_landfall!==true?Math.min(x,coast-12):x,z,count,id:'unit-'+i,kind:'personnel'};});
 const point={id:'epicentre',kind:'fall',x:fall.x,z:fall.z,name:r.outcome==='neutralised'?'Kaiju neutralisation area':'Evidence recovery location',source:'Illustrative position; exact coordinates not recorded',count:finite(r.neutralised_count)?r.neutralised_count:null};
 return {kind,half,coast,severity,route,width,fall,positions,point,emergence,pattern,wrecks,routeDistance,endpointDistance,observedTime,historical,sea,context,landscape,metro,shoreNearby,northOffset,terrainClass,coastMetres,backgroundCoast,harbour,shoreType,damage:severity>0,structuralDamage:!historical&&severity>=.18&&(r.direct_destruction_jpy_2038==null||r.direct_destruction_jpy_2038>=1000000||r.residential_damaged>0||r.residential_destroyed>0),collapsePossible:!historical&&severity>=.36&&(r.direct_destruction_jpy_2038==null||r.direct_destruction_jpy_2038>=100000000||r.residential_destroyed>0),seed:hash(r.id+'|architecture-v3')};
}
export function buildSite(T,r,context={}){
 const S=scenarioModel(r,context),R=rng(S.seed),{kind,half,coast,severity,route,width,fall}=S;
 const scene=new T.Scene(),sky=kind==='offshore'?0x7896a6:0x9aaebc;
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0008);
 const ambient=new T.HemisphereLight(0xdcecff,0x736b5d,1.55),sun=new T.DirectionalLight(0xffedcf,2.7);
 sun.position.set(-95,160,75);sun.castShadow=true;sun.shadow.camera.left=-half*1.6;sun.shadow.camera.right=half*1.6;sun.shadow.camera.top=half*1.6;sun.shadow.camera.bottom=-half*1.6;sun.shadow.camera.near=1;sun.shadow.camera.far=Math.max(550,half*4.2);sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00035;sun.shadow.normalBias=.08;scene.add(ambient,sun,sun.target);
 const objects=new T.Group(),damageLayer=new T.Group(),routeLayer=new T.Group(),markerLayer=new T.Group(),personnelLayer=new T.Group(),vehicleLayer=new T.Group(),recoveryLayer=new T.Group();scene.add(objects,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer);recoveryLayer.visible=false;
 const palette={asphalt:0x3e484e,street:0x43494c,concrete:0x879294,walk:0x969b97,curb:0xb4b8af,paint:0xd5dbd7,yellow:0xe1b64a,soil:0x766d57,grass:0x637b5b,grass2:0x829171,field:0x929565,water:0x3d778d,foam:0xa6c8ca,window:0x345362,glass:0x5e8596,frame:0xa4b0b2,steel:0x66777e,roof:0x485158,stone:0xaaa99f,ivory:0xd7d4c7,tan:0xb6a18b,brick:0x926f5d,dark:0x5a6c73,white:0xc4cbd0,rubble:0x79756d,broken:0x4e504e,burnt:0x4b4945,trunk:0x716453,leaf:0x4c6b51,leaf2:0x668260,red:0xba6747,blue:0x3f7287,orange:0xc38d47,shadow:0x666e6c,navy:0x3b5567,olive:0x4b5347,uniform:0x3c453d,vest:0x687263,helmet:0x454b43,boots:0x242a2d,visor:0x222f3a,tyre:0x25282b,light:0xe3dbad,amber:0xc3a144,kdcMarker:0x66def0,rail:0x9ca5a7,seal:0x545d61,gravel:0x7c8179,earth:0x6b705c,wood:0x625247,roofTile:0x454c50,rice:0x8caa6b,sand:0xc4b498,soilDark:0x63604d,conifer:0x3e5e4c,conifer2:0x55775c,wet:0x729f9d,kdcPawn:0x55bfc8,kdcEdge:0x254c55,kesPawn:0xe07532,kesEdge:0x78482d,kesIvory:0xf0e8d9,kesOrange:0xdc5918,kesCharcoal:0x313438,kesMarker:0xf0a052};
 const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,14),cone:new T.ConeGeometry(.707,1,9),tree:new T.IcosahedronGeometry(.5,1),rubble:new T.DodecahedronGeometry(.5,0),sphere:new T.SphereGeometry(.5,12,8)};
 const hullShape=new T.Shape();hullShape.moveTo(-.40,-.50);hullShape.lineTo(.40,-.50);hullShape.lineTo(.50,-.28);hullShape.lineTo(.48,.20);hullShape.lineTo(0,.50);hullShape.lineTo(-.48,.20);hullShape.lineTo(-.50,-.28);hullShape.closePath();G.hull=new T.ExtrudeGeometry(hullShape,{depth:1,bevelEnabled:true,bevelThickness:.045,bevelSize:.035,bevelSegments:1,steps:1,curveSegments:1}).rotateX(-Math.PI/2).translate(0,-.5,0);
 const roofShape=new T.Shape();roofShape.moveTo(-.5,-.5);roofShape.lineTo(.5,-.5);roofShape.lineTo(0,.5);roofShape.closePath();G.gable=new T.ExtrudeGeometry(roofShape,{depth:1,bevelEnabled:false,steps:1}).translate(0,0,-.5);
 const mats={},batches=new Map(),dummy=new T.Object3D(),counts={ok:0,hit:0,ruin:0},footprints=[],trees=[],members=[],vehicles=[],hitMeshes=[],recoveryMembers=[],recoveryVehicles=[],recoveryHitMeshes=[],formations=[];let batchLayer='environment',elevation=0;
 // Smooth, upright map-person silhouette: separate round head and gently tapered torso.
 const silhouette=new T.Shape();silhouette.moveTo(-.18,0);silhouette.bezierCurveTo(-.28,.05,-.34,.48,-.40,.68);silhouette.bezierCurveTo(-.66,.66,-.63,1.08,-.51,1.22);silhouette.bezierCurveTo(-.39,1.38,-.25,1.39,-.18,1.34);silhouette.quadraticCurveTo(0,1.24,.18,1.34);silhouette.bezierCurveTo(.25,1.39,.39,1.38,.51,1.22);silhouette.bezierCurveTo(.63,1.08,.66,.66,.40,.68);silhouette.bezierCurveTo(.34,.48,.28,.05,.18,0);silhouette.quadraticCurveTo(0,-.09,-.18,0);silhouette.closePath();
 G.pawn=new T.ExtrudeGeometry(silhouette,{depth:.28,bevelEnabled:true,bevelSize:.055,bevelThickness:.055,bevelSegments:2,curveSegments:7,steps:1}).translate(0,0,-.14);
 const mat=k=>mats[k]||(mats[k]=['kdcMarker','kesMarker'].includes(k)?new T.MeshBasicMaterial({color:palette[k]}):new T.MeshStandardMaterial({color:palette[k],roughness:k==='glass'?.28:k==='water'?.42:.87,metalness:k==='steel'?.34:k==='glass'?.14:0}));
 function part(g,k,x,y,z,w,h,d,ry=0,rz=0,rx=0){
  y+=elevation;
  if(!(w>0&&h>0&&d>0))return;const key=batchLayer+'|'+g+'|'+k;
  if(!batches.has(key))batches.set(key,{g,k,layer:batchLayer,items:[]});const a=batches.get(key).items;a.push([x,y,z,w,h,d,ry,rz,rx]);return a.length-1;
 }
 const box=(k,x,y,z,w,h,d,ry=0,rz=0,rx=0)=>part('box',k,x,y,z,w,h,d,ry,rz,rx);
 const cyl=(k,x,y,z,w,h,d=w,ry=0,rz=0)=>part('cyl',k,x,y,z,w,h,d,ry,rz);
 const flat=(k,x,z,w,d,y=.02,angle=0)=>box(k,x,y-.025+(elevation===0?heightAt(x,z):0),z,w,.05,d,angle);
 // Regional landform context; elevations and freshwater geometry are illustrative, not measured.
 const natural=['woodland','agricultural','rural'].includes(kind),mountain=S.terrainClass==='mountainous',hills=S.terrainClass==='hills',reliefTerrain=mountain||hills||kind==='woodland'||kind==='rural';
 const hillSeed=(S.seed%997)/997*6.283,W=rng(hash(r.id+'|freshwater-v1')),waterFeatures=[];
 const hint=((r.location||'')+' '+(r.environment||[]).join(' ')).toLowerCase(),lakeHint=/\blake\b|reservoir|lakeside/.test(hint),riverHint=/\briver\b|riverbank|floodplain|waterway/.test(hint);
 const freshwater=natural||(!S.sea&&kind!=='coastal'&&(lakeHint||riverHint));
 // Only regional land use / recorded water context determines which generic natural features appear.
 const riverOn=freshwater&&(kind==='agricultural'||riverHint||!lakeHint&&W()<(kind==='woodland'?.74:.62));
 const lakeOn=freshwater&&(lakeHint||(!riverOn&&W()<.75)||(kind==='agricultural'&&W()<.22));
 const side=W()<.5?-1:1,rx=side*half*(.34+W()*.18),amp=half*.11,riverWidth=kind==='agricultural'?8+W()*5:10+W()*8,phase=W()*6.283;
 const riverX=z=>rx+amp*Math.sin(z/(half*.65)+phase)+amp*.24*Math.sin(z/(half*.22)-phase);
 const lake={x:-side*half*.52,z:half*(.27+W()*.23),rx:half*(.14+W()*.06),rz:half*(.12+W()*.07)};
 function waterDistance(x,z){
  let d=Infinity;if(riverOn)d=Math.min(d,Math.abs(x-riverX(z))-riverWidth/2);
  if(lakeOn){const u=Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz);d=Math.min(d,(u-1)*Math.min(lake.rx,lake.rz));}return d;
 }
 const waterAt=(x,z,margin=0)=>waterDistance(x,z)<margin;
 const plotDry=(x,z,w,d,margin=1)=>[[-1,-1],[-1,0],[-1,1],[0,-1],[0,0],[0,1],[1,-1],[1,0],[1,1]].every(([i,j])=>!waterAt(x+i*w/2,z+j*d/2,margin));
 if(riverOn)waterFeatures.push({id:'river',name:kind==='agricultural'?'River / irrigation source':'River',x:riverX(0),z:0,description:'Illustrative regional freshwater course; exact river geometry not surveyed.'});
 if(lakeOn)waterFeatures.push({id:'lake',name:kind==='agricultural'?'Farm reservoir / pond':'Lake / inland water',x:lake.x,z:lake.z,description:'Illustrative freshwater basin; exact shoreline and depth are not recorded.'});
 // Smooth valley with multiple broad ridges, foothills and smaller surface features.
 const terrainAngle=hillSeed*.71,tc=Math.cos(terrainAngle),ts=Math.sin(terrainAngle);
 const ampLocal=mountain?Math.min(92,half*.58):hills?Math.min(45,half*.28):kind==='woodland'?Math.min(29,half*.19):kind==='rural'?9:kind==='agricultural'?1.1:0;
 const ampOuter=mountain?Math.min(225,half*1.3):hills?Math.min(105,half*.72):kind==='woodland'?Math.min(72,half*.48):kind==='rural'?22:kind==='agricultural'?4:0;
 const ridge=(v,c,w)=>Math.exp(-(((v-c)/w)**2));
 function heightAt(x,z){
  if(S.shoreType==='distant'&&!S.sea&&x>=S.backgroundCoast)return 0;
  if(!natural&&!freshwater)return 0;
  const u=(x-fall.x)*tc+(z-fall.z)*ts,v=-(x-fall.x)*ts+(z-fall.z)*tc;
  const a=Math.hypot(u,v),edge=clamp((a-half*.69)/(half*1.27),0,1);
  const valley=u-Math.sin(v/(half*.70)+hillSeed)*half*.095;
  const sideRidges=ridge(valley,half*.48,half*.23)*(.68+.32*Math.sin(v/(half*.62)+hillSeed)**2)+ridge(valley,-half*.57,half*.29)*(.65+.35*Math.cos(v/(half*.49)-hillSeed)**2);
  const roll=.5+.24*Math.sin(u*.025+hillSeed)+.17*Math.cos(v*.024-hillSeed)+.08*Math.sin((u+v)*.041);
  const outer=.33+.26*Math.sin(u/(half*.55)+hillSeed)**2+.23*Math.cos(v/(half*.61)-hillSeed)**2+.18*Math.sin((u-v)/(half*.39))**2;
  const relief=Math.max(0,ampLocal*(reliefTerrain?sideRidges*.79+roll*.21:roll)+ampOuter*edge*outer);
  let land=relief;
  if(S.shoreType==='distant'&&!S.sea)land*=clamp((S.backgroundCoast-x)/35,0,1);
  if(riverOn||lakeOn){const d=waterDistance(x,z),blend=clamp((d-1)/(kind==='agricultural'?7:25),0,1);return d<0?-.9-.4*Math.min(1,-d/5):land*blend;}
  return land;
 }
 const surfaceAt=(x,z)=>waterAt(x,z)?Math.max(.12,heightAt(x,z)):heightAt(x,z);

 function onGround(x,z,fn){const old=elevation;elevation=heightAt(x,z);try{return fn();}finally{elevation=old;}}
 const pick=a=>a[Math.floor(R()*a.length)];
 function trackImpact(x,z){let best=0;for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),dist=Math.hypot(x-a.x-dx*t,z-a.z-dz*t),w=a.width+(b.width-a.width)*t,energy=a.energy+(b.energy-a.energy)*t;best=Math.max(best,Math.max(0,1-dist/(w*2.25+4))*energy);}return best;}
 function impact(x,z){if(!S.damage||x>coast)return 0;const core=Math.hypot(x-fall.x,z-fall.z),noise=.88+R()*.36;return Math.max(trackImpact(x,z),Math.max(0,1-core/(width*2.8+3))*.94)*noise*Math.min(1,.25+severity*1.25);}
 function tree(x,z,s=1){if(waterAt(x,z,1.2*s))return;trees.push({x,z,r:.28*s});onGround(x,z,()=>{const pine=kind==='woodland'&&(mountain||R()<.55);cyl('trunk',x,s*1.6,z,.30*s,3.2*s);if(pine){for(let j=0;j<3;j++)part('cone',j===1?'conifer2':'conifer',x,s*(3.2+j*1.05),z,s*(3.5-j*.8),s*(3.1-j*.4),s*(3.5-j*.8),R()*6);}else{part('tree',pick(['leaf','leaf2']),x,s*3.55,z,3.8*s,4.4*s,3.8*s,R()*6);part('tree','leaf2',x+.7*s,s*3,z-.6*s,2.8*s,2.6*s,2.8*s);}});}
 function lamp(x,z){cyl('steel',x,2.2,z,.17,4.4);box('steel',x+.55,4.3,z,1.3,.12,.2);box('ivory',x+1.05,4.19,z,.45,.12,.32);}
 function car(x,z,ry=0){box(pick(['white','blue','tan','dark','red']),x,.66,z,1.75,1.0,3.8,ry);box('window',x,1.38,z,1.55,.52,1.9,ry);box('dark',x,.24,z,1.83,.38,3.1,ry);}
 function debris(x,z,w,d,n){for(let j=0;j<n;j++){const a=R()*6.283,rr=R()*.8+.2;part('rubble',pick(['rubble','stone','broken','burnt']),x+Math.cos(a)*w*rr,.2+R()*.26,z+Math.sin(a)*d*rr,.4+R()*1.7,.35+R()*.9,.4+R()*1.5,R()*6,.25*R());}}
 function facades(x,z,w,d,h,type){
  const floors=Math.max(1,Math.floor(h/3.1)),cols=Math.max(1,Math.floor(w/2.9)),sideCols=Math.max(1,Math.floor(d/3.1));
  if(type==='house'||type==='traditional'){for(const s of [-1,1]){box('window',x+s*w*.23,h*.57,z+d/2+.035,w*.21,h*.29,.09);box('frame',x+s*w*.23,h*.37,z+d/2+.08,w*.25,.11,.17);}box('dark',x,h*.25,z+d/2+.045,.95,h*.5,.10);return;}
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
  if(!plotDry(x,z,w,d,2))return;
  if(!reliefTerrain)return onGround(x,z,()=>buildingLevel(x,z,w,d,h,type));
  const corners=[heightAt(x,z)];for(const dx of [-1,1])for(const dz of [-1,1])corners.push(heightAt(x+dx*w/2,z+dz*d/2));
  const high=Math.max(...corners),low=Math.min(...corners);if(high-low>4.5)return;
  const old=elevation;elevation=high+.08;
  try{if(high-low>.18)box('stone',x,-(high-low+.22)/2,z,w*.98,high-low+.22,d*.98);return buildingLevel(x,z,w,d,h,type);}finally{elevation=old;}
 }
 function buildingLevel(x,z,w,d,h,type){
  const damage=impact(x,z),base=type==='traditional'?pick(['ivory','tan','wood','stone']):pick(['stone','ivory','tan','brick','white','concrete']);
  flat('shadow',x+1,z+.7,w+1.8,d+1.6,.16);footprints.push({x,z,w,d,h,baseY:elevation,type});
  if(S.collapsePossible&&damage>.60){counts.ruin++;const rem=.45+h*(.025+R()*.045);box('broken',x,rem/2,z,w*.83,rem,d*.84,0,(R()-.5)*.045);
   for(let j=0;j<6;j++){const xx=x+(R()-.5)*w*.82,zz=z+(R()-.5)*d*.82,hh=1+R()*Math.min(8,h*.40);box(base,xx,hh/2,zz,w*(.08+R()*.13),hh,.32+R()*.22,R()*3,(R()-.5)*.4);box('steel',xx,hh*.54,zz,.14,hh*1.2,.14,R()*3,(R()-.5)*.42);}
   for(let q=0;q<7;q++){const xx=x+(R()-.5)*w,zz=z+(R()-.5)*d;box(pick(['concrete','stone','broken']),xx,.42+R()*1.1,zz,w*(.14+R()*.25),.24+R()*.32,d*(.13+R()*.24),R()*6,(R()-.5)*.75,(R()-.5)*.58);}
   debris(x,z,w*.85,d*.85,16+Math.floor(severity*24));return;}
  if(S.structuralDamage&&damage>.27){counts.hit++;let hh=h*(.38+R()*.37);box(base,x,hh/2,z,w,hh,d);box('broken',x,hh+.07,z,w*.88,.14,d*.93);
   const rem=h-hh;box(base,x-w*.26,hh+rem*.34,z-d*.18,w*.43,rem*.68,d*.53,0,(R()-.5)*.045);
   facades(x,z,w,d,hh,type);for(let q=0;q<4;q++){let y=hh+q*Math.min(2.8,rem/5);box('concrete',x+w*.12,y,z+d*.18,w*.58,.22,d*.62,0,(R()-.5)*.14);for(const xx of [-.15,.37])box('steel',x+w*xx,hh+rem*.34,z+d*.40,.24,rem*.68,.24,0,(R()-.5)*.12);}debris(x,z,w*.78,d*.78,10+Math.floor(severity*13));return;}
  counts.ok++;box(base,x,h/2,z,w,h,d);
  facades(x,z,w,d,h,type);
  if(type==='traditional'){
   const roof=pick(['roofTile','seal','roof']);part('gable',roof,x,h+1.02,z,w*1.18,2.15,d*1.18);box(roof,x,h+.17,z,w*1.23,.18,d*1.21);
   for(const a of [-1,1]){box('wood',x+a*w*.40,h*.5,z+d*.5+.09,.16,h,.15);box('wood',x+a*w*.18,h*.5,z+d*.5+.10,.10,h*.9,.12);box('wood',x+a*w*.5,h*.32,z,.12,.18,d*.93);}
   box('wood',x,.28,z+d*.5+.56,w*.84,.16,1.08);box('roofTile',x,h*.73,z+d*.5+.46,w*.88,.16,1.13,0,0,-.12);box('wood',x,h*.50,z+d*.5+.10,w*.93,.16,.16);
   for(let j=0;j<7;j++)box('roofTile',x-w*.55+j*w*1.1/6,h+.27,z+d*.59,.085,.11,.18);
  }else if(type==='house'){part('gable',pick(['roof','seal','brick']),x,h+.83,z,w*1.1,1.75,d*1.09,R()<.4?Math.PI/2:0);box('stone',x+w*.27,h+1.4,z-d*.12,.5,1.4,.5);box('ivory',x,h*.37,z+d*.5+.28,w*.65,.16,.6);for(const side of [-1,1]){box('frame',x+side*w*.5,h*.65,z,.16,.12,d*.86);box('window',x+side*(w*.5+.05),h*.66,z,.1,h*.22,d*.48);}}
  else if(type==='warehouse'){
   const roofType=Math.floor(R()*4);if(roofType===0)part('gable','roof',x,h+1,z,w*1.07,2,d*1.06);else if(roofType===1){for(let q=0;q<3;q++){part('gable','roof',x-w/3+q*w/3,h+.65,z,w/3*1.045,1.35,d*1.04);box('glass',x-w/3+q*w/3,h+.58,z,w*.11,.22,d*.85,0,.38);}}else{box('roof',x,h+.18,z,w*1.04,.36,d*1.04);for(let q=0;q<2+roofType;q++)box('glass',x-w*.35+q*w*.7/(roofType+1),h+.43,z,w*.075,.20,d*.65);}
   for(let q=0;q<Math.floor(d/1.9);q++){box('frame',x+w/2+.06,h*.53,z-d*.44+q*1.9,.12,h*.91,.07);box('frame',x-w/2-.06,h*.53,z-d*.44+q*1.9,.12,h*.91,.07);}
   box('dark',x,h*.18,z+d/2+.16,w*.94,.24,.32);box('steel',x+w*.28,h+1.05,z-d*.25,w*.15,.85,d*.17);box('concrete',x,h*.5,z+d/2+.32,w*.91,.16,.8);
  }
  else {box(type==='tower'?'dark':'roof',x,h+.15,z,w*1.025,.3,d*1.025);box('steel',x+w*.15,h+.65,z-d*.12,w*.32,1.2,d*.33);
   if(type==='tower'){const variant=R();box('frame',x,h+1,z,w*.71,1.8,d*.66);if(variant<.38){box('glass',x-w*.15,h*.52,z+d*.5+.14,w*.15,h*.92,.25);box('steel',x,h+3,z,.22,3,.22);}else if(variant<.72){box('concrete',x,h+1.8,z,w*.53,3.3,d*.62);box('glass',x,h+3.55,z,w*.46,.2,d*.54);}else{for(let j=0;j<3;j++)box('frame',x-w*.39+j*w*.39,h*.52,z+d*.5+.16,.18,h*.94,.22);}}
   if(type==='apartment')box('ivory',x,h+.56,z+d*.35,w,.85,.22);}
 }
 // Location-informed architecture and landscape. Only regional source data are used.
 const ground=kind==='offshore'?'water':natural?'grass2':'earth';
 if(natural||freshwater){
  // Actual indexed 3D terrain, with finer triangles in the browsable district and coarser distant mountains.
  const extent=half*2.6,inner=half*1.08,axis=[],innerN=Math.ceil(inner/3.5),outerN=Math.max(16,Math.ceil((extent-inner)/11));
  for(let i=outerN;i>0;i--)axis.push(-inner-(extent-inner)*i/outerN);
  for(let i=-innerN;i<=innerN;i++)axis.push(inner*i/innerN);
  for(let i=1;i<=outerN;i++)axis.push(inner+(extent-inner)*i/outerN);
  const n=axis.length,pos=new Float32Array(n*n*3),col=new Float32Array(n*n*3),indices=[],colour=new T.Color();
  const low=new T.Color(0x708a64),dark=new T.Color(0x425f46),rock=new T.Color(0x8d8f83),bank=new T.Color(0x98947c);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=axis[i],z=axis[j],y=heightAt(x,z),k=(j*n+i)*3;pos[k]=x;pos[k+1]=y-.045;pos[k+2]=z;
   const texture=clamp(.48+.20*Math.sin(x*.09+hillSeed)+.19*Math.cos(z*.075-hillSeed)+.10*Math.sin((x-z)*.17),0,1);
   const slope=Math.hypot(heightAt(x+2,z)-y,heightAt(x,z+2)-y)/2;
   colour.copy(dark).lerp(low,texture);
   if(reliefTerrain)colour.lerp(rock,clamp((slope-.29)*1.0+(y-ampLocal*.9)/Math.max(40,ampOuter)*.36,0,.68));
   if(waterDistance(x,z)<3)colour.lerp(bank,.88);col[k]=colour.r;col[k+1]=colour.g;col[k+2]=colour.b;
   if(i<n-1&&j<n-1){const a=j*n+i;indices.push(a,a+n,a+1,a+1,a+n,a+n+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const terrain=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));terrain.name=reliefTerrain?'3D hills / mountain terrain mesh':'3D land surface mesh';terrain.receiveShadow=true;terrain.castShadow=reliefTerrain;objects.add(terrain);
 }else flat(ground,0,0,half*5.2,half*5.2,-.045);
 // Water sits in a carved channel or basin, with a visible bank transition.
 const waterMat=new T.MeshStandardMaterial({color:0x4d8292,roughness:.38,metalness:.08,side:T.DoubleSide});
 if(riverOn){const pos=[],indices=[],start=-half*2.55,end=half*2.55,steps=Math.ceil((end-start)/3.5);
  for(let i=0;i<=steps;i++){const z=start+(end-start)*i/steps,x=riverX(z),w=riverWidth/2;
   pos.push(x-w,.11,z,x+w,.11,z);if(i<steps){const j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();const m=new T.Mesh(g,waterMat);m.name='Illustrative freshwater river';m.receiveShadow=true;objects.add(m);
  for(let i=0;i<Math.ceil(half/2);i++){const z=(W()-.5)*half*4,x=riverX(z)+(W()-.5)*riverWidth*.72;box('foam',x,.125,z,1+W()*2,.015,.09,W()*.4);}
 }
 if(lakeOn){const g=new T.CircleGeometry(1,80);g.rotateX(-Math.PI/2);g.scale(lake.rx,1,lake.rz);const m=new T.Mesh(g,waterMat);m.position.set(lake.x,.12,lake.z);m.name='Illustrative freshwater basin';m.receiveShadow=true;objects.add(m);}

 const built=kind==='urban'||kind==='industrial'||kind==='coastal'||kind==='residential'||kind==='regional';
 const harbour=S.harbour;
 if(built&&!freshwater)flat('gravel',(Math.min(coast,half)-half)/2,0,Math.min(coast,half)+half,half*2,.021);
 if(kind==='coastal'||kind==='offshore'){
  const min=kind==='offshore'?-half*3:coast;flat('water',(min+half*3)/2,0,half*3-min,half*6,0);
  for(let i=0;i<90;i++){let x=min+R()*(half*2-min),z=(R()-.5)*half*4;flat('foam',x,z,2+R()*12,.12+R()*.2,.023,(R()-.5)*.25);}
  if(kind==='coastal'&&!harbour){flat('sand',coast-4,0,8,half*4,.045);for(let j=0;j<30;j++){let z=-half*2+j*half*4/30;flat('foam',coast+R()*2,z,.40+R()*.5,9+R()*6,.075);}}
 }else if(S.shoreNearby){
  // Only render distant water at a distance that fits the backdrop's actual scale.
  const edge=S.backgroundCoast;if(finite(edge)){flat('sand',edge-4,0,9,half*5,.025);flat('water',(edge+half*3)/2,0,Math.max(0,half*3-edge),half*6,.035);}
 }
 if(S.sea&&S.shoreNearby){const edge=S.backgroundCoast;flat('earth',edge-half,0,half*2,half*5,.06);flat('sand',edge-3,0,7,half*5,.08);for(let j=0;j<16;j++)tree(edge-15-R()*25,-half*2+j*half/4,1+R()*.4);}
 const oldEra=context.era==='early'||context.era==='postwar',metro=S.metro&&!oldEra;
 const village=kind==='coastal'&&!harbour&&(S.landscape==='coastal-town'||oldEra);
 const P=kind==='industrial'||harbour?39:metro?28:kind==='residential'?31:village?44:kind==='regional'?44:35,road=metro?9:kind==='industrial'||harbour?8:village?5.2:kind==='regional'?6.2:7;
 const makeLines=()=>{const a=[-half+4];while(a[a.length-1]+P*.85<half-5)a.push(a[a.length-1]+P*(.77+R()*.46));if(half-a[a.length-1]>P*.57)a.push(half-3);return a;};
 let xLines=[],zLines=[];
 if(built){
  xLines=makeLines();zLines=makeLines();
  for(const x of xLines){if(x>=coast-8)continue;flat('asphalt',x,0,road,half*2,.06);flat('walk',x-road*.65,0,1.7,half*2,.12);flat('walk',x+road*.65,0,1.7,half*2,.12);
   for(let z=-half+5;z<half;z+=10){flat('paint',x,z,.14,3.8,.095);if(zLines.every(a=>Math.abs(a-z)>5))lamp(x+road*.63,z);}}
  for(const z of zLines){const east=Math.min(coast-(kind==='coastal'?8:0),half);flat('asphalt',(east-half)/2,z,east+half,road,.07);for(let u=-half+5;u<east;u+=10)flat('paint',u,z,3.8,.14,.095);
   for(const x of xLines){if(x>=east-4)continue;for(let j=0;j<4;j++)flat('paint',x-2.8+j*1.8,z+road*.64,.65,2.2,.13);}}
  for(let i=1;i<xLines.length;i++)for(let j=1;j<zLines.length;j++){
   const x=(xLines[i]+xLines[i-1])/2,z=(zLines[j]+zLines[j-1])/2,bw=xLines[i]-xLines[i-1]-road-4,bd=zLines[j]-zLines[j-1]-road-4;if(bw<7||bd<7||x+bw/2>=coast-7)continue;
   const park=R()<(metro?.055:village?(oldEra?.53:.31):kind==='regional'?.30:kind==='residential'?.21:.09);
   if(park){flat('grass',x,z,bw,bd,.14);for(let q=0;q<(metro?3:6);q++)tree(x+(R()-.5)*bw*.76,z+(R()-.5)*bd*.76,.75+R()*.5);flat('walk',x,z,1.8,bd,.15);continue;}
   const factory=kind==='industrial'||harbour&&R()<.77;
   if(factory){
    const variant=R();if(variant<.25&&bw>18&&bd>17){building(x-bw*.23,z-bd*.20,bw*.40,bd*.44,5+R()*9,'apartment');building(x+bw*.22,z+bd*.20,bw*.45,bd*.45,4+R()*5,'warehouse');}
    else{building(x,z,bw*(.57+R()*.35),bd*(.60+R()*.30),4+R()*8,'warehouse');if(bw>18&&R()<.35){cyl('steel',x-bw*.43,2.0,z-bd*.36,3,4);cyl('roof',x-bw*.43,4.15,z-bd*.36,3.1,.3);}}
   }else if(metro||kind==='urban'){
    const centre=metro&&R()<.72,commercial=/commercial|railway|mixed-use|service corridor/.test((r.location||'').toLowerCase());
    if(centre&&bw>10&&bd>10){
     const h=oldEra?8+R()*12:metro?18+Math.pow(R(),1.55)*(commercial?65:43):10+R()*24;
     building(x,z,bw*(.65+R()*.25),bd*(.65+R()*.25),h,commercial||R()<.55?'tower':'apartment');
    }else if(bw>15&&bd>14){
     for(const side of [-1,1])building(x+side*bw*.25,z,bw*.39,bd*.72,oldEra?5+R()*5:6+R()*(metro?20:11),R()<.5?'apartment':'house');
    }else building(x,z,bw*.78,bd*.78,oldEra?4+R()*6:7+R()*14,'apartment');
   }else{
    const n=village&&oldEra?1:bw>17&&bd>16?2:1;for(let a=0;a<n;a++)for(let b=0;b<n;b++){const dx=(a-(n-1)/2)*bw/n,dz=(b-(n-1)/2)*bd/n;if(kind==='regional'&&R()<.22){tree(x+dx,z+dz,.8+R()*.5);continue;}
     const traditional=oldEra||kind==='regional'||S.landscape==='coastal-town'||R()<.34;const ww=village&&oldEra?6+R()*5:bw/n*(.67+R()*.12),dd=village&&oldEra?6+R()*4:bd/n*(.63+R()*.17);building(x+dx,z+dz,ww,dd,traditional?3.2+R()*2.8:4+R()*4,traditional?'traditional':'house');}
   }
   if(R()<.27)car(xLines[i]-road*.25,z,0);
  }
  // Background urban fabric continues beyond the main site, rather than ending at a blank grid.
  if(metro||kind==='urban'){for(let i=0;i<38;i++){const a=R()*6.283,d=half*(1.05+R()*.9),x=Math.cos(a)*d,z=Math.sin(a)*d;if(x>coast-12||S.shoreNearby&&kind!=='coastal'&&x>S.backgroundCoast-12)continue;const h=metro?12+R()*48:5+R()*17,w=9+R()*16,dd=9+R()*18;box(pick(['concrete','stone','dark','ivory']),x,h/2,z,w,h,dd);box('roof',x,h+.2,z,w*1.025,.4,dd*1.025);}}
 }
 // Drape lane surfaces onto the same terrain heights used by the ground mesh.
 let lanePositions=[],laneIndices=[];
 function terrainPatch(k,x,z,w,d,y,a){
  const c=Math.cos(a),sn=Math.sin(a),ix=lanePositions.length/3;
  for(let j=0;j<=2;j++)for(let i=0;i<=2;i++){const dx=(i/2-.5)*w,dz=(j/2-.5)*d,xx=x+dx*c+dz*sn,zz=z-dx*sn+dz*c;lanePositions.push(xx,surfaceAt(xx,zz)+y,zz);}
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){const q=ix+j*3+i;laneIndices.push(q,q+3,q+1,q+1,q+3,q+4);}
 }
 if(natural){
  // Segmented winding lanes follow the generated relief; vegetation clusters leave clearings.
  const roadZ=x=>Math.sin(x*.018+hillSeed)*7,roadX=z=>Math.sin(z*.020+hillSeed*.7)*6;
  for(let t=-half;t<half;t+=5){let z=roadZ(t),x=roadX(t),w=kind==='woodland'?3.4:4.4;const bridge=(xx,zz,bw,bd,a)=>{if(waterAt(xx,zz,3)){box('concrete',xx,.48,zz,bw,.40,bd,a);box('street',xx,.70,zz,bw,.05,bd,a);}else terrainPatch('street',xx,zz,bw,bd,.14,a);};bridge(t,z,5.3,w,Math.atan2(-(roadZ(t+5)-z),5));bridge(x,t,w,5.3,Math.atan2(roadX(t+5)-x,5));}
  const cells=Math.max(3,Math.floor(half/36));
  for(let i=-cells;i<cells;i++)for(let j=-cells;j<cells;j++){
   const x=i*36+18+(R()-.5)*7,z=j*36+18+(R()-.5)*7;
   if(kind==='agricultural'){
    if(Math.abs(x-roadX(z))<9||Math.abs(z-roadZ(x))<9)continue;
    const ww=22+R()*7,dd=21+R()*8;if(!plotDry(x,z,ww,dd,2))continue;flat(pick(['rice','field','soil','grass2']),x,z,ww,dd,.10);for(let k=0;k<9;k++)flat('soilDark',x-ww*.43+k*ww*.86/8,z,.22,dd*.93,.15);if(R()<.27){flat('wet',x,z,ww*.85,dd*.85,.115);for(const a of [-1,1])flat('soilDark',x+a*ww*.46,z,ww*.07,dd,.19);}
    if(R()<.23)building(x+ww*.40,z-dd*.35,6+R()*4,6+R()*3,3.5+R()*2,'traditional');
   }else{
    const house=kind==='rural'&&R()<.46||kind==='woodland'&&R()<.045;
    if(house&&Math.abs(x-roadX(z))>9&&Math.abs(z-roadZ(x))>9)building(x,z,6+R()*5,6+R()*4,3.5+R()*2,'traditional');
    const density=kind==='woodland'?12:5;
    for(let k=0;k<density;k++){const a=x+(R()-.5)*30,b=z+(R()-.5)*30;if(Math.abs(a-roadX(b))<3.8||Math.abs(b-roadZ(a))<3.8||Math.hypot(a-fall.x,b-fall.z)<6||footprints.some(f=>Math.abs(a-f.x)<f.w/2+1&&Math.abs(b-f.z)<f.d/2+1))continue;if(impact(a,b)<.48)tree(a,b,.75+R()*.9);else onGround(a,b,()=>debris(a,b,2,2,2));}
   }
  }
  for(let i=0;i<(kind==='woodland'?170:55);i++){const a=R()*6.283,d=half*(1.02+R()*1.1),x=Math.cos(a)*d,z=Math.sin(a)*d;tree(x,z,.8+R()*1.1);}
 }
 if(lanePositions.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lanePositions,3));g.setIndex(laneIndices);g.computeVertexNormals();const lanes=new T.Mesh(g,mat('street'));lanes.name='Terrain-following countryside roads';lanes.receiveShadow=true;objects.add(lanes);}
 if(kind==='coastal'&&harbour){box('concrete',coast-2,.35,0,4,.7,half*2);for(let i=0;i<3;i++){const z=-64+i*55;box('concrete',coast+9,.3,z,18,.6,8);for(const dx of [3,15])for(const dz of [-3,3])cyl('steel',coast+dx,.9,z+dz,.65,1.8);}}
 // Damage geometry: visibly broken streets and rubble, not a uniform colour filter.
 if(S.damage&&!S.sea){const major=S.structuralDamage;for(let i=0;i<route.length-1;i++){const a=route[i],b=route[i+1];for(let j=0;j<(major?Math.min(24,8+Math.round(width*.35)):2);j++){const t=R(),localWidth=a.width+(b.width-a.width)*t,x=a.x+(b.x-a.x)*t+(R()-.5)*localWidth,z=a.z+(b.z-a.z)*t+(R()-.5)*localWidth;if(x>coast||waterAt(x,z,1))continue;flat('burnt',x,z,major?1+R()*width*.60:.30+R()*.75,major?.6+R()*4:.18+R()*.4,.23,R()*6.28);if(major&&R()<.75)onGround(x,z,()=>debris(x,z,2+severity*3,2+severity*3,2+Math.floor(severity*5)));}}}
 // Illustrative response assets share the incident seed but are independent of architecture.
 const Q=rng(hash(r.id+'|response-v4')),reserved=[],occupied=[];
 const openGround=(x,z,margin=.7)=>Math.abs(x)<half-4&&Math.abs(z)<half-4&&x<coast-(kind==='coastal'?8:3)&&!waterAt(x,z,margin+1)&&!footprints.some(b=>Math.abs(x-b.x)<b.w/2+margin&&Math.abs(z-b.z)<b.d/2+margin)&&!trees.some(t=>Math.hypot(x-t.x,z-t.z)<t.r+margin);
 const free=(x,z,margin=1.1)=>openGround(x,z,margin)&&!reserved.some(b=>Math.hypot(x-b.x,z-b.z)<b.rad+margin)&&!occupied.some(b=>Math.hypot(x-b.x,z-b.z)<margin);
 function locate(x,z,margin,max=half*2){if(free(x,z,margin))return {x,z};for(let rad=2;rad<=max;rad+=2){const steps=Math.max(16,Math.ceil(rad*1.9));for(let j=0;j<steps;j++){const a=(j+.25)*Math.PI*2/steps,xx=x+Math.cos(a)*rad,zz=z+Math.sin(a)*rad;if(free(xx,zz,margin))return{x:xx,z:zz};}}return null;}
 // A single low-poly asset is assembled from beveled and curved reusable primitives.
 // These are visual props only; no real equipment specifications or tactical simulation.
 function local(x,y,z,yaw){const c=Math.cos(yaw),q=Math.sin(yaw);return(g,k,lx,ly,lz,w,h,d,ry=0,rz=0,rx=0)=>part(g,k,x+lx*c+lz*q,y+ly,z-lx*q+lz*c,w,h,d,yaw+ry,rz,rx);}
 function truck(x,z,yaw,transport){
  const l=local(x,heightAt(x,z),z,yaw),L=transport?7.3:5.7;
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
  vehicles.push({kind:transport?'Transport truck':'Armoured truck',x,z,y:heightAt(x,z),yaw});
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
 // Visual grouping only: small symbolic squads distributed around the fictional scene.
 // The arrangements are illustrative and do not represent real deployment practices.
 const allGround=[];
 function reserveFormation(p,shape,yaw,nearBuilding=false){
  const c=Math.cos(yaw),sn=Math.sin(yaw);
  const slots=(x,z)=>shape.map(a=>({...a,x:x+a.lx*c+a.lz*sn,z:z-a.lx*sn+a.lz*c}));
  function accept(x,z){const list=slots(x,z);for(const a of list){if(!openGround(a.x,a.z,a.margin)||allGround.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<b.margin+a.margin+.18))return null;}return list;}
  function wallDistance(x,z){let d=Infinity;for(const b of footprints)d=Math.min(d,Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2)));return d;}
  let fallback=null;
  // Find open display space near each group’s illustrative target. Prefer varied surroundings.
  for(let rad=0;rad<=half*2;rad+=2){const steps=Math.max(1,Math.ceil(rad*1.6));
   for(let j=0;j<steps;j++){const a=(j+.5)*Math.PI*2/steps,x=p.x+rad*Math.cos(a),z=p.z+rad*Math.sin(a),list=accept(x,z);if(!list)continue;
    const q={x,z,slots:list,yaw};if(!fallback)fallback=q;
    if(!nearBuilding||wallDistance(x,z)<7)return q;
   }if(fallback&&rad>=12)return fallback;
  }
  return fallback;
 }
 function placeRank(p,q,groupIndex=null){
  formations.push({unitId:p.id,yaw:q.yaw,x:q.x,z:q.z,groupIndex,slots:q.slots.map(a=>({...a}))});
  for(const a of q.slots){allGround.push(a);if(a.kind==='vehicle'){batchLayer='vehicles';truck(a.x,a.z,q.yaw,a.index!==0);vehicles[vehicles.length-1].unitId=p.id;}else{batchLayer='personnel';member(p,a.index,a.x,a.z,heightAt(a.x,a.z)+.08,q.yaw);members[members.length-1].unit=p.name+' · modelled squad '+(groupIndex+1);}}
 }
 function groundRank(p){
  const groups=Math.ceil(p.count/4),base=Math.floor(p.count/groups),extra=p.count%groups;
  const unitIndex=S.positions.indexOf(p),phase=(S.seed%360)*Math.PI/180+unitIndex*.63;
  let index=0,first=null;
  for(let g=0;g<groups;g++){
   const count=base+(g<extra?1:0),angle=phase+g*Math.PI*2/groups;
   const distance=22+severity*16+(unitIndex%3)*8+(g%2)*6;
   const target={x:clamp(fall.x+Math.cos(angle)*distance,-half+9,Math.min(half-9,coast-12)),z:clamp(fall.z+Math.sin(angle)*distance,-half+9,half-9)};
   const files=count===3?3:2,rows=Math.ceil(count/files),shape=[];
   for(let j=0;j<count;j++)shape.push({kind:'member',index:index++,lx:(j%files-(Math.min(files,count)-1)/2)*1.55,lz:(Math.floor(j/files)-(rows-1)/2)*1.6,margin:.62,row:Math.floor(j/files),col:j%files});
   const yaw=Math.round((angle+Math.PI/2)/(Math.PI/2))*Math.PI/2;
   const q=reserveFormation(target,shape,yaw,g%3===1&&footprints.length>0)||reserveFormation(target,shape,yaw+Math.PI/2);
   if(!q)throw Error('No open squad display surface: '+r.id);
   placeRank(p,q,g);if(!first)first=q;
  }
  p.x=first.x;p.z=first.z;p.yaw=first.yaw;p.squadCount=groups;
  if(r.training&&p.id==='unit-0'){const available=members.filter(m=>m.unitId===p.id);for(let j=0;j<r.training.members.length;j++){const m=available[j];if(m){m.name=r.training.members[j].name;m.unit=r.training.squad;m.source='Named recruit in optional post-enlistment example; position modelled';}}const trainer=available[r.training.members.length];if(trainer){trainer.name=r.training.trainer;trainer.unit='Training · supervising instructor';trainer.source='Supervising instructor in optional field report; position modelled';}}
  const num=2+(p.count>=40?1:0),shape=Array.from({length:num},(_,j)=>({kind:'vehicle',index:j,lx:0,lz:(j-(num-1)/2)*9.4,margin:4.0}));
  const target={x:clamp(first.x+Math.cos(phase+.7)*11,-half+8,Math.min(half-8,coast-12)),z:clamp(first.z+Math.sin(phase+.7)*11,-half+8,half-8)};
  let q=reserveFormation(target,shape,first.yaw)||reserveFormation(target,shape,first.yaw+Math.PI/2);
  if(!q){const row=shape.map((a,i)=>({...a,lx:(i-(num-1)/2)*8.5,lz:0}));q=reserveFormation(target,row,first.yaw);}
  if(q)placeRank(p,q);else for(let j=0;j<num;j++){const one={...shape[j],lx:0,lz:0};const a=reserveFormation(target,[one],first.yaw);if(a)placeRank(p,a);}
 }
 // Maritime groups are displayed aboard aligned vessels. No personnel stand on water.
 const maritimeOnly=kind==='offshore'||kind==='coastal'&&r.before_landfall===true;
 const waterFree=(x,z)=>Math.abs(z)<half-12&&Math.abs(x)<half-5&&(kind!=='coastal'||x>coast+6)&&!vehicles.some(v=>/boat|Maritime/.test(v.kind)&&Math.abs(x-v.x)<9&&Math.abs(z-v.z)<25);
 function navalSlot(x,z){if(waterFree(x,z))return{x,z};for(let rad=4;rad<=half*2;rad+=4)for(let i=0;i<16;i++){const a=i*Math.PI/8,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a);if(waterFree(xx,zz))return{x:xx,z:zz};}return null;}
 const shipCount=S.positions.length;
 for(const [i,p] of S.positions.entries()){
  if(maritimeOnly){
   const columns=kind==='coastal'?(coast>65?1:2):3,col=i%columns,row=Math.floor(i/columns),rows=Math.ceil(shipCount/columns),x=kind==='coastal'?Math.min(half-10,coast+16+col*21): (col-(Math.min(columns,shipCount)-1)/2)*22,z=clamp(fall.z+(row-(rows-1)/2)*30,-half+22,half-22),yaw=0;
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
  for(let j=0;j<aerialCount;j++){const x=clamp(fall.x-30-j*20,-half+15,half-15),z=clamp(fall.z+30,-half+15,half-15);helicopter(x,Math.max(32,Math.max(heightAt(x,z),heightAt(x-8,z),heightAt(x+8,z),heightAt(x,z-8),heightAt(x,z+8))+26)+j*2,z,0);}
 }
 // Post-clearance civilian phase, based on the archive's recorded recovery authority.
 // A missing authority must not be silently replaced by KES.
 const authority=r.recovery_authority||null,isKES=!!authority&&/Kaid[oō]|\bKES\b/i.test(authority),recovery={available:!!authority&&!S.historical&&r.outcome==='neutralised',authority,isKES,members:recoveryMembers,vehicles:recoveryVehicles,point:null};
 if(recovery.available){
  const workerCount=4+Math.round(severity*4)*2;
  const p={id:'recovery',kind:'recovery',name:isKES?'KES · recovery team':authority,source:'Recorded recovery authority; illustrative post-clearance workforce',count:workerCount,isKES};
  batchLayer='recovery';
  function recoveryTruck(x,z,yaw,containment){
   const l=local(x,heightAt(x,z),z,yaw),L=containment?7.8:5.4;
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
   recoveryVehicles.push({kind:containment?'Sealed biological transport':severity>.35?'Recovery support / lifting vehicle':'Recovery support vehicle',x,z,y:heightAt(x,z),yaw});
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
   const l=local(q.x,heightAt(q.x,q.z)+.06,q.z,0),scale=1+severity*2;
   // Sealed biological material and portable barriers, not a graphic carcass.
   l('box','kesCharcoal',0,.10,0,scale*2.5,.12,scale*1.8);l('box','kesIvory',0,.68*scale,0,scale*2.1,scale*1.15,scale*1.25);l('box','kesOrange',0,1.27*scale,0,scale*2.18,.13,scale*1.31);
   for(const side of [-1,1]){l('box','kesOrange',side*scale*1.10,.68*scale,0,.1,scale*.42,scale*1.30);l('box','steel',0,.22,side*scale*.78,scale*2.25,.16,.15);}
   const used=[{x:q.x,z:q.z,rad:scale*1.4}];
   const available=(x,z,m)=>clear(x,z,m)&&!used.some(a=>Math.hypot(x-a.x,z-a.z)<m+a.rad);
   function reserve(x,z,m){for(let rad=0;rad<=half*2;rad+=2)for(let i=0;i<32;i++){const a=i*Math.PI/16,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a);if(available(xx,zz,m)){used.push({x:xx,z:zz,rad:m});return{x:xx,z:zz};}}return null;}
   for(let j=0;j<2+(severity>.6?1:0);j++){const a=reserve(q.x+10+j*8,q.z+6,4.2);if(a)recoveryTruck(a.x,a.z,0,j===0);}
   for(let j=0;j<workerCount;j++){const a=reserve(q.x+Math.cos(j*2.4)*5,q.z+Math.sin(j*2.4)*5,.60);if(!a)throw Error('No recovery worker surface: '+r.id);member(p,j,a.x,a.z,heightAt(a.x,a.z)+.08,0,true);}
   // Orange containment cordon, removable with the recovery layer.
   for(const dx of [-3.5,3.5])for(const dz of [-3.5,3.5]){if(clear(q.x+dx,q.z+dz,.25)){onGround(q.x+dx,q.z+dz,()=>{cyl('kesOrange',q.x+dx,.55,q.z+dz,.16,1.1);box('kesIvory',q.x+dx,1.12,q.z+dz,.24,.18,.24);});}}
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
 const ring=(x,z,radius,color,opacity=.85,y=.23)=>{
  const g=new T.RingGeometry(Math.max(.1,radius-.35),radius,64);g.rotateX(-Math.PI/2);const a=g.attributes.position;
  for(let i=0;i<a.count;i++)a.setY(i,surfaceAt(x+a.getX(i),z+a.getZ(i))+y);g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false}));m.position.set(x,0,z);return m;
 };
 if(S.damage){const zone=new T.Group();for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z;
  const L=Math.hypot(dx,dz)||1,n=Math.max(1,Math.ceil(L/3)),p=[],ix=[],factor=S.structuralDamage?1.7:.375;
  for(let j=0;j<=n;j++){const t=j/n,w=(a.width+(b.width-a.width)*t)*factor;for(let k=0;k<=4;k++){const v=(k/2-1)*w,x=a.x+dx*t-dz/L*v,z=a.z+dz*t+dx/L*v;p.push(x,surfaceAt(x,z)+.28,z);}if(j<n)for(let k=0;k<4;k++){const q=j*5+k;ix.push(q,q+5,q+1,q+1,q+5,q+6);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const area=new T.Mesh(g,new T.MeshBasicMaterial({color:0xed704f,transparent:true,opacity:(S.structuralDamage?.22:.12)*(a.energy+b.energy)/2,side:T.DoubleSide,depthWrite:false}));zone.add(area);}
  zone.add(ring(fall.x,fall.z,Math.max(1.8,width*1.35),0xff8c5f,.85));if(S.structuralDamage&&width>12)zone.add(ring(fall.x,fall.z,width*2.2,0xff8c5f,.36));damageLayer.add(zone);
 }
 // Separate route overlay: visible in minor incidents even if there is no structural damage.
 // Draw a translucent underlay plus an arrowed dashed route on top of geometry for analytical readability.
 if(!S.historical){
  const pts=[];for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3));for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;pts.push(new T.Vector3(x,.55+surfaceAt(x,z),z));}}const path=new T.BufferGeometry().setFromPoints(pts),line=new T.Line(path,new T.LineDashedMaterial({color:0xffb05a,dashSize:2.2,gapSize:1.4,transparent:true,opacity:.95,depthTest:false,depthWrite:false}));
  line.computeLineDistances();line.renderOrder=7;routeLayer.add(line);
  for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<.01)continue;
   const angle=Math.atan2(dx,dz),arrowShape=new T.Shape();arrowShape.moveTo(-.8,-.8);arrowShape.lineTo(0,1.15);arrowShape.lineTo(.8,-.8);arrowShape.lineTo(0,-.25);arrowShape.closePath();
   const arrow=new T.Mesh(new T.ShapeGeometry(arrowShape),new T.MeshBasicMaterial({color:0xffc075,side:T.DoubleSide,transparent:true,opacity:.92,depthTest:false,depthWrite:false}));arrow.rotation.set(-Math.PI/2,0,Math.PI+angle);arrow.position.set(a.x+dx*.55,.65+surfaceAt(a.x+dx*.55,a.z+dz*.55),a.z+dz*.55);arrow.renderOrder=8;routeLayer.add(arrow);
  }
 }
 // Occasional partly submerged wreck silhouettes, explicitly modelled and not an archived sinking.
 const wreckMarkers=[];
 if(S.wrecks){
  const used=[];
  for(let j=0;j<S.wrecks;j++){
   const a=route[Math.min(route.length-1,Math.floor((j+1)*route.length/(S.wrecks+1)))];let q=null;
   for(let k=0;k<40;k++){const t=k*Math.PI*.38,dist=5+k*.55,x=clamp(a.x+Math.cos(t)*dist,-half+15,half-15),z=clamp(a.z+Math.sin(t)*dist,-half+15,half-15);if(!vehicles.some(v=>Math.hypot(v.x-x,v.z-z)<20)&&!used.some(v=>Math.hypot(v.x-x,v.z-z)<17)){q={x,z};break;}}
   if(!q)continue;used.push(q);
   const yaw=Math.atan2(fall.x-route[0].x,fall.z-route[0].z)+j*.8,group=new T.Group(),material=new T.MeshStandardMaterial({color:0x364953,roughness:.95}),deckMat=new T.MeshStandardMaterial({color:0x666b66,roughness:1});
   const hull=new T.Mesh(G.hull,material);hull.scale.set(5.6,1.5,16);hull.position.y=-.27;group.add(hull);
   const deck=new T.Mesh(G.box,deckMat);deck.scale.set(3.6,.45,7.2);deck.position.set(0,.66,-1.4);group.add(deck);
   const cabin=new T.Mesh(G.box,material);cabin.scale.set(2.6,1.25,3.4);cabin.position.set(.45,1.18,-2.2);group.add(cabin);
   group.rotation.set(.13,yaw,.42+j*.18);group.position.set(q.x,-.33,q.z);damageLayer.add(group);
   const outline=ring(q.x,q.z,9,0xe6ad83,.65,.16);damageLayer.add(outline);
   wreckMarkers.push({...q,id:'wreck-'+j,kind:'wreck',name:'Modelled submerged vessel',source:'Illustrative maritime damage only; vessel loss / sinking not established by the public record'});
  }
 }
 const markers=[S.point,...(!S.historical?[S.emergence]:[]),...wreckMarkers,...S.positions,...(recovery.point?[recovery.point]:[])];
 for(const p of markers){
  const color=p.kind==='fall'?0xffb74d:p.kind==='emergence'?0xf2e6a2:p.kind==='wreck'?0xe6ad83:p.kind==='recovery'?0xf0a052:0x65d0e8,y=(p.deckY||surfaceAt(p.x,p.z))+(p.kind==='fall'?2.8:2.4);
  // Group labels summarize the individual modelled members; each member has a selectable footprint.
  const group=new T.Group();(p.kind==='recovery'?recoveryLayer:p.kind==='emergence'?routeLayer:p.kind==='wreck'?damageLayer:markerLayer).add(group);p.object=group;const outline=ring(p.x,p.z,p.kind==='fall'?Math.max(2.5,Math.min(5.5,width*.65)):3.1,color,.93,.32+(p.deckY||0));if(p.kind==='fall'){outline.material.depthTest=false;outline.renderOrder=9;}group.add(outline);
  const stem=new T.Mesh(new T.CylinderGeometry(.10,.10,p.kind==='fall'?2.8:2.4,8),new T.MeshBasicMaterial({color,transparent:true,opacity:.8}));stem.position.set(p.x,(p.deckY||surfaceAt(p.x,p.z))+(p.kind==='fall'?1.4:1.2),p.z);group.add(stem);
  const pin=new T.Mesh(new T.OctahedronGeometry(p.kind==='fall'?.75:.52),new T.MeshBasicMaterial({color}));pin.position.set(p.x,y,p.z);group.add(pin);
  p.anchor=new T.Vector3(p.x,y+1.4,p.z);
 }
 const framePoints=[];
 function extent(x,z,w,d,h=0,y=0){for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2]){framePoints.push([x+dx,y,z+dz]);if(h>0)framePoints.push([x+dx,y+h,z+dz]);}}
 if(!S.sea){extent(0,0,half*2,half*2);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)framePoints.push([i*half/2,heightAt(i*half/2,j*half/2),j*half/2]);}
 for(const b of footprints)extent(b.x,b.z,b.w+1,b.d+1,b.h+3,b.baseY||0);
 for(const p of route)extent(p.x,p.z,Math.max(4,width*2.2),Math.max(4,width*2.2));
 for(const p of vehicles){const aircraft=p.kind==='KDC helicopter',water=/boat|Maritime/.test(p.kind);extent(p.x,p.z,aircraft?16:water?24:9,aircraft?16:water?24:9,aircraft?5:water?6:3,Math.max(0,p.y-(aircraft?2:0)));}
 for(const p of markers)extent(p.x,p.z,4,4,5,p.deckY||surfaceAt(p.x,p.z));
 if(!framePoints.length)extent(0,0,half,half);
 const xs=framePoints.map(p=>p[0]),zs=framePoints.map(p=>p[2]),center=[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2];
 const heights=[];for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)heights.push(heightAt(i*half/5,j*half/5));
 const reliefRange=Math.max(...heights)-Math.min(...heights);
 let streetStart=null;if(natural){const z=clamp(fall.z+28,-half+12,half-12);for(let i=0;i<=24;i++){const zz=clamp(z+(i%2===0?1:-1)*Math.ceil(i/2)*4,-half+12,half-12),xx=Math.sin(zz*.020+hillSeed*.7)*6;if(!waterAt(xx,zz,3)){streetStart=[xx,zz];break;}}}
 return {...S,reliefRange,streetStart,wreckCount:wreckMarkers.length,heightAt,waterAt,waterFeatures,xLines,zLines,scene,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer,recovery,recoveryHitMeshes,formations,markers,members,vehicles,hitMeshes,framePoints,frameCenter:center,epi:[fall.x,fall.z],counts,maxD:S.sea?100:140,half,footprints,ambient,sun,sky,drawBatches:batches.size};
}

// Keep the orbit distance unchanged; steep terrain can constrain its viewing angle.
export function terrainOrbit(site,tx,tz,theta,phi,dist){
 const y=site.heightAt(tx,tz)+2,position=p=>[tx+dist*Math.sin(p)*Math.sin(theta),y+dist*Math.cos(p),tz+dist*Math.sin(p)*Math.cos(theta)];
 let pos=position(phi);if(!(site.reliefRange>8))return {position:pos,target:[tx,y,tz]};
 for(let i=0;i<18;i++){
  let clear=true;for(let j=1;j<=12;j++){const t=j/12,x=tx+(pos[0]-tx)*t,z=tz+(pos[2]-tz)*t,cy=y+(pos[1]-y)*t;if(cy<site.heightAt(x,z)+1.2){clear=false;break;}}
  if(clear)break;phi=Math.max(.025,phi-.085);pos=position(phi);
 }
 return {position:pos,target:[tx,y,tz]};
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
