// Vendored Three geometry check. The final WebGL draw call is a stub.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const threeSource=fs.readFileSync(new URL('../../../lib/three.module.min.js',import.meta.url),'base64');
const THREE=await import('data:text/javascript;base64,'+threeSource);
import {headingForward,headingToYaw} from '../forgeworks/shift.mjs';
globalThis.document={
 createElement(){return {getContext(){return new Proxy({},{
   get:()=>()=>({addColorStop(){}})
 })}}}
};
let result;
class WebGLRenderer{
 setSize(w,h){}
 setPixelRatio(){}
 dispose(){}
 render(scene,cam){
   scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
   let draws=0,tris=0,bad=0;
   scene.traverseVisible(o=>{
     if(o.isMesh && o.count!==0){
        draws++;
        tris+=(o.isInstancedMesh?o.count:1)*(o.geometry.index?o.geometry.index.count:o.geometry.getAttribute('position').count)/3;
        const matrix=new THREE.Matrix4();
        if(o.isInstancedMesh)for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matrix);if(!matrix.elements.every(Number.isFinite))bad++;
        }
        if(!o.matrixWorld.elements.every(Number.isFinite))bad++;
     }
   });
   const car=scene.children.find(o=>o.isGroup&&o.children[0].geometry.type==='BufferGeometry');
   result={draws,tris,bad,car,cam};
 }
}
const src=fs.readFileSync(new URL('../forgeworks/city.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export function createCity','return function createCity');
const city=new Function('T','headingForward','headingToYaw',src)({...THREE,WebGLRenderer},headingForward,headingToYaw)({});
for(const mode of [false,true]){
  for(const aim of [0,Math.PI, Math.PI/2,-Math.PI/2,.43]){
    const v={x:-69,z:0,aim,t:15,width:500,height:900,dpr:1,speed:12,gate:false,driving:mode,car:{x:-62,z:0,aim},trail:[{x:-25,z:0},{x:-25,z:47},{x:25,z:47}],target:{x:-62,z:0},people:Array.from({length:8},(_,i)=>({x:-65+i*5,z:7,aim:0}))};
    city.draw(v);
    const {car,cam,bad,draws,tris}=result;
    const f=headingForward(aim), dir=car.getWorldDirection(new THREE.Vector3());
    assert(Math.abs(dir.x-f.x)<.001 && Math.abs(dir.z-f.z)<.001);
    assert((cam.position.x-v.x)*f.x+(cam.position.z-v.z)*f.z<0);
    assert.equal(bad,0);
    const u=new THREE.Vector3(v.x,0,v.z).project(cam);
    const top=new THREE.Vector3(v.x,2,v.z).project(cam);
    assert.ok(Number.isFinite(u.y+top.y) && draws>0 && tris>0);
  }
}
city.dispose();
import {streets,pedestrians} from '../forgeworks/drive.mjs';
import {initial,interact,gateOpen,command,tick} from '../forgeworks/shift.mjs';
const view=new Function('T','headingForward','headingToYaw',src)({...THREE,WebGLRenderer},headingForward,headingToYaw)({});
let frames=0,maxtri=0;
for(const branch of [0,1]){
 const s=initial(),road=streets(s);
 for(let frame=0;frame<12000&&s.lap<2;frame++){
  const t=frame/30,now=Math.round(1000000+1000*t);
  tick(s,now);
  if(road.near())interact(s,now,t,branch);
  if(!road.auto)road.follow();
  road.move(1/30,0,0,true);
  if(frame%15!==0)continue;
  const v={...road.actor(),t,width:branch?430:1024,height:branch?932:768,dpr:2,speed:road.speed,gate:gateOpen(s),driving:road.driving(),car:road.car(),target:road.target(),trail:road.trail(),people:pedestrians(t,road.actor())};
  view.draw(v);
  const {car,cam,bad,draws,tris}=result;
  const f=headingForward(v.aim), dir=car.getWorldDirection(new THREE.Vector3());
  assert(Math.abs(dir.x-f.x)<.001 && Math.abs(dir.z-f.z)<.001);
  assert((cam.position.x-v.x)*f.x+(cam.position.z-v.z)*f.z<0);
  assert.equal(bad,0);
  maxtri=Math.max(maxtri,tris);
  frames++;
 }
 assert.equal(s.lap,2);
}
view.dispose();
console.log('real streets+city mocked WebGL - 4 laps,',frames,'sampled, peak',maxtri);
