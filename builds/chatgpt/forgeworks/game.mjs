import {SAVE_KEY,SAVE_VERSION,restore,tick,command,gateOpen,left,signal,CREW,STAGES,
  clock,pulse,interact,tier,dist,say} from './shift.mjs';
import {accept,ticket,createId} from './relay.mjs';
import {streets,pedestrians} from './drive.mjs';
import {createMap} from './map.mjs';
const $=id=>document.getElementById("chatgpt-"+id);
const label=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v;};
function status(line){$('status').hidden=false;label('status',line);}
const qa=location.hash.includes('qa');
let writable=!qa,raw=null,lastSaved=null;
if(!qa)try{
  lastSaved=localStorage.getItem(SAVE_KEY);
  raw=JSON.parse(lastSaved);
  if(raw&&raw.v!==SAVE_VERSION){writable=false;status('Unknown save version · session only');}
}catch{writable=false;status('Storage unavailable · session only');}
const s=restore(raw,Date.now()),road=streets(s);
if(!s.rel.id)s.rel.id=createId(crypto.getRandomValues(new Uint32Array(1))[0]);
function save(){
  if(!writable)return;
  try{
    if(localStorage.getItem(SAVE_KEY)!==lastSaved){
      writable=false;status('Another session saved · reload this tab');return;
    }
    const data=JSON.stringify(s);
    if(data!==lastSaved){localStorage.setItem(SAVE_KEY,data);lastSaved=data;}
  }catch{writable=false;status('Session only · save unavailable');}
}
let canvas=$('street'),renderer=createMap(canvas),third=false,loading=false;
let t=0,toastUntil=0,prior=performance.now(),lastSave=0;
let audio=null,audible=false,pressed=new Set(),padId=null,stickX=0,stickY=0;
function toast(line){
  label('toast',line);$('toast').hidden=false;toastUntil=t+3;
}
function ping(hz=780){
  if(!audible||!audio)return;
  const osc=audio.createOscillator(),g=audio.createGain();
  const when=audio.currentTime;
  osc.frequency.value=hz;osc.type='sine';
  g.gain.setValueAtTime(.06,when);g.gain.exponentialRampToValueAtTime(.0001,when+.17);
  osc.connect(g).connect(audio.destination);osc.start();osc.stop(when+.18);
}
$('sound').onclick=()=>{
  try{
    audible=!audible;
    if(audible){audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();ping();}
    $('sound').setAttribute('aria-pressed',String(audible));
    $('waves').setAttribute('d',audible?'M16 8q4 4 0 8M19 5q7 7 0 14':'m16 9 6 6m0-6-6 6');
  }catch{audible=false;toast('Audio unavailable');}
};
async function mode(){
  const want=location.hash.includes('3dcity');
  if(want===third||loading)return;
  loading=true;$('mode').disabled=true;
  const next=canvas.cloneNode(false);
  try{
    const nextView=want?(await import('./city.mjs')).createCity(next):createMap(next);
    nextView.draw(view());
    const old=renderer;
    canvas.replaceWith(next);canvas=next;renderer=nextView;third=want;
    old.dispose();
    if(want)next.addEventListener('webglcontextlost',e=>{
      if(canvas===next){e.preventDefault();fallback();}
    },{once:true});
  }catch(err){
    console.warn('View unavailable',err);
    if(want)fallback();
  }finally{
    loading=false;$('mode').disabled=false;label('mode',third?'2D':'3D');
    if(third!==location.hash.includes('3dcity'))mode();
  }
}
function fallback(){
  location.hash=qa?'qa':'map';
  toast('3D unavailable · using street map');
  if(!loading)mode();
}
$('mode').onclick=()=>{location.hash=(third?'map':'3dcity')+(qa?'-qa':'');};
window.addEventListener('hashchange',mode);
const dlg=$('board');
function format(n){return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function refreshDesk(now){
  const mate=CREW[s.partner],st=STAGES[s.window%4],u=tier(s),r=left(s,now);
  const code=ticket(s);
  label('send',code?'Your last shift · '+CREW[s.rel.route].road+' · '+code:'Finish a shift to earn a code you can share.');
  label('lap',String(s.lap+1));
  label('gate',gateOpen(s)?'Gate open':'Gate locked');
  label('details',mate.name+' · '+mate.road+' · '+mate.perk+'. Bond '+s.rep+'.');
  label('ledger',s.bank+'s saved · '+s.credits+' credits · '+s.stars+' stars');
  const button=(id,line,enable)=>{label(id,line);$(id).disabled=!enable;};
  button('help',s.reply?CREW[s.helper].name+' · '+Math.ceil((s.reply-clock(s,now))/1000)+'s':s.assisted?'Help sent':'Send 6s · get 12s',!s.assisted&&!s.reply&&s.bank>=6);
  button('spend',s.job?'Use '+Math.min(s.bank,r)+'s of '+r+'s':'No active timer',!!s.job&&s.bank>0);
  button('post',s.badge?(s.window%4?'Held for Forge':'Post · +'+(150+30*s.badge)+' pts'):'No claim held',s.badge&&s.window%4===0);
  button('upgrade',s.level===10?'Level 10 · max':s.job?'Building L'+(s.level+1):!s.level?'Load relay first':'L'+(s.level+1)+' · '+u.cost+' credits',s.level>0&&s.level<10&&!s.job&&s.credits>=u.cost);
  label('stage',st[0]+' · '+format(signal(s,now))+' · '+s.points+' pts');
  label('tip',st[1]+' Stars at 1 / 150 / 300 points.');
  label('earned',s.receipt?'Last result · '+s.receipt:'');
  if($('log').dataset.key!==JSON.stringify(s.news)){
    $('log').dataset.key=JSON.stringify(s.news);
    $('log').replaceChildren(...s.news.map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
  }
}
function clearInputs(){
  pressed.clear();padId=null;stickX=stickY=0;$('thumb').style.transform='';
}
function board(){
  if(dlg.open){dlg.close();return;}
  road.stop();clearInputs();
  $('choose').hidden=!!s.step;$('desk').hidden=!s.step;
  dlg.setAttribute('aria-label',s.step?'Crew and rewards':'Pick a partner');
  dlg.removeAttribute('aria-labelledby');
  label('answer','');
  if(s.step)refreshDesk(Date.now());
  dlg.showModal();
}
$('close').onclick=()=>dlg.close();
$('crew').onclick=()=>{
  if(!s.step&&!road.near()){
    if(!road.auto)road.follow();
    toast('Meet the coupe to choose your crew');
  }else board();
};
function act(partner){
  road.stop();
  if(interact(s,Date.now(),t,partner)){
    if(dlg.open)dlg.close();
    ping(s.step===1?980:730);save();toast(s.news[0]);
  }
}
$('receive').onsubmit=e=>{
  e.preventDefault();
  tick(s,Date.now());
  const issue=accept(s,$('code').value);
  if(issue){label('answer',issue);return;}
  $('code').value='';
  const msg='Driver assist · '+CREW[s.partner].road+' · +12s';
  say(s,msg);
  label('answer',msg);ping();save();refreshDesk(Date.now());
};
$('north').onclick=()=>act(0);
$('south').onclick=()=>act(1);
function execute(key){
  const now=Date.now();
  if(command(s,key,now)){save();ping(900);toast(s.news[0]);}
  if(dlg.open)refreshDesk(now);
}
for(const key of ['spend','post','upgrade','help'])$(key).onclick=()=>execute(key);
$('quick').onclick=()=>execute($('quick').dataset.action);
function park(){
  if(road.park()){clearInputs();ping(440);save();}
  else if(road.walking)toast('Move closer to your car');
}
$('park').onclick=park;
function go(){
  if(dlg.open)return;
  if(!road.near()){road.follow();return;}
  if(road.walking){park();return;}
  if(!s.step){board();return;}
  act();
}
$('go').onclick=go;
const pad=$('pad');
function drag(e){
  if(e.pointerId!==padId)return;
  const box=pad.getBoundingClientRect(),r=box.width*.34;
  const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
  const mag=Math.max(Math.hypot(x,y),r);
  stickX=x/mag;stickY=-y/mag;
  if(Math.hypot(stickX,stickY)<.08)stickX=stickY=0;
  $('thumb').style.transform='translate('+stickX*r+'px,'+(-stickY*r)+'px)';
}
pad.onpointerdown=e=>{
  if(padId!==null)return;
  padId=e.pointerId;pad.setPointerCapture(padId);drag(e);
};
pad.onpointermove=drag;
pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{if(e.pointerId===padId)clearInputs();};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target===$('code'))return;
  const k=e.key.toLowerCase();
  if(dlg.open){if(k==='c'&&!e.repeat)dlg.close();return;}
  if(!['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d','e','c','f',' '].includes(k))return;
  e.preventDefault();pressed.add(k);
  if(e.repeat)return;
  if(k==='e'||k===' ')go();
  if(k==='c')$('crew').click();
  if(k==='f')park();
});
window.addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()));
window.addEventListener('blur',clearInputs);
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{
  clearInputs();prior=performance.now();tick(s,Date.now());save();
});
function view(){
  const p=road.actor();
  return {width:innerWidth,height:innerHeight,dpr:Math.min(devicePixelRatio||1,2),t,
    x:p.x,z:p.z,aim:p.aim,speed:road.speed,driving:road.driving(),
    car:road.car(),gate:gateOpen(s),target:road.target(),trail:road.trail(),people:pedestrians(t,p)};
}
function paint(now,v){
  const near=road.near(),st=STAGES[s.window%4],ready=near&&s.step&&!road.walking;
  label('goal',v.target.title);
  const len=v.trail.slice(1).reduce((a,b,i)=>a+dist(v.trail[i],b),0);
  const state=!s.step?(near?'Choose your partner':'Follow the gold trail'):
    s.job?'Build · '+left(s,now)+'s':gateOpen(s)?'Open · Shift '+(s.lap+1):s.level?'Link required':CREW[s.partner].road;
  label('detail',state+'  /  '+(near?'Arrived':Math.ceil(len)+' m'));
  label('wallet',s.bank+'s');
  $('park').hidden=!road.driving();
  $('signal').hidden=!s.step;
  label('signal',st[0]+' · '+format(signal(s,now))+' · '+s.points+' pts');
  const quick=s.job&&s.bank?'spend':s.badge&&s.window%4===0?'post':'';
  $('quick').hidden=!quick;$('quick').dataset.action=quick;
  if(quick)label('quick',quick==='spend'?'Use '+Math.min(s.bank,left(s,now))+'s':'Post Forge claim');
  label('go',near?v.target.action:road.auto?'Take control':'Follow route');
  $('go').classList.toggle('chatgpt-active',road.auto&&!near);
  label('hint',near?(ready?'E · Sync':'E · Enter'):road.auto?'Steer to override':third?'Turn + accelerate':'Drag to steer');
  $('pulse').hidden=!ready;
  if(ready){
    const {position,half}=pulse(s,t);
    $('sweet').style.width=half*200+'%';$('needle').style.left=position*100+'%';
  }
  if(t>=toastUntil)$('toast').hidden=true;
  if(dlg.open&&s.step)refreshDesk(now);
}
function frame(mark){
  const dt=Math.min(.075,Math.max(0,(mark-prior)/1000));
  prior=mark;t+=dt;
  const now=Date.now(),oldNews=s.news[0];
  tick(s,now);
  if(s.news[0]!==oldNews){toast(s.news[0]);ping();save();}
  const held=(a,b)=>Number(pressed.has(a)||pressed.has(b));
  if(!dlg.open&&!document.hidden){
    const x=stickX||held('d','arrowright')-held('a','arrowleft');
    const y=stickY||held('w','arrowup')-held('s','arrowdown');
    road.move(dt,x,y,third);
  }
  if(t-lastSave>2){lastSave=t;save();}
  const v=view();
  try{renderer.draw(v);}catch(err){if(!third)throw err;fallback();}
  paint(now,v);requestAnimationFrame(frame);
}
if(qa){
  status('QA · isolated session');
  window.__TEST={chatgptForgeworks:{s,road,view,go,execute,visualMode:()=>third?'3d':'2d'}};
}
save();mode();requestAnimationFrame(frame);
