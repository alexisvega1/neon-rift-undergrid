// Optional Forgeworks camera. Nothing in this module owns gameplay or a clock.
import * as T from '../../../lib/three.module.min.js';
import {headingForward, headingToYaw} from './shift.mjs';

const X = [-72, -24, 24, 72], Z = [-48, 0, 48];
const plots = [-96, -48, 0, 48, 96].flatMap(x => [-72, -24, 24, 72].map(z => ({x,z})));
const tau = 2 * Math.PI;

function painted(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'));
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Bake road furniture, mottled rain sheen and broad static shadows in one pass.
function asphalt(rand) {
  return painted(2048, 1536, c => {
    c.scale(2048/192, 1536/144);
    c.translate(96,72);
    const rect = (x,z,w,h,color) => {
      c.fillStyle = color;
      c.fillRect(x-w/2,z-h/2,w,h);
    };
    rect(0,0,192,144,'#515967');
    for(let i=0;i<43000;i++){
      const light=rand()>.4;
      rect(rand()*192-96,rand()*144-72,rand()*.48,.12,light?'#ffffff12':'#24253f33');
    }
    for(const {x,z} of plots) {
      rect(x,z,34,34,'#faf4df');
      rect(x,z,33.45,33.45,'#b8ad9e');
      for(let i=-16;i<=16;i+=2) {
        rect(x+i,z,.08,33.4,'#8a837d');
        rect(x,z+i,33.4,.08,'#8a837d');
      }
      rect(x,z,29.7,29.7,'#726865');
    }
    // Paint in a local frame with the road running left to right.
    for(let axis=0;axis<2;axis++){
      c.save();
      if(axis)c.rotate(Math.PI/2);
      for(const z of axis?X:Z) {
        for(const x of axis?[-24,24]:[-48,0,48]){
          for(const side of [-1,1]){
            rect(x,z+side*6.43,33,.14,'#e8e2d4');
            rect(x,z+side*.15,26,.11,'#ffb344');
            rect(x+side*12.9,z,.18,12.5,'#ecede5');
            for(let j=-6;j<=6;j++)rect(x+side*15,z+j,2.8,.52,'#dee0db');
            for(let j=-10;j<=10;j+=4)rect(x+j,z+side*3.65,1.9,.09,'#e6ded3cc');
            for(let j=0;j<220;j++) {
              const edge=rand();
              rect(x+rand()*26-13,z+side*(2.1+edge*4.2),rand()*1.3,.09,
                rand()>.45?'#eefaff22':'#17223522');
            }
          }
        }
      }
      c.restore();
    }
    for(const {x,z} of plots){
      c.fillStyle='#16274960';
      c.beginPath();
      c.moveTo(x-14,z-14);
      c.lineTo(x-7,z-21);
      c.lineTo(x+20,z-21);
      c.lineTo(x+20,z+7);
      c.lineTo(x+14,z+14);
      c.lineTo(x-14,z+14);
      c.fill();
      for(let i=0;i<14;i++) rect(x,z,28+i*.36,28+i*.36,'#191b2e09');
    }
    rect(3,0,12,144,'#06132d7a');
    rect(8.5,0,.45,144,'#0c182e6a');
  });
}

function windows(rand, i) {
  return painted(512, 512, c => {
    c.fillStyle=['#24354c','#59494a','#213f4d'][i];
    c.fillRect(0,0,512,512);
    for(let row=0; row<8; row++){
      const h = 64*row;
      const glass=c.createLinearGradient(0,h,0,h+64);
      glass.addColorStop(0,['#365477','#43495e','#21556a'][i]);
      glass.addColorStop(1,['#9cc0d0','#b6b0ab','#7cbcc2'][i]);
      for(let x=0;x<512;x+=32){
        c.fillStyle = rand()>.92?'#ffe0a3':glass;
        c.fillRect(x+1,h+3,29,53);
        c.fillStyle='rgba(16,32,49,'+ (.4*rand()) +')';
        c.fillRect(x+1,h+3,29,53);
      }
      c.fillStyle=['#c9d5d4','#e7b391','#a5b9bd'][i];
      c.fillRect(0,h+58,512,i===2?2:6);
    }
  });
}

function marquee(title, paper, ink) {
  return painted(512,96,c=>{
    c.fillStyle=paper;c.fillRect(0,0,512,96);
    c.fillStyle=ink;
    for(let i=0;i<3;i++) {
      c.beginPath();
      c.moveTo(26+i*16,68);c.lineTo(48+i*16,28);c.lineTo(57+i*16,28);
      c.lineTo(35+i*16,68);c.fill();
    }
    c.font='900 52px sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(title,288,51,370);
  });
}

export function createCity(canvas) {
  const gl=new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
  const scene=new T.Scene(), cam=new T.PerspectiveCamera(60,1,.08,340);
  scene.background=new T.Color('#81c7f5');
  scene.fog=new T.FogExp2(0xd4e4f1,.0088);
  scene.add(new T.HemisphereLight(0xf6fbff,0xffdfd5,1.85));
  const sun=new T.DirectionalLight(0xfff1d1,2.15);
  sun.position.set(-6,11,7);
  scene.add(sun);
  let state=81;
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(.5,10,8);
  const frond=new T.OctahedronGeometry(.5), distant=new T.SphereGeometry(.5,6,4);
  const tube=new T.CylinderGeometry(.5,.5,1,10), pavement=new T.PlaneGeometry(192,144);
  const matte=new T.MeshLambertMaterial();
  const glow=new T.MeshBasicMaterial();
  const paint=new T.MeshPhongMaterial({shininess:62,specular:0x9acfff});
  const ground=new T.Mesh(pavement,new T.MeshBasicMaterial({map:asphalt(rand)}));
  ground.rotation.x=-Math.PI/2;
  scene.add(ground);
  const facades=[0,1,2].map(i=>new T.MeshLambertMaterial({map:windows(rand,i)}));
  const signs=[
    ['FORGEWORKS','#ff652a','#21171f'],['RIFT  /  04','#112337','#75ffef'],
    ['EAST  LINE','#2fedde','#132638'],['MOTOR  CLUB','#202736','#ffb04e'],
    ['METRO','#f4ecde','#243549'],['SUNRISE','#e63449','#fff5d9']
  ].map(spec=>new T.MeshBasicMaterial({map:marquee(...spec)}));

  // Pack static parts and moving parts separately. Each family costs one draw.
  const tmp=new T.Object3D(), col=new T.Color(), matrix=new T.Matrix4();
  let parts=[], base=null;
  function part(geo,mat,x,y,z,w,h,d,color,rx=0,ry=0,rz=0) {
    tmp.position.set(x,y,z);
    tmp.rotation.set(rx,ry,rz,'YXZ');
    tmp.scale.set(w,h,d);
    tmp.updateMatrix();
    matrix.copy(tmp.matrix);
    if(base) matrix.premultiply(base);
    if (live) {
      const batch=live.get(geo.id+'_'+mat.id);
      if(!batch || batch.count>=batch.instanceMatrix.count)return;
      batch.setMatrixAt(batch.count, matrix);
      batch.setColorAt(batch.count++,col.set(color));
    } else parts.push({geo,mat,matrix:matrix.clone(),color});
  }
  function box(x,y,z,w,h,d,color,mat=matte,rx=0,ry=0,rz=0){
    part(cube,mat,x,y,z,w,h,d,color,rx,ry,rz);
  }
  function flush(parent) {
    const cells=new Map();
    for(const p of parts) {
      const id=p.geo.id+'_'+p.mat.id;
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(p);
    }
    for(const list of cells.values()){
      const batch=new T.InstancedMesh(list[0].geo,list[0].mat,list.length);
      list.forEach((p,i)=>{
        batch.setMatrixAt(i,p.matrix);
        batch.setColorAt(i,col.set(p.color));
      });
      parent.add(batch);
    }
    parts=[];
  }
  let live=null;
  const place=(x,y,z,yaw)=>{
    base=new T.Matrix4().makeRotationY(yaw);
    base.setPosition(x,y,z);
  };

  function palm(x,z) {
    const h=5+rand()*3;
    part(tube,matte,x,h/2,z,.24,h,.24,0x83644a);
    part(tube,matte,x,.32,z,1.68,.64,1.68,0xbdb3a1);
    for(let j=0;j<10;j++) {
      place(x,h,z,j*tau/10+rand()*.4);
      const rise=(j%2?0:.8);
      const tone=[0x4a864d,0x377b4c,0x6d9e4c][j%3];
      part(frond,matte,0,rise*.5,1.05,.72,.19,2.68,tone,-rise*.45);
      part(frond,matte,0,rise-.41,2.4,.46,.13,1.45,tone,.79);
      base=null;
    }
  }
  for(const {x,z} of plots){
    const n=Math.floor(rand()*3), h=11+rand()*29;
    const concrete=[0xe1d3c1,0xcb795b,0xeae2ca][n];
    box(x,2.5,z,27.9,5,27.9,0x213647);
    box(x,5+h/2,z,27,h,27,0xffffff,facades[n]);
    box(x,5,z,28.7,.42,28.7,concrete);
    box(x,5+h,z,27.6,.65,27.6,concrete);
    for(let y=10;y<h+4;y+=7)box(x,y,z,27.54,.39,27.54,concrete);
    for(const side of [-1,1]) {
      for(const k of [-13,-6.5,0,6.5,13]){
        box(x+k,2.3,z+side*14,.38,4.6,.28,concrete);
        box(x+side*14,2.3,z+k,.28,4.6,.38,concrete);
        if(n!==2){
          box(x+k,5+h/2,z+side*13.54,.38,h,.38,concrete);
          box(x+side*13.54,5+h/2,z+k,.38,h,.38,concrete);
        }
      }
      box(x,3.75,z+side*14.13,25,.15,.32,0xffe2a6,glow);
      box(x+side*14.13,3.75,z,.32,.15,25,0xffe2a6,glow);
      for(const rot of [0,Math.PI/2]){
        place(x,0,z,rot);
        const ad=signs[Math.floor(rand()*signs.length)];
        box(-side*4,4.35,side*14.4,9.6,1.8,.28,0xffffff,ad);
        box(side*8,8,side*14.1,8,.8,.4,0x25384f);
        box(side*8,8.4,side*14.26,8,.13,.35,0xff5425,glow);
        box(-side*11,8.8,side*14.2,1.25,6.1,.75,0x1c2c42);
        for(let i=0;i<5;i++) box(-side*11,6.65+i,side*14.63,.77,.54,.06,i===0?0xffffff:0x2ffbe6,glow);
        base=null;
      }
      if(Math.abs(z)<50)palm(x+side*10,z+side*15.3);
      if(Math.abs(x)<90)palm(x-side*15.3,z+side*10);
    }
    const tall=rand()*50+18;
    box(x,h+5+tall/2,z,19,tall,18,0xffffff,facades[(n+1)%3]);
    box(x,h+5+tall,z,19.6,.9,18.6,0xcad6d4);
    box(x,h+10+tall,z,6,11,9,0x5c6977);
  }
  for(let i=0;i<70;i++){
    const a=tau*i/70,h=30+rand()*82;
    box(148*Math.sin(a),h/2,124*Math.cos(a),13+rand()*10,h,17,0xffffff,facades[i%3]);
  }
  // Viaduct crosses all three streets, with supports set back inside the blocks.
  box(0,10,0,10,.79,205,0x798293);
  for(const side of [-1,1]) {
    box(side*4.94,10.43,0,.49,1.43,205,0xe4dbca);
    box(side*5.22,10.56,0,.075,.28,205,0xff6026,glow);
    box(side*3.7,9.5,0,.8,.84,205,0x425061);
    box(side*3.7,9.05,0,.22,.08,205,0x85ffee,glow);
  }
  for(const z of Z) {
    for(const side of [-1,1]) {
      const n=z+side*10.4;
      box(0,4.5,n,2.5,9,2.4,0xadbac1);
      box(0,9,n,9.2,1,2.4,0xb9c2c4);
      box(0,2.7,n,2.61,1.92,2.55,0xf96428);
      box(0,4,n,2.68,.25,2.64,0xeff0ce);
    }
    for(const x of X) {
      for(const side of [-1,1]){
        const px=x+side*7.83,pz=z+side*7.83;
        part(tube,matte,px,2.98,pz,.18,5.96,.18,0x2a3e4a);
        box(px,5.87,pz-side*2.43,.18,.18,5,0x354451);
        box(px,5.54,pz-side*4.5,.64,.88,.58,0x0f2030);
        box(px,5.32,pz-side*4.5,.69,.24,.61,0x46ffe0,glow);
      }
    }
  }
  flush(scene);
  const tram=new T.Group();
  for(const carriage of [-1,0,1]) {
    const z=carriage*9.9;
    box(0,12.33,z,4,3.25,9.7,0xdddccc);
    box(0,12.5,z,4.03,1.45,9.36,0x102935);
    box(0,11.4,z,4.06,.53,9.72,0xf34b2c);
    for(let j=-2;j<=2;j++) {
      box(0,12.51,z+j*1.84,4.09,.97,1.49,0x96d9f3,glow);
      box(0,12.91,z+j*1.84,4.12,.11,1.48,0xe3fafa,glow);
    }
  }
  flush(tram);
  scene.add(tram);
  const barrier=new T.Group(), clear=new T.Group();
  for(const side of [-1,1]){
    box(0,2,side*6.8,1.6,4,.9,0x15283b);
    box(0,3,side*6.8,1.69,1.3,1,0xff5526,glow);
  }
  for(let i=0;i<3;i++) box(0,.5+i*1.08,0,1,.7,13,0x393845);
  for(let j=-6;j<=6;j++){
    box(0,1.63,j,1.09,1.72,.43,0xff702b,glow,.4);
    box(0,2.99,j,1.1,.14,.76,0xff3811,glow);
  }
  flush(barrier);
  for(const side of [-1,1]){
    box(0,2,side*6.8,1.6,4,.9,0x15283b);
    box(0,3,side*6.8,1.69,1.3,1,0x4affd7,glow);
  }
  flush(clear);
  scene.add(barrier,clear);

  // Hand-built coupé with a tapered wraparound windshield and rear diffuser.
  const car=new T.Group();
  const blue=0x1265f2;
  function hull(stations,color) {
    const verts=[], indices=[];
    for(const [z,y,w,top,roof] of stations) {
      const at=verts.length/3;
      verts.push(-w,y,z, w,y,z, w,top-.1,z,roof,top,z,-roof,top,z,-w,top-.1,z);
      if(at)for(let i=0;i<6;i++){
        const a=at+i,b=at+(i+1)%6;
        indices.push(a-6,b-6,b,b,a,a-6);
      }
    }
    const last=verts.length/3-6;
    for(let i=1;i<5;i++)indices.push(0,i+1,i,last,last+i,last+i+1);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    car.add(new T.Mesh(geo,new T.MeshPhongMaterial({color,shininess:54,specular:0xb4cce9})));
  }
  hull([[-2.25,.24,.96,.91,.85],[-1.53,.2,1.1,.98,.9],[.6,.2,.98,.9,.86],
    [1.41,.2,1.05,.87,.89],[2.3,.23,.91,.65,.78]],blue);
  hull([[-1.72,.86,.91,1.03,.68],[-.79,.83,.94,1.48,.66],[.29,.8,.91,1.45,.63],
    [1.29,.73,.83,.91,.66]],0x112937);
  box(0,1.48,-.25,1.34,.077,1.08,blue,paint,.024);
  box(0,.65,-2.263,1.85,.31,.075,0x04121f);
  box(0,.71,-2.317,1.78,.082,.074,0xff1a28,glow);
  box(0,.42,-2.273,.53,.21,.07,0xffdf9a);
  box(0,.24,-2.27,1.97,.16,.18,0x101729);
  box(0,1.09,-2.13,2.06,.072,.24,0x102035);
  for(const side of [-1,1]){
    box(side*.69,.99,-2.1,.07,.2,.14,0x102035);
    box(side*.71,.32,-2.4,.34,.14,.08,0x495870);
    box(side*.71,.32,-2.45,.26,.09,.04,0x101726);
    box(side*.68,.57,2.31,.46,.09,.04,0xd6ffff,glow);
    box(side*1.035,1,.45,.3,.14,.28,blue,paint);
    box(side*.89,.71,-2.31,.07,.17,.05,0xff4144,glow);
    box(side*.998,.285,0,.1,.14,2.48,0x141d2a);
    for(const z of [-1.46,1.42]){
      part(tube,matte,side*.998,.4,z,.8,.24,.8,0x111723,0,0,Math.PI/2);
      part(tube,paint,side*1.127,.4,z,.54,.025,.54,0x9da4af,0,0,Math.PI/2);
      part(tube,matte,side*1.142,.4,z,.43,.03,.43,0x183049,0,0,Math.PI/2);
    }
  }
  flush(car);
  scene.add(car);

  const shade=new T.MeshBasicMaterial({
    map:painted(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,31);
      g.addColorStop(0,'#050b1aec');g.addColorStop(.5,'#06091799');g.addColorStop(1,'#06091700');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    }),transparent:true,depthWrite:false
  });
  const disk=new T.PlaneGeometry(1,1);
  live=new Map();
  function actors(geo,mat,count) {
    const b=new T.InstancedMesh(geo,mat,count);
    b.frustumCulled=false;
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);
    b.setColorAt(0,col.set(0xffffff));
    b.instanceColor.setUsage(T.DynamicDrawUsage);
    live.set(geo.id+'_'+mat.id,b);
    scene.add(b);
  }
  actors(ball,matte,24);
  actors(distant,matte,1024);
  actors(cube,matte,512);
  actors(cube,glow,256);
  actors(disk,shade,72);
  const shadow=(w,d)=>part(disk,shade,0,.022,0,w,d,0xffffff,-Math.PI/2);
  const coats=[0xff5528,0x395577,0x258379,0xf7b02b,0xae5a79,0xf2e8d8];
  const skins=[0x9f6041,0x6b423a,0xe6a978,0xb47852,0xecc39b];
  function walker(p,i,step,bob) {
    const user=i<0;
    const jacket=user?0xeff4f7:coats[i%coats.length];
    const skin=user?0xb4744c:skins[i%skins.length];
    const ink=0x142238;
    place(p.x,0,p.z,headingToYaw(p.aim));
    shadow(1.24,1.02);
    const head=1.67+bob;
    function oval(x,y,z,w,h,d,color,tilt=0,lean=0){
      part(user?ball:distant,matte,x,y,z,w,h,d,color,tilt,0,lean);
    }
    oval(0,.92+bob,0,.45,.32,.29,ink);
    oval(0,1.23+bob,0,.56,.73,.35,jacket);
    oval(0,1.45+bob,-.052,.55,.18,.4,user?ink:jacket);
    oval(0,head,0,.313,.397,.316,skin);
    oval(0,head+.09,-.046,.35,.296,.34,ink);
    if(user) {
      oval(0,head+.02,-.092,.316,.274,.24,ink);
      box(0,head+.01,.102,.314,.093,.094,ink);
      box(0,1.226+bob,-.164,.315,.395,.105,ink);
      for(let k=-1;k<=1;k++)box(k*.067,1.249+bob,-.223,.041,.155,.02,0x3effee,glow,0,0,-.34);
      box(0,1.091+bob,-.222,.255,.026,.025,0xf66a24,glow);
    }
    for(const s of [-1,1]){
      const swing=s*step, foot=Math.max(0,swing)*.11;
      oval(s*.126,.69+bob,.11*swing,.219,.535,.23,ink,-swing*.57);
      oval(s*.137,.323+foot,.247*swing-.02,.171,.512,.19,ink,-swing*.27);
      oval(s*.14,.095+foot,.29*swing+.054,.185,.176,.334,user?0xe3ebf1:ink);
      oval(s*.295,1.275+bob,-swing*.115,.185,.442,.213,jacket,swing*.61,s*.19);
      oval(s*.338,1.015+bob,-swing*.245+.027,.14,.339,.164,user?ink:jacket,swing*.22-.31);
      oval(s*.334,.84+bob,-swing*.28+.103,.126,.18,.136,user?ink:skin);
    }
    base=null;
  }
  const target=new T.Group();
  const gold=new T.MeshBasicMaterial({color:0xffd34e});
  const halo=new T.Mesh(new T.RingGeometry(1.31,1.46,48),gold);
  halo.rotation.x=-Math.PI/2;halo.position.y=.06;
  const arrow=new T.Mesh(new T.OctahedronGeometry(.51),gold);
  arrow.scale.y=1.6;
  target.add(arrow,halo);scene.add(target);

  let width=0,height=0,lastT=0,walk=0;
  function draw(v){
    if(width!==v.width||height!==v.height){
      width=Math.max(1,v.width);height=Math.max(1,v.height);
      gl.setPixelRatio(Math.min(v.dpr||1,1.65,Math.sqrt(2100000/(width*height))));
      gl.setSize(width,height,false);
      cam.aspect=width/height;
      cam.fov=cam.aspect<1?73:58;
      cam.updateProjectionMatrix();
    }
    const {x,z,aim,driving,t}=v;
    const dt=Math.min(.1,Math.max(0,t-lastT));
    lastT=t;
    for(const b of live.values())b.count=0;
    barrier.visible=!v.gate;clear.visible=!!v.gate;
    tram.position.z=(106+t*13)%210-105;
    const auto=driving?v:v.car;
    car.position.set(auto.x,0,auto.z);
    car.rotation.y=headingToYaw(auto.aim);
    place(auto.x,0,auto.z,car.rotation.y);
    shadow(3.9,7.4);
    base=null;
    if(!driving){
      walk+=Math.min(15,v.speed*2.7)*dt;
      const k=Math.min(1,v.speed*.6);
      walker(v,-1,Math.sin(walk)*k,k*.049*Math.abs(Math.cos(walk)));
    }
    (v.people||[]).slice(0,52).forEach((p,i)=>{
      if(Math.hypot(p.x-x,p.z-z)<75)walker(p,i,Math.sin(t*5.3+i)*.69,.027*Math.abs(Math.cos(t*5.3+i)));
    });
    target.visible=!!v.target;
    if(v.target){
      target.position.set(v.target.x,0,v.target.z);
      arrow.position.y=2.74+Math.sin(t*3)*.2;
      arrow.rotation.y=t*1.92;
      halo.scale.setScalar(1+Math.sin(t*3)*.066);
    }
    // Project a line of arrows onto each street segment in the navigation path.
    let from=v, distance=0, next=1.6;
    for(const to of v.trail||[]){
      const dx=to.x-from.x,dz=to.z-from.z,len=Math.hypot(dx,dz);
      if(len>.01){
        while(next<distance+len && next<145){
          const u=(next-distance)/len;
          place(from.x+dx*u,.047,from.z+dz*u,headingToYaw(Math.atan2(dz,dx)));
          for(const side of [-1,1])box(side*.224,0,0,.125,.025,.63,0xffd34e,glow,0,-side*.82);
          base=null;
          next+=3.7;
        }
        distance+=len;
      }
      from=to;
    }
    for(const b of live.values()){
      b.instanceMatrix.needsUpdate=true;
      b.instanceColor.needsUpdate=true;
    }
    const f=headingForward(aim);
    const boom=driving?7.35:4.28;
    let back=boom;
    // Retract the boom before it crosses a shop wall, a pier or the closed gate.
    for(let r=.48;r<=boom;r+=.22){
      const a=x-r*f.x,b=z-r*f.z;
      if((X.every(l=>Math.abs(l-a)>9)&&Z.every(l=>Math.abs(l-b)>9))
          || (!v.gate && Math.abs(a)<1.1 && Math.abs(b)<7.8)
          || (Math.abs(a)<1.9 && Z.some(l=>Math.abs(Math.abs(b-l)-10.4)<1.85))){
        back=Math.max(.5,r-.29);
        break;
      }
    }
    // A higher on-foot boom keeps the car visible over the courier's head.
    const heightLift=(1-back/boom)*(driving?3.2:1.8);
    cam.position.set(x-back*f.x,(driving?3.44:3.54)+heightLift,z-back*f.z);
    const look=driving?5.2:2.8;
    cam.lookAt(x+f.x*look,driving?1.63:1.34,z+f.z*look);
    gl.render(scene,cam);
  }
  return {
    draw,
    dispose(){
      const resources=new Set();
      scene.traverse(o=>{
        if(o.isInstancedMesh)resources.add(o);
        if(o.geometry)resources.add(o.geometry);
        if(o.material){
          resources.add(o.material);
          if(o.material.map)resources.add(o.material.map);
        }
      });
      for(const resource of resources)resource.dispose();
      gl.dispose();
    }
  };
}
