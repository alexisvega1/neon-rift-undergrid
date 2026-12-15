// Run the real page controller against deterministic clock, DOM, canvas and
// storage stand-ins. This validates handlers and state only, never GPU output.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SAVE_KEY} from '../forgeworks/shift.mjs';
const html=fs.readFileSync(new URL('../forgeworks.html',import.meta.url),'utf8');
const context=new Proxy({},{get:(_,name)=>name==='createLinearGradient'||name==='createRadialGradient'?
  ()=>({addColorStop(){}}):()=>{}});
class Element {
  constructor(){this.style={};this.dataset={};this.textContent='';this.classList={toggle(){}};}
  click(){if(!this.disabled)this.onclick();}
  showModal(){this.open=true;}
  close(){this.open=false;}
  getContext(){return context;}
  setPointerCapture(){}
  getBoundingClientRect(){return {width:100,height:100,left:0,top:0};}
  setAttribute(){}
  removeAttribute(){}
  replaceChildren(...children){this.children=children;}
}
let frame,mark=performance.now(),events={},count=0;
let now=Date.UTC(2026,11,15,9);
Date.now=()=>now;
const store=new Map([['neonrift_save_v1','original'],['nr_stronghold_v1','stronghold']]);
const listeners=(k,v)=>events[k]=v;
const ids=Object.fromEntries([...html.matchAll(/ id="chatgpt-(.*?)"/g)].map(m=>[m[1],new Element()]));
Object.assign(globalThis,{
  window:{addEventListener:listeners},location:{hash:'#qa'},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
  document:{getElementById:id=>ids[id.replace(/^chatgpt-/,'')],createElement:()=>new Element(),addEventListener:listeners},
  requestAnimationFrame:fn=>frame=fn,innerWidth:390,innerHeight:844,devicePixelRatio:2
});
function advance(times=1){
  while(times--){now+=50;mark+=50;frame(mark);}
}
function check(name,condition){assert.ok(condition,name);count++;}
await import('../forgeworks/game.mjs?qa');
advance();
const {road,s}=window.__TEST.chatgptForgeworks;
function travel(){
  ids.go.click();
  for(let i=0;i<700&&!road.near();i++)advance();
  assert.ok(road.near());advance();
}
check('opening action',ids.go.textContent==='Follow route'&&!s.epoch);
travel();ids.go.click();
check('choose partner',ids.board.open&&!ids.choose.hidden&&ids.desk.hidden);
ids.south.click();advance();
check('enter car',road.driving()&&s.partner===1&&!ids.board.open&&s.step===1);
ids.park.click();advance();
check('leave car',road.walking&&ids.park.hidden);
ids.go.click();advance();
check('get back in',road.driving());
travel();ids.go.click();advance();
check('load relay',s.job>now&&s.bank>=8&&s.step===2);
ids.crew.click();advance();
check('display timer',ids.board.open&&!ids.desk.hidden&&ids.ledger.textContent.includes('credits'));
ids.help.click();advance();const balance=s.bank;
check('request one assist',ids.help.disabled&&s.reply===now+11950);
ids.close.click();
travel();ids.go.click();advance();
check('delivery',s.step===3&&s.credits===20);
advance(245);
check('reciprocal help',s.rep===1&&s.bank===balance+12);
travel();ids.go.click();advance();
if(s.job){ids.quick.click();advance();}
if(s.step===4){travel();ids.go.click();advance();}
check('shortcut unlocked',s.step===5&&road.target().x===-72);
travel();ids.go.click();advance();ids.crew.click();
check('shift code',s.lap===1&&ids.send.textContent.includes('South yard'));
ids.code.value=ids.send.textContent.split(' · ').at(-1);
ids.receive.onsubmit({preventDefault(){}});
check('refuse own code',ids.answer.textContent.includes('another'));
ids.upgrade.click();advance();
check('second workshop',s.credits===20&&s.job>now);
ids.post.click();advance();
check('held claim can post with builder busy',s.points>=180&&!s.badge&&s.job>now);
ids.close.click();
const before=s.bank;now=s.epoch+720000;events.visibilitychange();advance();
check('resume across four windows',s.window===4&&s.bank>=before+8&&s.stars>=2);
events.pagehide();check('QA save disabled',store.size===2);
location.hash='';
await import('../forgeworks/game.mjs?normal');
advance();ids.pad.onpointerdown({pointerId:5,clientX:90,clientY:50});
advance(24);ids.pad.onpointerup({pointerId:5});events.pagehide();
check('move by stick and save',JSON.parse(store.get(SAVE_KEY)).x>-69);
store.set(SAVE_KEY,'another tab');advance(60);
check('stale session stops writing',store.get(SAVE_KEY)==='another tab'&&ids.status.textContent.includes('reload'));
store.set(SAVE_KEY,'{"v":99}');
await import('../forgeworks/game.mjs?future');
advance(45);
check('future save preserved',store.get(SAVE_KEY)==='{"v":99}');
check('adjacent saves unchanged',store.size===3&&store.get('neonrift_save_v1')==='original'&&store.get('nr_stronghold_v1')==='stronghold');
console.log('forgeworks-ui.test: '+count+' passed, 0 failed');
