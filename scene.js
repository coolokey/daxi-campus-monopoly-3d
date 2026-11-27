import { campus, sites } from './campus.js';

export const cast = [
  {name:'小樹', team:'青隊', color:'#298c69', tone:0xffca9a, hair:0x392a27, accent:0xffdb56, style:'gardener', role:'農場達人'},
  {name:'阿躍', team:'橙隊', color:'#df7549', tone:0xe8a476, hair:0x38262b, accent:0xffbb56, style:'runner', role:'操場健將'},
  {name:'小墨', team:'藍隊', color:'#456dbc', tone:0xffc6a2, hair:0x22263d, accent:0x9ae2e8, style:'reader', role:'圖書探員'},
  {name:'米露', team:'莓隊', color:'#a7508b', tone:0xffc29e, hair:0x502a37, accent:0xffa9bd, style:'artist', role:'美術好手'},
];

const THREE = window.THREE;
const S = .119;
const routes = [
  [[-36,80],[-36,76],[-53,76],[-53,58]],
  [[-53,58],[-53,35],[-44,35],[-44,3]],
  [[-44,3],[-30,-8],[-29,-66]],
  [[-29,-66],[-25,-66],[-25,-58],[-14,-58],[-14,-52],[-7,-52],[-7,-38]],
  [[-7,-38],[-7,-15.5],[31,-15.5],[52,-13.6]],
  [[52,-13.6],[52,14.5]], [[52,14.5],[52,54.5]],
  [[52,54.5],[52,79],[-15,79],[-13,69],[-13,52],[-15,47]],
  [[-15,47],[-28,47],[-28,73],[-36,73],[-36,80]],
];
const baseColors = [0xffc45d,0xa57db8,0x50a877,0x5eac5e,0x318fb1,0x8b79b6,0x48a9a5,0xcc8a55,0xc68b55];
const roofTypes = new Set(['admin-front','health-bld','grade8-front','grade9-back','grade8-mid']);
const materialCache = new Map();
const geometry = {
  box: new THREE.BoxGeometry(1,1,1),
  ball: new THREE.SphereGeometry(1,22,14),
  cylinder: new THREE.CylinderGeometry(1,1,1,18),
  leaf: new THREE.IcosahedronGeometry(1,1),
};
function material(color) {
  if (!materialCache.has(color)) materialCache.set(color,new THREE.MeshStandardMaterial({color:new THREE.Color(color).convertSRGBToLinear(), roughness:.77}));
  return materialCache.get(color);
}
function mesh(parent, shape, color, x, y, z, sx, sy, sz) {
  const item = new THREE.Mesh(geometry[shape],material(color));
  item.position.set(x,y,z); item.scale.set(sx,sy,sz); parent.add(item);
  return item;
}
const box = (parent,color,x,y,z,w,h,d) => mesh(parent,'box',color,x,y,z,w,h,d);
const ball = (parent,color,x,y,z,w,h=w,d=w) => mesh(parent,'ball',color,x,y,z,w,h,d);
const point = ([x,z]) => new THREE.Vector3(x*S,0,z*S);
const position = (x,z) => ({x:x*S,z:z*S});
function flatRect(parent, bounds, color, y=.01, depth=.03) {
  const {x0,x1,z0,z1} = bounds;
  return box(parent,color,(x0+x1)*S/2,y,(z0+z1)*S/2,(x1-x0)*S,depth,(z1-z0)*S);
}
function surface(parent, pts, color, y) {
  const shape = new THREE.Shape();
  pts.forEach(([x,z],i)=>shape[i?'lineTo':'moveTo'](x*S,-z*S));
  const object = new THREE.Mesh(new THREE.ShapeGeometry(shape),material(color));
  object.rotation.x=-Math.PI/2; object.position.y=y; parent.add(object);
}
function beam(parent,a,b,w,color,h=.08,y=.05) {
  const segment = box(parent,color,(a.x+b.x)/2,y,(a.z+b.z)/2,w,h,Math.hypot(b.x-a.x,b.z-a.z));
  segment.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
}
function roof(parent,x,z,w,d,y,color) {
  const shape = new THREE.Shape();
  shape.moveTo(-.5,0);shape.lineTo(.5,0);shape.lineTo(0,1);shape.closePath();
  const data = new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
  data.translate(0,0,-.5);
  const object=new THREE.Mesh(data,material(color));
  object.position.set(x,y,z);
  const alongX=w>=d;
  object.scale.set(alongX?d:w,.52,alongX?w:d);
  if(alongX) object.rotation.y=Math.PI/2;
  parent.add(object);
}
function building(parent,b) {
  const color=campus.colors[b.id];
  const area=r=>(r.x1-r.x0)*(r.z1-r.z0);
  const primary=b.footprints.reduce((largest,r)=>area(r)>area(largest)?r:largest);
  for (const r of b.footprints) {
    const x=(r.x0+r.x1)*S/2,z=(r.z0+r.z1)*S/2,w=(r.x1-r.x0)*S*.95,d=(r.z1-r.z0)*S*.95;
    const height=.46*b.floors+.23;
    box(parent,0x90a78a,x,.015,z,w+.18,.06,d+.18);
    box(parent,0xffefdb,x,height/2+.04,z,w,height,d);
    box(parent,color,x,.12,z,w+.05,.16,d+.05);
    for(let floor=0;floor<b.floors;floor++){
      const y=.32+floor*.46;
      const faceX=Math.min(6,Math.floor(w/.48)),faceZ=Math.min(6,Math.floor(d/.48));
      for(let n=0;n<faceX;n++) for(const sign of [-1,1]) {
        box(parent,0x568b9b,x+w*((n+.5)/faceX-.5),y,z+sign*(d/2+.007),Math.min(.36,w/faceX*.72),.22,.025);
      }
      for(let n=0;n<faceZ;n++) for(const sign of [-1,1]) {
        box(parent,0x568b9b,x+sign*(w/2+.007),y,z+d*((n+.5)/faceZ-.5),.025,.22,Math.min(.36,d/faceZ*.72));
      }
    }
    box(parent,color,x,height+.075,z,w+.07,.13,d+.07);
    if(roofTypes.has(b.id)&&r===primary) roof(parent,x,z,w+.07,d+.07,height+.134,color);
    if(b.id==='gym-bld'&&w>2&&d>2) {
      for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(parent,0x375a73,x+(j-1.5)*w*.18,height+.17,z+(i-1)*d*.2,w*.145,.055,d*.15);
    }
  }
}
function athletics(parent) {
  const {x,z,halfStraight:h,outerRadius,innerRadius}=campus.track;
  const capsule=(r)=>{
    const p=[];
    for(let j=0;j<=24;j++){const a=-Math.PI/2+j*Math.PI/24;p.push([x+h+r*Math.cos(a),z+r*Math.sin(a)]);}
    for(let j=0;j<=24;j++){const a=Math.PI/2+j*Math.PI/24;p.push([x-h+r*Math.cos(a),z+r*Math.sin(a)]);}
    return p;
  };
  surface(parent,capsule(outerRadius),0xc7775d,.026);
  for (let i=1;i<=5;i++){
    const r=outerRadius-(outerRadius-innerRadius)*i/6;
    surface(parent,capsule(r+.15),0xffe9ca,.026+i*.003);
    surface(parent,capsule(r),0xc7775d,.027+i*.003);
  }
  surface(parent,capsule(innerRadius),0x9bbb67,.049);
  for(const r of [...campus.courts,...campus.outerCourts])flatRect(parent,r,0x87a994,.06);
}
function sportsCourts(parent) {
  const c=campus.basketball;
  const x=c.center.x*S, w=c.width*S,d=c.depth*S;
  for(const offset of c.offsets){
    const z=(c.center.z+offset)*S;
    box(parent,0x75a4aa,x,.036,z,w,.032,d);
    beam(parent,{x,z:z-d/2},{x,z:z+d/2},.034,0xfff8dc,.01,.06);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.2,.22,26),material(0xfff8dc));
    ring.rotation.x=-Math.PI/2;ring.position.set(x,.06,z);parent.add(ring);
    for(const side of [-1,1]){
      const post=x+side*w*.46;
      box(parent,0xe9e0d2,post,.33,z,.06,.62,.07);
      box(parent,0xfbf7e4,post,.65,z,.07,.24,.41);
    }
  }
}
function landscape(parent) {
  const outline=campus.outline;
  surface(parent,outline,0xaac884,.007);
  for(const road of campus.roads)flatRect(parent,road,0xd4cbb1,.021,.028);
  athletics(parent);sportsCourts(parent);
  campus.buildings.forEach(item=>building(parent,item));
  const farm=campus.farm;
  flatRect(parent,farm,0xd5b180,.025);
  for(let i=0;i<8;i++)for(const oz of [3,12]){
    const x=(farm.x0+6+i*9.4)*S,z=(farm.z0+oz)*S;
    box(parent,0x966c4e,x,.057,z,.88,.11,.36);
    for(let j=0;j<5;j++)ball(parent,j%2?0x69a047:0x8eb64f,x+(j-2)*.15,.17,z,.078,.115,.082);
  }
  const pond=campus.pond;
  mesh(parent,'cylinder',0x75bdd3,pond.x*S,.039,pond.z*S,pond.radius*S,.08,pond.radius*S);
  for(let j=0;j<5;j++){
    const a=j*2.4; ball(parent,0x7fae69,(pond.x+Math.cos(a)*5)*S,.096,(pond.z+Math.sin(a)*5)*S,.12,.019,.16);
  }
  const pavilion=position(-18,-66);
  mesh(parent,'cylinder',0xcfb28e,pavilion.x,.095,pavilion.z,.57,.18,.57);
  for(let j=0;j<6;j++) {
    const a=j*Math.PI/3;
    mesh(parent,'cylinder',0xb54e36,pavilion.x+.43*Math.cos(a),.51,pavilion.z+.43*Math.sin(a),.055,.8,.055);
  }
  const canopy=new THREE.Mesh(new THREE.ConeGeometry(.68,.53,6),material(0xb35e42));
  canopy.position.set(pavilion.x,1.12,pavilion.z);parent.add(canopy);
  const gate=position(campus.gate.x,campus.gate.z);
  for(const side of [-1,1]){
    box(parent,0xf1e4c6,gate.x+side*.62,.54,gate.z,.28,1.1,.38);
    ball(parent,0xdab655,gate.x+side*.62,1.16,gate.z,.14);
  }
  for(let index=0;index<outline.length-1;index++){
    const here=outline[index],next=outline[index+1];
    beam(parent,point(here),point(next),.13,0xc4ad8d,.36,.18);
    beam(parent,point(here),point(next),.17,0x9d7760,.045,.375);
  }
  const trees = [
    ...Array.from({length:22},(_,i)=>[-122+i*10,-77, .79+i%4*.11]),
    ...Array.from({length:10},(_,i)=>[-147, -52+i*8, .8+i%3*.17]),
    ...Array.from({length:7},(_,i)=>[-46+i*8,94,.67+i%3*.14]),
    [-39,48,1.25],[-32,41,1],[-62,33,.8],[-70,31,1.15],[-53,20,.85],[-23,60,.9],
    [40,33,1],[40,42,.75],[41,51,.95],[79,58,1],[85,56,1.2],[97,47,.88],[34,-60,1.1],
    [39,-48,.8],[43,-56,1.2],[-18,-51,.82],[-129,-56,1.2],[-134,21,.82],[-99,25,.92],
  ];
  for(const [x,z,size] of trees){
    const a=x*S,b=z*S;
    mesh(parent,'cylinder',0x946648,a,.35*size,b,.073*size,.7*size,.073*size);
    for(const [ox,oy,oz,tint] of [[0,.7,0,0x6da05a],[-.13,.86,.02,0x94ba66],[.18,.79,-.13,0x83af5b]]) {
      mesh(parent,'leaf',tint,a+ox*size,oy*size,b+oz*size,.3*size,.34*size,.3*size);
    }
  }
}
function drawRoute(parent) {
  const pucks=[];
  for (const route of routes) {
    for(let i=1;i<route.length;i++){
      const a=point(route[i-1]), b=point(route[i]);
      beam(parent,a,b,.7,0xf8dfac,.07,.086);
      beam(parent,a,b,.47,0x547469,.014,.13);
      const length=a.distanceTo(b),angle=Math.atan2(b.x-a.x,b.z-a.z);
      for(let n=.66;n<length-.30;n+=.68){
        const at=a.clone().lerp(b,n/length);
        const dash=box(parent,0xe9e4c3,at.x,.143,at.z,.055,.01,.19);
        dash.rotation.y=angle;
      }
    }
  }
  routes.forEach((route,i)=>{
    const at=point(route[0]);
    mesh(parent,'cylinder',0x3d6250,at.x,.12,at.z,.68,.23,.68);
    const top=mesh(parent,'cylinder',baseColors[i],at.x,.25,at.z,.64,.13,.64);
    const badge=mesh(parent,'cylinder',0xfff2cf,at.x,.32,at.z,.49,.019,.49);
    pucks.push({top,badge});
    const card=document.createElement('canvas');card.width=128;card.height=128;
    const c=card.getContext('2d');
    c.font='900 91px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#254b44';
    c.fillText(String(i+1),64,68);
    const texture=new THREE.CanvasTexture(card);
    const disc=new THREE.Mesh(new THREE.PlaneGeometry(.88,.88),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
    disc.rotation.x=-Math.PI/2;disc.position.set(at.x,.334,at.z);parent.add(disc);
  });
  return pucks;
}

function figure(person) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const colors={shirt:person.color,skin:person.tone,hair:person.hair,accent:person.accent,shoe:0x293e42};
  const {shirt,skin,hair,accent,shoe}=colors;
  const feet=[],hands=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(.163*side,.35,0);body.add(leg);feet.push(leg);
    ball(leg,0x354f65,0,-.09,0,.128,.22,.125);ball(leg,shoe,0,-.26,.07,.154,.093,.20);
    ball(leg,0xf9f0dc,0,-.3,.09,.151,.046,.185);
    const arm=new THREE.Group();arm.position.set(side*.282,.75,.005);arm.rotation.z=side*.22;body.add(arm);hands.push(arm);
    ball(arm,shirt,side*.035,-.082,0,.119,.18,.13);
    ball(arm,skin,side*.065,-.217,.025,.103,.112,.105);
  }
  ball(body,shirt,0,.60,0,.305,.355,.225);
  ball(body,accent,0,.772,.176,.166,.087,.061);
  ball(body,0xfff6df,0,.581,.209,.061,.074,.027);
  ball(body,accent,0,.66,-.168,.286,.26,.125);
  ball(body,skin,0,1.192,.023,.448,.43,.383);
  ball(body,hair,0,1.295,-.045,.461,.36,.378);
  ball(body,skin,0,1.161,.185,.4,.338,.27);
  for(const side of [-1,1]) {
    ball(body,skin,side*.411,1.17,.065,.078,.10,.062);
    ball(body,0x452f38,side*.146,1.223,.419,.091,.119,.044);
    ball(body,person.style==='artist'?0xa94779:0x315a71,side*.146,1.203,.456,.059,.076,.014);
    ball(body,0xfffded,side*.146-.024,1.258,.464,.028,.032,.010);
    ball(body,0xf09185,side*.256,1.124,.410,.092,.033,.020);
    const brow=ball(body,hair,side*.146,1.366,.406,.082,.021,.021);brow.rotation.z=.08*side;
  }
  ball(body,0xad5e53,0,1.062,.425,.068,.027,.015);
  ball(body,0xffeddb,0,1.074,.433,.037,.010,.008);
  for(const [x,y,angle] of [[-.238,1.442,-.42],[-.08,1.485,-.3],[.087,1.495,.37],[.243,1.445,.54]]){
    const bang=ball(body,hair,x,y,.27,.147,.148,.12);bang.rotation.z=angle;
  }
  if(person.style==='gardener') {
    const hat=ball(body,0x609560,-.045,1.595,-.004,.427,.172,.354);hat.rotation.z=-.11;
    ball(body,0x9cc873,-.01,1.565,.235,.393,.049,.245);
    const sprout=ball(body,0xa9d875,.13,1.766,-.015,.12,.039,.07);sprout.rotation.z=.56;
    const leaf=ball(body,0x75b66c,-.024,1.758,0,.09,.036,.055);leaf.rotation.z=-.66;
  }
  if(person.style==='runner') {
    ball(body,0xf8c561,0,1.451,.077,.465,.058,.343);
    ball(body,0xffe4a0,.115,1.462,.379,.088,.063,.031);
    ball(body,0x78472f,.283,1.56,.04,.151,.181,.173);
  }
  if(person.style==='reader') {
    for(const side of [-1,1]) {
      const rim=new THREE.Mesh(new THREE.TorusGeometry(.115,.02,9,24),material(0x334b6c));
      rim.position.set(side*.146,1.22,.472);body.add(rim);
    }
    box(body,0x334b6c,0,1.236,.47,.066,.025,.025);
    const book=box(body,0xa0d8e0,.268,.56,.228,.17,.25,.062);book.rotation.z=.17;
  }
  if(person.style==='artist') {
    const cap=ball(body,0xcb6791,-.11,1.579,.012,.423,.142,.342);cap.rotation.z=.22;
    ball(body,0xcb6791,-.20,1.709,.02,.07,.064,.07);
    ball(body,hair,.372,1.392,-.128,.157,.166,.145);
    ball(body,accent,.416,1.42,.018,.107,.047,.047);
  }
  const shadow=mesh(root,'cylinder',0x49695e,0,.005,0,.38,.021,.27);
  shadow.material=new THREE.MeshBasicMaterial({color:0x314d3d,transparent:true,opacity:.22});
  return {root,body,feet,hands};
}

export function createBoard(container, selectSite) {
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xdcebd2);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.55));
  const camera=new THREE.OrthographicCamera(-16,16,11,-11,.1,180);
  const sun=new THREE.DirectionalLight(0xfff3e7,1.08);sun.position.set(-13,25,9);
  scene.add(sun,new THREE.HemisphereLight(0xf6fbff,0x778e78,.61));
  const fill=new THREE.DirectionalLight(0xd2ebff,.22);fill.position.set(16,8,-12);scene.add(fill);
  const terrain=new THREE.Group();scene.add(terrain);
  box(terrain,0xb0c995,-2,-.24,2,38,.42,29);
  landscape(terrain);const pucks=drawRoute(terrain);
  const avatars=cast.map(figure);
  avatars.forEach(({root})=>{root.visible=false;scene.add(root)});
  const portraitScene=new THREE.Scene();portraitScene.background=new THREE.Color(0xe2edcf);
  const portraitSun=sun.clone();portraitSun.position.set(-3,5,5);portraitScene.add(portraitSun,new THREE.HemisphereLight(0xfffaf3,0x8997a0,.66));
  const portraitCamera=new THREE.OrthographicCamera(-1,1,1,-1,.1,24);
  portraitCamera.position.set(2.05,2.35,6);portraitCamera.lookAt(0,.9,0);
  renderer.setSize(160,160,false);
  const portraits=cast.map(person=>{
    const piece=figure(person);
    portraitScene.add(piece.root);renderer.render(portraitScene,portraitCamera);
    const url=renderer.domElement.toDataURL('image/png');portraitScene.remove(piece.root);
    return url;
  });
  container.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','立體大溪校園棋盤');
  const labels=sites.map((site,index)=>{
    const marker=document.createElement('button');marker.className='map-label';
    marker.type='button';marker.textContent=String(index+1).padStart(2,'0')+' '+site.title;marker.addEventListener('click',()=>selectSite(index));container.append(marker);return marker;
  });
  const currentTarget=new THREE.Vector3(-2.6,0,.7), desiredTarget=currentTarget.clone();
  const facing=new THREE.Vector3(9,26,24);
  let width=1,height=1,zoom=1,targetZoom=1,focusView=false,snapshot=null,motion=null,raf=0;
  const horizontal=(index,i,count)=>{
    const at=point(routes[index][0]);
    if(count===2)at.x+=(i-.5)*.84;
    if(count>2){
      at.x+=(i%2-.5)*.84;
      at.z+=(Math.floor(i/2)-.5)*.76;
    }
    at.y=.34;return at;
  };
  function draw(now) {
    raf=0;
    if(!width||!height)return;
    if(motion) {
      const t=Math.min(1,(now-motion.start)/motion.duration);
      const distance=t*motion.length;
      let idx=1;
      while(idx<motion.stops.length-1&&motion.cumulative[idx]<distance)idx++;
      const a=motion.stops[idx-1],b=motion.stops[idx];
      const local=(distance-motion.cumulative[idx-1])/(motion.cumulative[idx]-motion.cumulative[idx-1]||1);
      const actor=avatars[motion.player];
      actor.root.position.copy(a).lerp(b,local);
      actor.root.position.y+=Math.abs(Math.sin(t*Math.PI*4))*.18;
      actor.root.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
      actor.feet.forEach((leg,i)=>leg.rotation.x=Math.sin(t*25+i*Math.PI)*.54);
      actor.hands.forEach((arm,i)=>arm.rotation.x=-Math.sin(t*25+i*Math.PI)*.42);
      if(focusView)desiredTarget.copy(actor.root.position).setY(0);
      if(t>=1) {
        actor.feet.concat(actor.hands).forEach(limb=>limb.rotation.x=0);
        const done=motion.done;motion=null;done();
      }
    }
    zoom+=(targetZoom-zoom)*.18;currentTarget.lerp(desiredTarget,.18);
    const aspect=width/height, half=Math.max(10.2,17.9/aspect)/zoom;
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.position.copy(currentTarget).add(facing);camera.lookAt(currentTarget);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    renderer.render(scene,camera);
    labels.forEach((marker,i)=>{
      const p=point(routes[i][0]);p.y=.23;p.z+=.58;p.project(camera);
      const offscreen=Math.abs(p.x)>1||Math.abs(p.y)>1;
      marker.hidden=offscreen;
      const offset=width<450?(i===1?-14:i===8?14:0):0;
      marker.style.left='calc('+((p.x+1)/2*100)+'% + '+offset+'px)';
      marker.style.top=((1-p.y)/2*100)+'%';
    });
    if(motion||Math.abs(targetZoom-zoom)>.003||currentTarget.distanceTo(desiredTarget)>.015)wake();
  }
  function wake(){if(!raf)raf=requestAnimationFrame(draw);}
  function resize(){
    width=container.clientWidth;height=container.clientHeight;
    if(width&&height)renderer.setSize(width,height,false);
    wake();
  }
  new ResizeObserver(resize).observe(container);resize();
  function sync(game) {
    snapshot=game;
    avatars.forEach((actor,i)=>{
      actor.root.visible=i<(game?.players.length??cast.length);
      actor.root.scale.setScalar(i===game?.turn?1.13:1);
      const position=game?.players[i]?.position??i*2;
      const same=(game?.players??[]).map((p,k)=>p.position===position?k:-1).filter(k=>k>=0);
      if(motion?.player!==i){actor.root.position.copy(horizontal(position,Math.max(0,same.indexOf(i)),Math.max(1,same.length)));actor.root.rotation.y=.23;}
    });
    pucks.forEach(({top,badge},i)=>{
      const owner=game?.owners[i];top.material=material(owner==null?baseColors[i]:cast[owner].color);
      const active=game?.players[game.turn]?.position===i;
      badge.material=material(active?0xffd568:0xfff2cf);
      labels[i].classList.toggle('active',active);
    });
    if(focusView&&!motion&&game)desiredTarget.copy(point(routes[game.players[game.turn].position][0]));
    wake();
  }
  function move(player,start,done) {
    const stops=routes[start].map(point);
    stops.forEach(p=>p.y=.34);
    stops[0].copy(avatars[player].root.position);
    const cumulative=[0];
    for(let j=1;j<stops.length;j++) cumulative.push(cumulative[j-1]+stops[j].distanceTo(stops[j-1]));
    motion={player,stops,cumulative,length:cumulative.at(-1),start:performance.now(),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:330,done};
    wake();
  }
  function setView(close) {
    focusView=close;
    targetZoom=close?2.52:1;
    if(close)desiredTarget.copy(point(routes[snapshot?.players[snapshot.turn].position??0][0]));
    else desiredTarget.set(-2.6,0,.7);
    wake();
  }
  return {portraits,sync,move,setView};
}
