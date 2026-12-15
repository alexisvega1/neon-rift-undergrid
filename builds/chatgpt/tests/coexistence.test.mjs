// Exercise the shipped mods against the Stronghold event bus. All scores and
// awards must equal the control run that loads Incursion alone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=path=>fs.readFileSync(new URL('../../../'+path,import.meta.url),'utf8');
const load=async path=>(await import('data:text/javascript;base64,'+
  Buffer.from(read(path)).toString('base64'))).default;
const THREE=await import('data:text/javascript;base64,'+
  Buffer.from(read('lib/three.module.min.js')).toString('base64'));
const mods=await load('stronghold/mods/index.js');
const lights='chatgpt/signal-lights.js',incursion='claude/incursion.js';
const html=read('stronghold.html');
const bus=html.slice(html.indexOf('const BUS='),html.indexOf('let S;',html.indexOf('const BUS=')));
const {headingToYaw,headingForward}=await import('../forgeworks/shift.mjs');
let n=0;
function check(label,value){assert.ok(value,label);n++;}
check('both mods present, no duplicate paths',mods.includes(lights)&&mods.includes(incursion)&&new Set(mods).size===mods.length);
check('mod is self-contained',!/^import\b/m.test(read('stronghold/mods/'+lights)));
async function run(withLights) {
  const events=new Function(bus+';return {on,emit}')();
  const scene=new THREE.Scene(),data={},G={P:{x:5,z:-3},C:{x:6,z:1,aim:0,spd:28},out:[],en:[],mode:'foot'};
  const prizes=[],noop=()=>{};
  let writes=0;
  const api={...events,THREE,scene,G,version:1,headingToYaw,headingForward,
    S:{lv:{lab:1}},stage:()=>({idx:0}),store:key=>data[key]??={},
    persist(){writes++;},beam:()=>new THREE.Group(),fmtT:String,crew:()=>['Mothlight'],
    SFX:{warn:noop,win:noop},dist2:(x,z,X,Z)=>Math.hypot(x-X,z-Z),give:r=>prizes.push(r),
    hits:()=>false,spawnEnemyAt:(o,kind,x,z)=>G.en.push({o,kind,x,z}),
    toast:noop,status:noop,feed:noop,closePanel:noop,sparks:noop,hitEnemy:noop};
  const active=[];
  for(const file of mods.filter(x=>x===incursion||withLights&&x===lights)){
    const m=await load('stronghold/mods/'+file);m.init(api);active.push(m);
  }
  const drill=active.find(m=>m.id==='claude.incursion');
  const fx=active.find(m=>m.id==='chatgpt.signal-lights');
  check('Incursion starts',drill._start());
  const root=scene.getObjectByName('chatgpt-signal-lights');
  let waves=0,ended=0;
  api.on('incursion:wave',()=>{waves++;if(fx)check('ring on wave',root.children[0].visible);});
  api.on('incursion:end',k=>ended=k);
  for(let i=0;i<2000&&drill._state();i++){
    for(const m of active)m.update(.05);
    for(const e of G.en)e.dead=true;
  }
  check('full defence',waves===5&&ended===5&&prizes.length===5);
  const snapshot={prizes,writes,incursion:{...data[drill.id]},enemies:G.en.length};
  if(fx){
    const [halo,trail]=root.children;
    G.mode='car';api.emit('stage',2,2);fx.update(.02);
    check('stage tint and wake behind coupe',trail.visible&&trail.position.x<G.C.x&&trail.children[0].material.color.getHex()===0x44dfff);
    api.emit('run',3);fx.update(.02);
    check('medal pulse',halo.visible&&halo.position.x===G.C.x&&halo.position.z===G.C.z);
    G.mode='foot';fx.update(2);
    check('effects expire',!trail.visible&&!halo.visible);
    api.emit('claim','core',609);check('claim feedback',halo.visible&&halo.position.x===G.P.x);
    fx.tab.act('toggle');api.emit('liberate');fx.update(.02);
    check('disabled survives later events',!root.visible&&!halo.visible&&!data[fx.id].enabled);
    check('one settings write',writes===snapshot.writes+1);
    check('only owned storage changed',Object.keys(data).length===2);
    fx.tab.act('toggle');api.emit('down');check('reset on down',root.visible&&!halo.visible);
  }
  return snapshot;
}
assert.deepEqual(await run(true),await run(false));n++;
console.log('coexistence.test: '+n+' passed, 0 failed');
