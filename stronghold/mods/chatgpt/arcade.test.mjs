// Run in Node 24. Uses the actual game script, shaders' input geometry, animation
// mixer and GLTFLoader, with stubs only for browser UI, audio and the final GPU draw.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from '../../../lib/three.module.min.js'
import {GLTFLoader} from '../../../lib/GLTFLoader.js'
const root=new URL('../../../',import.meta.url)
const portable=!!process.argv[2]
const page=fs.readFileSync(portable?process.argv[2]:new URL('stronghold.html',root),'utf8')
let code=page.split(portable?'<script>':'<script type="module">')[1].split('</script>')[0]
if(portable)assert(!code.includes('import('))
else {
  globalThis.vendor=THREE
  globalThis.readMesh=async path=>{
    if(globalThis.missing)throw Error('intentional failure')
    const bytes=fs.readFileSync(new URL(path,root))
    return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  }
  code=code.replace("import * as THREE from './lib/three.module.min.js';",'const THREE=vendor;')
    .replace(/async loadGLB\(url\)\{[^\n]+/, "loadGLB:readMesh,")
    .replace("import('./stronghold/mods/index.js')","import(modPath('index.js'))")
    .replace("import('./stronghold/mods/'+p)","import(modPath(p))")
}
let nonce=0
globalThis.modPath=path=>new URL('stronghold/mods/'+path+'?sample='+nonce,root).href
let expectedKey='chatgpt:meridian:tour:v1'
new Function(code)
const ctx=new Proxy({},{get:()=>()=>({addColorStop(){}})})
class Element{
  constructor(){this.children=[];this.firstElementChild={};this.style={};this.classList={toggle:()=>true,add(){},remove(){},contains(){return false}};this.textContent=''}
  getContext(){return ctx}
  addEventListener(){}
  appendChild(e){this.children.push(e);this.firstChild=this.children[0];e.remove=()=>{this.children=this.children.filter(c=>c!==e);this.firstChild=this.children[0]}}
  setAttribute(){}
  remove(){}
}
globalThis.window=globalThis
Object.assign(globalThis,{setTimeout(){},setInterval(){},addEventListener(){},requestAnimationFrame(){},location:{hash:'#qa'},localStorage:{getItem(k){assert.equal(k,expectedKey);return null},setItem(k){assert.equal(k,expectedKey)}},Renderer:class {
  shadowMap={}
  setSize(){}
  getContext(){return {getExtension(){}}}
  setPixelRatio(){}
  getPixelRatio(){return 1}
  setRenderTarget(){}
  render(scene,cam){scene.updateMatrixWorld();cam.updateMatrixWorld();scene.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));}
}})
const faults=[]
const printError=console.error
console.error=(...a)=>{faults.push(a);if(faults.length<5)printError(...a)}
function boot(width,height,search='',fallback=false){
  const ids={}
  nonce++;globalThis.missing=fallback
  globalThis.document={createElement:()=>new Element(),head:new Element(),body:new Element(),getElementById:id=>ids[id]??=new Element()}
  globalThis.innerWidth=width;globalThis.innerHeight=height
  globalThis.__NR=null;delete globalThis.__THREE__;location.search=search;location.hash=search===''?'#qa':'#meridian'
  let s=code.replace('new THREE.WebGLRenderer(', 'new Renderer(')
  if(fallback)s=s.replace("if(!embedded[url])","if(true)")
  new Function(s)()
  const nr=globalThis.__NR
  assert(nr,ids.err?.textContent)
  return {nr,ids}
}
async function load(w,h,search='',fallback=false){
 const result=boot(w,h,search||'?meridian=1',fallback),{nr}=result
 assert.equal(await nr.ready,3);await Promise.all(nr.MODS.map(m=>m.ready))
 const {API,G}=nr,mod=nr.MODS.find(m=>m.id==='chatgpt.arcade'),route=mod.route,scene=API.scene
 nr.step(1/60);nr.render()
 assert(route.loaded && route.hall)
 if(fallback){assert(!route.actor && !G.C.model && !route.hall.model)}
 if(!fallback){
  assert(route.actor && G.C.model && route.hall.model)
  const group=scene.getObjectByName('chatgpt-meridian-span')
  assert(group&&!group.userData.procedural)
  if(!search){
   assert(scene.getObjectByName('chatgpt-shopfronts'))
   assert(scene.getObjectByName('chatgpt-street-life'))
  }
 }
 return {...result,route,mod}
}
async function tour(w,h,fps,search='',fallback=false){
 const {nr,ids,route}=await load(w,h,search,fallback)
 const {API,G,IN}=nr,{C,P}=G,cam=API.camera,T=API.THREE
 const passed=new Set(),clips=new Set()
 const dt=1/fps
 ids['mr-tour'].onclick()
 let old=''
 for(let i=0;i<fps*35;i++){
  nr.step(dt)
  if(route.phase!==old || i%(fps*3)===0){
    if(process.env.DEBUG)console.log(i,route.phase,...[C.x,C.z,C.spd,P.x,P.z,route.hall.height,cam.position.x,cam.position.y,cam.position.z].map(x=>x.toFixed(2)))
    old=route.phase
    nr.render()
  }
  if (route.actor?.model.visible)clips.add(route.actor.clip)
  if (i%3===0 && G.mode==='foot'&&!fallback){
    const point=new T.Vector3(P.x,route.hall.height+1.15,P.z)
    const proj=point.clone().project(cam)
    const delta=point.clone().sub(cam.position)
    const ray=new T.Raycaster(cam.position,delta.clone().normalize(),.14,delta.length()-.2)
    const gallery=API.scene.getObjectByName('chatgpt-arcade')
    const hit=ray.intersectObject(gallery,true)[0]
    assert(Math.abs(proj.x)<.91&&Math.abs(proj.y)<.91,'lost sight of the courier at '+i+' '+route.phase)
    assert(!hit,'interior blocks the line of sight at '+i)
    if(process.env.PROBE && (Math.abs(proj.x)>.83||Math.abs(proj.y)>.87||hit))console.log(i,route.phase,proj.x.toFixed(2),proj.y.toFixed(2),hit?.object?.material?.name||'edge',hit?.distance.toFixed(1))
  }
  passed.add(route.phase)
  if(!route.guided)break
 }
 console.log('tour',w,h,fps,[...passed].join(' '),'height',route.hall.height,[...clips].join('/'))
 if(faults.length)throw faults[0][1]||Error('controller')
 assert(passed.has('view')&&route.hall.level===1&&route.phase==='explore')
 assert(!nr.MODS.some(m=>m.dead))
 return {nr,ids,route}
}
// Walk between the upper two landings under actual joystick input.
function floorLoop({nr,ids,route}){
  const {G}=nr
  const h=route.hall
  function move(d){
    G.camAim=d>0?0:Math.PI
    nr.IN.my=.64
    for(let i=0;i<80;i++)nr.step(1/60)
    nr.IN.my=0
    nr.step(1/60)
  }
  function ride(level,keyboard){
    assert(!ids['mr-ride'].hidden,'ride available')
    if(keyboard)nr.IN.edge.act=true
    else ids['mr-ride'].onclick()
    nr.step(1/60)
    assert(h.trip)
    for(let n=0;n<340;n++){
      nr.step(1/60)
      assert(h.height>=0&&h.height<=9)
      if(n%30===0)nr.render()
    }
    assert.equal(h.level,level)
    assert.equal(h.height,4.5*level)
    assert(!h.trip)
  }
  move(1);ride(2,true);ride(1,false);move(-1);ride(0,true)
  console.log('walk + ride 02 → 03 → 02 → 01 verified',G.P.x,G.P.z)
  assert(h.wall(h.gate+3,h.origin+8,.45))
  assert(!h.wall(h.gate+3,h.origin,.45))
  assert(h.wall(h.gate+19,h.origin,.45))
  assert(nr.hits(h.gate+3,h.origin,.45),'host collision retained outside pedestrian override')
}
if(!portable){
  expectedKey='nr_stronghold_v1'
  const {nr}=boot(720,480)
  await nr.ready
  await Promise.all(nr.MODS.map(m=>m.ready))
  assert.equal(nr.API.review,false)
  assert(!nr.MODS.some(m=>m.id==='chatgpt.arcade'))
  assert(!nr.API.world.footHits)
  nr.step(.016);nr.render()
  expectedKey='chatgpt:meridian:tour:v1'
}
const run=await tour(1280,720,60)
floorLoop(run)
await tour(390,844,30)
await tour(844,390,20)
const host=await tour(1024,576,30,'?meridian=1&look=host')
assert(!host.nr.API.scene.getObjectByName('chatgpt-shopfronts'))
assert(host.nr.API.world.rain.visible)
const lost=await tour(900,600,24,'',true)
assert(lost.nr.API.scene.getObjectByName('chatgpt-meridian-span').userData.procedural)
const manual=await load(844,390)
const {ids,nr,route}=manual
ids['mr-day'].onclick();assert(nr.API.world.rain.visible)
ids['mr-day'].onclick();assert(!nr.API.world.rain.visible)
ids['mr-tour'].onclick();nr.step(.02);nr.IN.keys.w=true
for(let k=0;k<80;k++)nr.step(.02)
assert(!route.guided && nr.G.mode==='car' && nr.G.C.z>61)
nr.IN.keys.w=false
for(let k=0;k<190;k++)nr.step(.02)
nr.IN.edge.act=true;nr.step(.02);assert.equal(nr.G.mode,'foot')
nr.IN.keys.w=true
for(let k=0;k<12;k++)nr.step(.02)
assert.equal(route.actor.clip,'Run')
nr.render()
assert.equal(faults.length,0)
console.log(portable?'Offline':'Repo','walk-through passed, including take-over, dusk, fallback and camera sampling')
