// Node 22+ with the repository's vendored r165 GLTFLoader. No WebGL context.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from '../../../lib/three.module.min.js';
import {GLTFLoader} from '../../../lib/GLTFLoader.js';
import manifest from '../index.js';
const root=new URL('../../../',import.meta.url);
const read=path=>fs.readFileSync(new URL(path,root));
const loader=new GLTFLoader();
const loadGLB=async path=>{
  const data=read(path);
  return loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
};
let checks=0;
function test(label,ok) {assert.ok(ok,label);checks++;}
const html=read('stronghold.html').toString();
const pure=html.slice(html.indexOf('/* ==== PURE BEGIN ===='),html.indexOf('/* ==== PURE END ===='));
const {headingForward,blockMid,roadMid,ROAD}=Function(pure+';return {headingForward,blockMid,roadMid,ROAD}')();
const swap=html.match(/setCarModel\(obj\)\{[^\n]+?\},stage:/)[0].split(',stage:')[0];
const path='chatgpt/meridian.js';
test('mod listed once',manifest.filter(s=>s===path).length===1);
test('self-contained mod',!/^import\b/m.test(read('stronghold/mods/'+path).toString()));
const triangleCount=g=>{let tris=0;g.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?.count || o.geometry.attributes.position.count)/3;});return tris;};
async function run(id,env=null) {
  const {default:mod}=await import('./meridian.js?case='+id);
  const scene=new THREE.Scene(), carGroup=new THREE.Group(), original=new THREE.Mesh();
  carGroup.add(original);scene.add(carGroup);scene.environment=env;
  const G={C:{g:carGroup,x:13,z:17,aim:0,spd:0},mode:'foot'};
  const swapBody=Function('G','return ({'+swap+'}).setCarModel;')(G);
  const api={version:3,G,scene,THREE,grid:{blockMid,roadMid,ROAD},headingForward,setCarModel:swapBody,
    hits:(x,z)=>id!=='open'&&Math.abs(x-roadMid(4))>12.31,loadGLB:async url=>{
      if(id==='absent') throw Error('intentional missing asset');
      if(id==='malformed') return {scene:new THREE.Group()};
      return loadGLB(url);
    }};
  const completed=await mod.init(api);
  test('assets settled '+id,completed.every(x=>x.status==='fulfilled'));
  return {mod,api,G,scene,original,span:scene.getObjectByName('chatgpt-meridian-span')};
}
const {mod,api,G,scene,original,span}=await run('initial');
const body=G.C.model;
test('loader replaced original car',body && body.parent===G.C.g && !original.visible);
test('actual coupe triangle count',triangleCount(body.children[0])===63922);
test('bridge triangle count',triangleCount(span)===1644);
const box=new THREE.Box3().setFromObject(body.children[0],true);
test('wheels grounded',Math.abs(box.min.y)<.0001);
test('within procedural car length',Math.abs(box.max.z-2.15)<.0001 && Math.abs(box.min.z+2.15)<.0001);
const front=body.getObjectByName('Wheel_FL'),back=body.getObjectByName('Wheel_RL');
test('native front points +Z',front.position.z>0&&back.position.z<0);
const bridgeBox=new THREE.Box3().setFromObject(span,true);
test('bridge overhead',bridgeBox.min.y>=7.999 && span.position.z===61);
test('bridge securely enters walls',bridgeBox.min.x<roadMid(4)-12.31&&bridgeBox.max.x>roadMid(4)+12.31);
test('chrome has local reflection',!scene.environment && body.getObjectByProperty('isMesh',true));
let mercury;
body.traverse(o=>{if (o.material?.name==='Mercury')mercury=o.material;});
test('probe installed',mercury.envMap?.isTexture);
scene.environment=new THREE.Texture();
G.mode='car';G.C.x+=1;mod.update(.05);
test('world probe takes priority',mercury.envMap===null);
const angle=front.rotation.x;
test('real wheel motion',angle>2&&angle<3.1&&back.rotation.x===angle);
G.C.x-=1;mod.update(.05);test('reverse rolls back',Math.abs(front.rotation.x)<1e-5);
G.C.x+=30;mod.update(.05);test('teleport ignored',Math.abs(front.rotation.x)<1e-5);
api.setCarModel(null);mod.update(.05);
test('core can restore original',original.visible&&!body.parent&&!G.C.model);
for(const id of ['absent','malformed']) {
  const res=await run(id);
  test('car fallback '+id,res.original.visible && !res.G.C.model);
  test('bridge fallback '+id,res.span.userData.procedural && triangleCount(res.span)===36);
}
const open=await run('open',new THREE.Texture());
test('no floating span if walls missing',!open.span&&!!open.G.C.model);
for(const [asset,tris,width,height,depth] of [['fold',2703,12,4.4,1.2835],['palm',4242,5.9496,7.98794,5.8202]]) {
  const {scene:object}=await loadGLB('./assets/chatgpt/'+asset+'.glb');
  const bounds=new THREE.Box3().setFromObject(object,true), extents=bounds.getSize(new THREE.Vector3());
  test(asset+' primitives load',triangleCount(object)===tris);
  test(asset+' base on sidewalk',Math.abs(bounds.min.y)<.001);
  test(asset+' extents',extents.distanceTo(new THREE.Vector3(width,height,depth))<.001);
}
console.log('Meridian model checks passed:',checks);
