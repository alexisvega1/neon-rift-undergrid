/* Forgeworks • the daylight district. Only the actors, wayfinding and gate move.
   Bake the harbor into one local atlas. All distances below are in street units. */
import {headingForward} from './shift.mjs';

const TAU = 2 * Math.PI;
const xs = [-72,-24,24,72], zs = [-48,0,48];
const ink = '#142836', sun = '#ffca64', cream = '#fff1cf', aqua = '#41efd8';
const extentX = 108, extentZ = 84, density = 13;

function tools(c) {
  function box(x,z,w,h,color,r=0) {
    c.fillStyle = color;
    if (!r) { c.fillRect(x,z,w,h); return; }
    c.beginPath();
    if (c.roundRect) c.roundRect(x,z,w,h,r);
    else c.rect(x,z,w,h);
    c.fill();
  }
  function circle(x,z,r,color) {
    c.fillStyle = color; c.beginPath(); c.arc(x,z,r,0,TAU); c.fill();
  }
  function path(pts) {
    c.beginPath(); c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
  }
  function line(pts,width,color) {
    path(pts); c.lineWidth = width; c.strokeStyle = color; c.stroke();
  }
  function poly(pts,color) {
    path(pts); c.closePath(); c.fillStyle=color; c.fill();
  }
  function label(str,x,z,size,color,max=36) {
    c.fillStyle=color; c.font='900 36px system-ui, sans-serif';
    c.textAlign='center'; c.textBaseline='middle';
    c.save(); c.translate(x,z); c.scale(size/36,size/36);
    c.fillText(str,0,0,max*36/size); c.restore();
  }
  function shade(x,z,w,h,...colors) {
    const g=c.createLinearGradient(x,z,x+w,z+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  return {box,circle,line,poly,label,shade};
}

function bake(c) {
  c.scale(density,density); c.translate(extentX,extentZ);
  const {box,circle,line,poly,label,shade}=tools(c);
  // A fixed seed keeps every plank, tile and shadow in the same place on reload.
  let seed=137;
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  box(-108,-84,216,168,shade(-90,-80,180,160,'#207f84','#125567','#209e9d'));
  for(let i=0;i<5500;i++) {
    const x=-108+216*rng(),z=-84+168*rng();
    if(Math.abs(x)<84 && Math.abs(z)<61) continue;
    box(x,z,.4+3*rng(),.06+.18*rng(),i%3?'#bfffe520':'#09294220');
  }
  box(-88,-63,179,130,'#071d3577',5);
  box(-87.5,-63.5,175,127,'#06273b',5);
  box(-87,-63,174,126,'#ffeca8',5);
  box(-86.6,-62.6,173.2,125.2,'#ab9681',5);
  // Port piers, mooring bollards and stacked container freight.
  for(const side of [-1,1]){
    c.save(); c.scale(side,side);
    for(let row=-48;row<=48;row+=48) {
      box(85,row-3,14,8,'#16384592',.4);
      box(85,row-3.8,13,7.6,'#6b6255',.4);
      for(let i=0;i<18;i++) box(85+i*.72,row-3.8,.66,7.35,i%3?'#bd9971':'#d1a878');
      for(const z of [-3.5,3.5]) for(let j=87;j<=98;j+=5) circle(j,row+z,.39,ink);
      for(const dz of [-1.6,1.6]){
        box(89,row+dz-.6,7,2.65,'#1a23499c');
        box(88,row+dz-1.2,7,2.4,rng()>.5?'#d75e34':'#37667d');
        for(let j=88;j<95;j+=.36) box(j,row+dz-1.2,.13,2.32,'#fff2da40');
        box(88,row+dz-1.2,7,.15,cream);
      }
    }
    for(let x=-76;x<=76;x+=4) box(x,61.8,1.8,.6,ink,.2);
    for(let z=-55;z<=55;z+=4) box(85.8,z,.6,1.8,ink,.2);
    c.restore();
  }
  // Sun-bleached tiled promenades and a continuous curb.
  for(let i=-84;i<86;i+=2) box(i,-62,.06,124,'#715e555a');
  for(let i=-60;i<62;i+=2) box(-86,i,172,.06,'#715e555a');
  box(-80,-56,160,112,'#f9dfb4',3);
  box(-79.5,-55.5,159,111,ink,2);
  box(-79,-55,158,110,shade(-79,-55,100,145,'#475466','#354858','#53616a'),1.8);
  // Layered reflections and aggregate on tarmac.
  for(let i=0;i<15000;i++){
    const x=-79+rng()*157,z=-55+rng()*109;
    box(x,z,rng()*.3+.046,rng()*.12+.027,i%2?'#ddecff1c':'#14253735');
  }
  for(let i=0;i<180;i++){
    const x=-77+rng()*144,z=-54+rng()*106;
    const w=3+rng()*10;
    const pool=shade(x,z,w,.1,'#b9edff00','#95cdff20','#b9edff00');
    poly([x,z,x+w,z-.5,x+w-.7,z+.1,x+w*.32,z+.22,x+1,z+.5],pool);
  }
  // Road pieces are painted once, then turned to fit the north-south axis.
  function lane(x,z,a) {
    c.save(); c.translate(x,z); c.rotate(a);
    for(const side of [-1,1]){
      c.save(); c.scale(side,side);
      box(-17,6.2,34,.8,'#13253686');
      box(-15.5,5.92,31,.13,'#fff4d29e');
      for(const y of [1.35,4.35])box(-16,y,32,1,'#12273415');
      for(let j=-12;j<=12;j+=4) box(j,3.45,1.6,.09,'#f7eedd90');
      box(-12,.18,24,.13,'#ffc46ecd');
      for(let i=-6;i<6;i++) box(13.9,i+.18,2.6,.54,'#f4eedacf');
      box(13,.4,.27,5.5,'#f7f5ebcb');
      poly([8,2.07,9.37,2.07,9.37,1.68,10.47,2.23,9.37,2.8,9.37,2.38,8,2.38],'#f7edde9a');
      c.restore();
    }
    c.restore();
  }
  for(const z of zs) for(const x of [-48,0,48]) lane(x,z,0);
  for(const x of xs) for(const z of [-24,24]) lane(x,z,Math.PI/2);
  for(const x of xs) for(const z of zs){
    c.save(); c.translate(x,z); c.rotate((x+72+z+48)/48 * Math.PI/2);
    for(let i=0;i<4;i++){
      line([3.6,6.1,6.1,6.1,6.1,3.6],.13,'#ffffed70');
      c.rotate(Math.PI/2);
    }
    c.restore();
  }
  function palm(x,z,size){
    c.save(); c.translate(x,z); c.scale(size,size);
    circle(.2,.3,.83,'#493b36'); circle(0,0,.79,'#fff1c5'); circle(0,0,.64,'#804b32');
    line([0,0,2.55,2.54],.5,'#10213160');
    for(const shadow of [true,false]){
      c.save(); if(shadow) c.translate(2.6,2.55);
      c.rotate((x+z)*.3);
      for(let i=0;i<10;i++){
        c.rotate(2.41);
        const d=3.05-i*.117;
        poly([0,0,.68,-.38,1.33,-.44,1.17,-.24,1.68,-.38,d,-.06,2,.12,1.8,.02,1.9,.24,1,.4],
            shadow?'#0f243856':i<5?'#125644':'#248364');
        if(!shadow) poly([0,0,1,-.35,d,-.06,1,.05],i<5?'#319d68':'#80bc5d');
      }
      c.restore();
    }
    circle(0,0,.34,'#c9d96d'); c.restore();
  }
  function vent(x,z){
    c.save();c.translate(x,z);
    box(-1.28,-1.28,3.9,3.9,'#141d3270',.3);
    box(-1.84,-1.84,3.68,3.68,'#43535a',.25);
    box(-1.84,-1.84,3.5,3.5,'#d5d3be',.25);
    circle(0,0,1.43,ink); circle(0,0,1.19,'#394755');
    for(let k=0;k<8;k++){c.rotate(TAU/8);poly([0,0,.14,-1.12,.64,-.88,.54,-.45],'#6f8183');}
    circle(0,0,.38,ink); c.restore();
  }
  function lounge(x,z) {
    // Terraced pool and boardwalk
    box(x,z,19,13,'#b46e46');
    for(let i=0;i<19;i+=.51)box(x+i,z,.36,13,'#e8b878');
    box(x+.7,z+.7,12.8,11.6,cream,1);
    box(x+1.18,z+1.18,11.84,10.64,shade(x,z,13,10,'#09728a','#22c3bf','#91f6dd'),.9);
    for(let i=0;i<56;i++)box(x+1.5+10*rng(),z+2+9*rng(),.3+.9*rng(),.13,'#ffffff68');
    for(let i=0;i<3;i++){
      const dz=z+2.2+i*4.1;
      box(x+15,dz,3.54,1.14,'#8a5437');
      box(x+14.7,dz-.32,3.54,1.14,cream,.25);
      circle(x+15.8,dz,.97,'#6b424c68');
      circle(x+15.2,dz-.65,1.1,'#ff632e');
      for(let j=0;j<4;j++){
        c.save(); c.translate(x+15.2,dz-.65);c.rotate(j*TAU/4);
        poly([0,0,1.1,0,.78,.78],cream);c.restore();
      }
    }
  }
  function block(x,z,n) {
    c.save();c.translate(x,z);
    const accents=['#ff7044','#f6b739','#18bdb7','#22c7b4','#fa6a32','#ef9851'];
    const color=accents[n];
    box(-17.4,-17.4,34.8,34.8,ink,2.8);
    box(-17,-17,34,34,cream,2.6);
    box(-16.56,-16.56,33.12,33.12,n%2?'#c0a48d':'#c1b4a1',2.2);
    for(let i=-15;i<16;i+=1.55){
      box(i,-16,.06,32,'#47383f42');box(-16,i,32,.06,'#47383f42');
    }
    for(let i=-14;i<14;i+=1.4) {
      box(i,-17,.71,.44,color);box(-i-.7,16.56,.71,.44,color);
    }
    // Long shadows fall away from each podium, never covering a full lane.
    const depth=n%2===0?6:8;
    poly([-13,-13,13,-13,13+depth,-13+depth,13+depth,13+depth,-13+depth,13+depth,-13,13],'#10192d69');
    box(-12.7,-12.3,26,26,ink,.55);
    for(let i=0;i<3;i++){
      const k=i*.65;
      box(-13-k,-13-k,26,26,'#112f43',.45);
      for(let u=-12;u<=12;u+=1.7){
        box(u-k,12.26-k,1.4,.52,(u<0&&i===1)?color:'#287485');
        box(12.26-k,u-k,.52,1.4,'#245870');
      }
      box(-13.12-k,-13.12-k,26,25.3,'#e8cda8',.45);
    }
    box(-14.45,-14.45,25.9,25.9,'#fff1c9',.3);
    box(-14.11,-14.11,25.23,25.23,'#7c776b',.24);
    box(-13.44,-13.44,24.56,24.56,n%2?'#aab6b0':'#dfc6a5');
    for(let i=-13;i<=10;i+=2){
      box(i,-13,.065,24,'#35404442');box(-13,i,24,.065,'#35404442');
    }
    if(n===0||n===5) lounge(-11.55,-11.76);
    else {
      box(-11.85,-11.78,15,12.84,'#25384955');
      for(let i=0;i<3;i++){
        const u=-12+i*4.86;
        box(u,-12,4.54,12.26,'#dfdcc5');
        box(u+.25,-11.76,4.04,11.74,shade(u,-12,3.8,0,'#12758b','#51b7c9','#347e89','#1d5163'));
        for(let j=-10;j<=0;j+=1.95)box(u,j,4.32,.11,'#d8f2de');
        box(u+2.17,-12,.14,12,'#d8f2de');
      }
      for(let i=0;i<3;i++)vent(6.65,-10.1+4.21*i);
    }
    // Rooftop sign frames and edge projections.
    if(x!==0){
      box(-11,4.25,20,6.4,'#16243662',.17);
      box(-12,3.2,20,6.3,ink,.22);
      box(-12,3.2,20,.27,color);
      for(let i=-11.43;i<-9.25;i+=.75)poly([i,8.5,i+1.12,4.5,i+1.53,4.5,i+.41,8.5],color);
      label(['TIDELINE','','UNION','WESTPORT','','RIFT  06'][n],-.67,6.36,3,cream,14.59);
    }else{
      vent(-10.4,5.9); vent(7.6,5.9);
    }
    for(let i=-11.63;i<=8;i+=3.55){
      box(i,13.36,3.42,1.74,'#10203570');box(i-.44,12.73,3.34,1.66,color);
      box(i-.44,12.73,3.34,.3,'#ffebb6');
    }
    for(const a of [-14.75,14.75]){
      for(const b of [-14.75,14.75])palm(a,b,.93+rng()*.23);
      if(n%3!==1){palm(a,-6,.82);palm(a,4.5,.94);}
    }
    c.restore();
  }
  for(let j=0;j<2;j++)for(let i=0;i<3;i++)block((i-1)*48,j*48-24,i+j*3);
  // Pierside stalls and palm-lined avenues.
  for(const side of [-1,1]) {
    c.save(); c.scale(side,side);
    for(let z=-55;z<=55;z+=11) {
      palm(82,z,1.12);
      box(81,z+3.6,2.71,4.49,'#1c2e4788',.3);
      box(80.6,z+3.25,2.54,4.38,'#fb7344',.24);
      for(let j=0;j<4;j++)box(80.6,z+3.25+j*1.12,2.54,.44,'#fff3d2');
    }
    for(let x=-76;x<=76;x+=10){
      palm(x,58.31,1);
      box(x+2,58,6.3,2.31,'#5a5e49');
      box(x+1.8,57.71,6.15,2.1,'#47815d');
      for(let j=0;j<8;j++)circle(x+2.3+j*.7,58.22+rng()*.7,.58,j%2?'#76a658':'#599752');
    }
    c.restore();
  }
  // Cutaway rail viaduct. Cast shadows indicate the deck above street level.
  for(const z of zs){
    box(-3,z-7,11,14,'#0f253b55');
    for(let i=-3;i<9;i+=1.5)box(i,z-7,.26,14,'#142b4755');
    for(const y of [z-8.1,z+8.1]){
      box(-5.82,y-.95,11.64,1.9,ink,.27);
      box(-5.82,y-.98,11.64,.4,'#cbcdb8');
      for(let i=-5.5;i<5.45;i+=1.05)poly([i,y+.67,i+.49,y-.37,i+.99,y-.37,i+.5,y+.67],sun);
    }
  }
  for(const [z,h] of [[-84,27],[-39,30],[9,30],[57,27]]){
    box(-4,z,12,h,'#1b263876');box(-5.5,z,11,h,'#e7c398');
    box(-5,z,10,h,'#465669');box(-.23,z,.46,h,'#d69058');
    for(let i=0;i<h;i+=1.27)box(-4.7,z+i,9.4,.4,'#263a4a');
    for(const x of [-4.1,-1.35,1.35,4.1]){
      box(x,z,.4,h,'#1b2b3f');box(x-.12,z,.21,h,'#9eb1ba');
    }
  }
  // Signs arch over the rails. Their names match the partner's dispatch.
  for(const i of [-1,1]) {
    const y=24*i, accent=i<0?'#f9bb45':'#ff754a';
    box(-8.6,y-1.2,19,5,'#0e1d2e66',.35);
    box(-9.5,y-2.5,19,5,ink,.3); box(-9.5,y-2.5,19,.28,accent);
    for(const j of [-8.9,8.54])box(j,y-1.65,.36,3.3,accent);
    label(i<0?'NORTH LIFT':'SOUTH YARD',0,y,2.26,cream,15.6);
  }
}

export function createMap(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const map=document.createElement('canvas');
  map.width=2*extentX*density;
  map.height=2*extentZ*density;
  bake(map.getContext('2d',{alpha:false}));
  const {box,circle,line,poly,label,shade}=tools(c);
  const palette=['#f9cc64','#28cdc3','#fb7a5d','#d894f7','#a4c0cc'];
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));

  function face(p) {
    const f=headingForward(p.aim);
    c.translate(p.x,p.z); c.transform(f.x,f.z,-f.z,f.x,0,0);
  }
  function ring(r,w,color,start=0,end=TAU) {
    c.beginPath(); c.arc(0,0,r,start,end); c.strokeStyle=color; c.lineWidth=w; c.stroke();
  }
  function person(p,i,t,moving,player=false) {
    c.save(); c.translate(p.x,p.z);
    c.save(); c.rotate(.71); box(-.56,-.46,2.66,.93,'#07122a66',.46); c.restore();
    if(player) {
      circle(0,0,1.42,'#16dbdf3a');
      ring(1.43,.33,ink); ring(1.43,.17,aqua);
    }
    c.restore();
    c.save(); face(p);
    const stride=moving ? .33*Math.sin(t*(player?15:7)+i) : 0;
    const coat=player?'#f9ffff':palette[i%palette.length];
    if(player) {
      c.scale(1.35,1.35);
      poly([1.67,0,.98,-.42,1.13,0,.98,.42],aqua);
    }
    for(const j of [-1,1]){
      box(-.3+j*stride,j*.22-.13,.61,.26,ink,.1);
      box(-.28-j*stride,j*.5-.15,.65,.3,ink,.14);
      circle(.24-j*stride,j*.51,.15,'#e29962');
      circle(-.09-j*stride,j*.51,.21,coat);
    }
    box(-.5,-.6,.97,1.2,ink,.31);box(-.41,-.52,.78,1.04,coat,.26);
    if(player)box(-.48,-.34,.23,.68,'#138cb1',.1);
    circle(.17,0,.33,'#d29670');circle(.05,0,.35,ink);circle(-.01,-.08,.21,'#38424c');
    c.restore();
  }
  function ride(p,speed,t) {
    c.save(); c.translate(.64,.77); face(p);
    box(-2.74,-1.36,5.62,2.76,'#0c172a70',.7); c.restore();
    c.save(); face(p);
    if(speed>4) {
      const len=Math.min(speed*.26,4);
      for(const i of [-1,1]) {
        box(-2.57-len,i*.87-.11,len,.22,shade(-2.57-len,0,len,0,'#ff824000','#ff613b'));
      }
    }
    box(-2.78,-1.27,5.56,2.54,'#091b2f',.63);
    for(const a of [-1,1])for(const b of [-1,1])box(a*1.6-.57,b*1.22-.17,1.18,.34,'#071325',.14);
    const enamel=shade(0,-1.29,0,2.52,'#a1efff','#2297ff','#1265f2','#2289ff','#0640c2');
    box(-2.68,-1.22,5.34,2.44,enamel,.51);
    box(-2.58,-.17,5.15,.34,cream);box(-2.58,.29,5.15,.08,cream);
    for(const j of [-1,1]){
      c.save(); c.scale(1,j);
      poly([-1.91,.96,-1.39,1.05,1.63,1.05,1.17,.8,-.84,.76],ink);
      poly([2.46,1.03,2.22,1.03,2.38,.42,2.6,.42],ink);
      line([2.43,.91,2.54,.46],.19,'#fbffff');
      box(-2.71,.41,.19,.62,'#ff294a',.08);
      box(.56,1.14,.38,.4,ink,.1);box(.56,1.2,.24,.27,'#35a1ff',.1);
      line([1.47,.55,1.93,.63],.1,ink);
      c.restore();
    }
    poly([-2.06,-.72,-.65,-.99,.59,-1,1.32,-.83,1.45,0,1.32,.83,.59,1,-.65,.99,-2.06,.72],
      shade(0,-1,0,2,'#4ab4c2','#184560','#092138'));
    line([.92,-.85,1.18,.6],.12,'#a8ebfbb0');
    box(-1.04,-.84,1.62,1.68,enamel,.18);
    box(-1.04,-.17,1.62,.34,cream);box(-1.04,.29,1.62,.08,cream);
    box(-2.42,-1.17,.22,2.34,ink,.08);
    if(speed>0.1) {
      const pulse=(Math.sin(t*10)+1)*.07;
      for(const j of [-1,1])line([-2.69,j*.45,-2.69,j*.93],.15+pulse,'#ffada0');
    }
    c.restore();
  }
  function barrier(open,t) {
    const color=open?aqua:'#ff6846';
    for(const i of [-1,1]) {
      box(-2,i*6.45-.52,4,1.04,ink,.18);
      box(-1.66,i*6.45-.27,3.32,.54,color,.16);
      if(open){
        for(const j of [-1,1]) line([j*1.82,i*5.34,j*3.34,i*5.34],.25,color);
      }
    }
    if(!open){
      box(-1.63,-6.3,3.26,12.6,'#ff604533');
      box(-.88,-6.3,1.76,12.6,ink);
      for(let j=-6;j<=5;j++)poly([-.78,j,-.78,j+.52,.78,j+1,.78,j+.48],color);
      circle(0,0,1.8,ink); ring(1.46,.25,color); box(-.94,-.21,1.88,.42,cream,.16);
    }
    const text=open?'OPEN':'LOCKED';
    box(-3.89,-9.32,7.78,2.19,ink,.24);
    label(text,0,-8.14,1.43,color,6.92);
    for(const j of [-1,1])circle(1.89*j,-6.44,.17+.09*Math.sin(t*6),cream);
  }
  function wayfinding({trail,target,t,driving}) {
    if(trail?.length>1){
      c.save();c.lineCap='round';c.lineJoin='round';
      const path=trail.flatMap(p=>[p.x,p.z]);
      line(path,1.1,'#241e176b');
      line(path,.77,'#ffb01488');
      line(path,.22,'#ffe39a');
      // Small packets of light run toward the next waypoint.
      let offset=3.2+(t*3.6)%4;
      for(let i=1;i<trail.length;i++){
        const p=trail[i-1],dx=trail[i].x-p.x,dz=trail[i].z-p.z;
        const d=Math.hypot(dx,dz);
        if(d<.001)continue;
        c.save(); c.transform(dx/d,dz/d,-dz/d,dx/d,p.x,p.z);
        for(;offset<d;offset+=4){
          const arrow=[offset-.56,-.65,offset+.16,0,offset-.56,.65];
          line(arrow,.52,'#886220');line(arrow,.32,'#fff8b5');
        }
        offset-=d; c.restore();
      }
      c.restore();
    }
    if(!target)return;
    c.save(); c.translate(target.x,target.z);
    const p=(t*.84)%1,r=driving?3.4:3.06;
    circle(0,0,r,'#ffbd293b');
    c.save(); c.globalAlpha=1-p; ring(r+.25+p*1.6,.18,sun); c.restore();
    ring(r,.4,'#6f461b');ring(r,.24,'#ffe785');
    for(let i=0;i<4;i++){
      const a=i*TAU/4+t*.78;
      ring(r+.29,.29,'#fff9c1',a,a+.61);
    }
    c.translate(0,-r-1.22+Math.sin(t*4)*.26);
    poly([-1.16,-.85,1.16,-.85,0,.66],ink);poly([-.93,-.73,.93,-.73,0,.44],sun);
    c.restore();
  }

  let lastTime=-1,leadX=0,leadZ=0,zoomFactor=1;
  function draw(v) {
    const {width:w,height:h,dpr,t,x,z,driving,car,people,gate,target,speed}=v;
    const W=Math.round(w*dpr),H=Math.round(h*dpr);
    if(!W||!H)return;
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    // Ease the lead independently of position so sudden stops don't jolt the camera.
    const f=headingForward(v.aim),look=Math.min(5,speed*.27);
    const mix=lastTime<0||t<lastTime?1:1-Math.exp((lastTime-t)*7);
    lastTime=t;
    leadX+=(f.x*look-leadX)*mix;
    leadZ+=(f.z*look-leadZ)*mix;
    zoomFactor+=((driving ? .8 : 1)-zoomFactor)*mix;
    const zoom=Math.max(w/120,h/94,Math.min(w/42,h/34)*zoomFactor);
    const scale=zoom*dpr;
    const cx=clamp(x+leadX,-extentX+w/zoom/2,extentX-w/zoom/2);
    const cz=clamp(z+leadZ,-extentZ+h/zoom/2,extentZ-h/zoom/2);
    const ox=W*.5-cx*scale,oz=H*.5-cz*scale;
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(map,(extentX-ox/scale)*density,(extentZ-oz/scale)*density,
      W*density/scale,H*density/scale,0,0,W,H);
    c.setTransform(scale,0,0,scale,ox,oz);
    barrier(gate,t);
    wayfinding(v);
    const viewW=w/(2*zoom)+3,viewH=h/(2*zoom)+3;
    people.forEach((p,i)=>{
      if(Math.abs(p.x-cx)<viewW&&Math.abs(p.z-cz)<viewH)person(p,i,t,true);
    });
    ride(car,driving?speed:0,t);
    if(!driving)person(v,0,t,speed>.1,true);
    // Small compass cue only when the route leaves the usable window.
    if(!target)return;
    const dx=(target.x-x)*zoom,dz=(target.z-z)*zoom;
    const px=x*zoom+ox/dpr,pz=z*zoom+oz/dpr;
    const xPad=28,top=Math.min(h*.28,135),bottom=Math.min(h*.3,140);
    const amount=Math.min(dx?(dx>0?w-xPad-px:xPad-px)/dx:Infinity,
                          dz?(dz>0?h-bottom-pz:top-pz)/dz:Infinity);
    if(amount>0 && amount<.96 && Math.hypot(dx,dz)*(1-amount)>3.8*zoom){
      c.setTransform(dpr,0,0,dpr,0,0);
      c.translate(px+dx*amount,pz+dz*amount); c.rotate(Math.atan2(dz,dx));
      circle(0,0,13,'#11202be6');ring(13,.95,sun);
      poly([8,0,-5,-7,-2,0,-5,7],sun);
    }
  }
  function dispose(){map.width=map.height=0;}
  return {draw,dispose};
}
