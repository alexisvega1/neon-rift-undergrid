import {readRelay,stamp} from './relay.mjs';
// Forgeworks owns this save only. No DOM, clock reads, storage or rendering here.
export const SAVE_KEY = 'chatgpt:forgeworks:v1';
export const SAVE_VERSION = 1;
export const STAGES = [
  ['Forge', 'Post a finished project or spend saved time.'],
  ['Blade', 'Land a perfect sync at a stop.'],
  ['Street', 'Deliver parts or finish a circuit.'],
  ['Scavenge', 'Collect a relay or help your crew.']
];
export const CREW = [
  {name:'Mothlight', road:'North lift', perk:'Cuts 12s at delivery', side:-1},
  {name:'Kestrel', road:'South yard', perk:'Wider perfect zone', side:1}
];
export const headingForward = aim => ({x:Math.cos(aim),z:Math.sin(aim)});
export const headingToYaw = aim => Math.PI/2-aim;
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const n=(v,lo=0,hi=1e9)=>Number.isFinite(v)?clamp(Math.floor(v),lo,hi):lo;
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(x,z)=>({x,z});
const xs=[-72,-24,24,72], zs=[-48,0,48];
const nodes=xs.flatMap(x=>zs.map(z=>point(x,z)));
const nearest=(list,v)=>list.reduce((a,b)=>Math.abs(v-a)<Math.abs(v-b)?a:b);
export function open(x,z,gate) {
  if(!Number.isFinite(x+z)||Math.abs(x)>77||Math.abs(z)>53)return false;
  if(!gate && Math.abs(x)<2 && Math.abs(z)<9)return false;
  return Math.abs(x-nearest(xs,x))<=5||Math.abs(z-nearest(zs,z))<=5;
}
// Orthogonal paths through the district graph. Rejoin the nearest road center
// from anywhere in a lane. The closed link is absent from both graph and motion.
function link(a,b,gate) {
  if(a.x!==b.x && a.z!==b.z)return false;
  if(a.z===b.z && Math.abs(a.z)<=5 && !gate && Math.min(a.x,b.x)<2 && Math.max(a.x,b.x)>-2)return false;
  const same=(list,x,y)=>Math.max(Math.abs(x-nearest(list,x)),Math.abs(y-nearest(list,x)))<=5 && nearest(list,x)===nearest(list,y);
  return same(zs,a.z,b.z)||same(xs,a.x,b.x)||
    (a.x===b.x && Math.abs(a.x-nearest(xs,a.x))<=5) ||
    (a.z===b.z && Math.abs(a.z-nearest(zs,a.z))<=5);
}
export function route(a,b,gate) {
  const start=point(a.x,a.z), end=point(b.x,b.z);
  const pts=[start,...nodes,end];
  for(const p of [start,end]){
    if(Math.abs(nearest(xs,p.x)-p.x)<=5)pts.push(point(nearest(xs,p.x),p.z));
    if(Math.abs(nearest(zs,p.z)-p.z)<=5)pts.push(point(p.x,nearest(zs,p.z)));
  }
  const dest=nodes.length+1, cost=pts.map(()=>Infinity), prev=[], seen=new Set();
  cost[0]=0;
  for(;;){
    let i=-1;
    for(let j=0;j<pts.length;j++)
      if(!seen.has(j)&&cost[j]<(i===-1?Infinity:cost[i]))i=j;
    if(i<0)throw Error('No road to dispatch point');
    if(i===dest)break;
    seen.add(i);
    for(let j=0;j<pts.length;j++){
      const d=cost[i]+dist(pts[i],pts[j]);
      if(d<cost[j] && link(pts[i],pts[j],gate)){cost[j]=d;prev[j]=i;}
    }
  }
  const path=[];
  for(let i=dest;i!==undefined;i=prev[i])
    if(!path.length||dist(path[0],pts[i])>0.001)path.unshift(pts[i]);
  return path;
}
export function initial(){
  return {v:SAVE_VERSION,rel:readRelay(null,0), x:-69,z:0,aim:0,step:0,supply:0,partner:0,lap:0,level:0,
    job:0,badge:0,bank:0,rep:0,perfect:0,credits:0,assisted:false,reply:0,helper:0,
    epoch:0,last:0,window:0,points:0,stars:0,receipt:'',news:[]};
}
export const gateOpen=s=>s.level>0 && (s.step>=4||s.lap>0);
export function restore(raw,now){
  const s=initial();
  if(!raw||raw.v!==SAVE_VERSION)return s;
  for(const k of ['lap','bank','credits','stars','points','rep','perfect'])s[k]=n(raw[k]);
  s.rel=readRelay(raw.rel,s.lap);
  s.step=n(raw.step,0,5);s.supply=n(raw.supply,0,1);
  s.partner=n(raw.partner,0,1);
  s.level=n(raw.level,0,10);
  if(s.lap>0){s.level=Math.max(1,s.level);s.step=Math.max(1,s.step);}
  if(s.step<2&&!s.lap)s.level=0;
  s.assisted=raw.assisted===true;
  s.epoch=n(raw.epoch,0,now+7200000);
  s.last=n(raw.last,s.epoch,now+7200000);
  s.window=n(raw.window,0,Math.floor((s.last-s.epoch)/180000));
  if(s.step && !s.epoch)s.epoch=now;
  if(!s.step){s.epoch=s.last=s.window=s.points=0;}
  s.job=s.level<10 && (s.level||s.step>=2) ? n(raw.job,0,now+7200000) : 0;
  if(!s.level && s.step>=2&&!s.job)s.job=now+85000;
  if(s.step===5&&!s.level)s.step=4;
  if(s.step===4&&s.level)s.step=5;
  s.badge=n(raw.badge,0,s.level);
  s.helper=n(raw.helper,0,1);
  s.reply=(s.assisted||s.lap>0)&&raw.reply<=s.last+12000?n(raw.reply,0,s.last+12000):0;
  s.receipt=typeof raw.receipt==='string'?raw.receipt.slice(0,120):'';
  s.news=Array.isArray(raw.news)?raw.news.filter(t=>typeof t==='string').slice(0,5).map(t=>t.slice(0,130)):[];
  if(open(raw.x,raw.z,gateOpen(s))) {s.x=raw.x;s.z=raw.z;}
  s.aim=Number.isFinite(raw.aim)?raw.aim%(2*Math.PI):0;
  tick(s,now);
  return s;
}
export function objective(s){
  const dir=CREW[s.partner].side;
  return [
    {x:-62,z:0,title:'Meet your ride',action:'Get in'},
    {x:-24,z:48*dir,title:'Collect the relay',action:'Load relay'},
    {x:72,z:48*dir,title:'Deliver the relay',action:'Deliver'},
    {x:24,z:0,title:s.lap?'Check the east line':'Link the east panel',action:'Sync panel'},
    {x:72,z:s.supply?48:0,title:'Speed up the lift',action:'Run supply'},
    {x:-72,z:0,title:'Cross the open gate',action:'Finish shift'}
  ][s.step];
}
export function atStop(s){return dist(s,objective(s)) <= (s.step?4.6:2.8);}
export const clock=(s,now)=>s.epoch?Math.max(s.last,now):now;
export const left=(s,now)=>Math.max(0,Math.ceil((s.job-clock(s,now))/1000));
export const signal=(s,now)=>s.epoch?180-Math.floor((clock(s,now)-s.epoch)/1000)%180:180;
export function say(s,line){s.news.unshift(line);s.news.length=Math.min(s.news.length,5);}
function score(s,idx,pts){if(s.window%4===idx)s.points+=pts;}
function finish(s){
  const before=gateOpen(s);
  s.level++;s.job=0;
  if(!s.badge)s.badge=s.level;
  else s.bank+=6;
  if(s.step===4)s.step=5;
  say(s,!before&&gateOpen(s)?'East gate open · take the center road home':'Workshop '+s.level+' ready · builder free');
}
export function tick(s,now){
  if(!s.epoch)return;
  s.last=clock(s,now);
  const w=Math.floor((s.last-s.epoch)/180000);
  if(w>s.window){
    if(s.points){
      const stars=s.points>=300?3:s.points>=150?2:1;
      s.stars+=stars;s.bank+=stars*4;
      s.receipt=STAGES[s.window%4][0]+' · '+s.points+' pts · '+stars+' stars · +'+(stars*4)+'s';
      say(s,s.receipt);
    }
    s.window=w;s.points=0;
  }
  if(s.reply && s.last>=s.reply){
    s.reply=0;s.bank+=12;s.rep++;
    say(s,CREW[s.helper].name+' sent back 12s · +1 bond');
  }
  if(s.job&&s.job<=s.last)finish(s);
}
function reduce(s,sec){
  if(!s.job)return;
  s.job-=sec*1000;
  if(s.job<=s.last)finish(s);
}
export const tier=s=>({cost:40*s.level,seconds:Math.round(90*Math.pow(1.38,s.level)*.94)});
export function command(s,key,now){
  tick(s,now);
  if(!s.epoch)return false;
  if(key==='spend'&&s.job&&s.bank){
    const used=Math.min(s.bank,left(s,now));
    s.bank-=used;score(s,0,4*used);say(s,'−'+used+'s · '+s.bank+'s saved');reduce(s,used);
  }else if(key==='post'&&s.badge&&s.window%4===0){
    score(s,0,150+30*s.badge);say(s,'Posted workshop '+s.badge+' to Forge');s.badge=0;
  }else if(key==='help'&&!s.assisted&&!s.reply&&s.bank>=6){
    s.assisted=true;s.helper=s.partner;s.reply=s.last+12000;s.bank-=6;
    score(s,3,100);say(s,'Sent 6s to '+CREW[s.partner].name+' · reply in 12s');
  }else if(key==='upgrade'&&s.level&&s.level<10&&!s.job&&s.credits>=tier(s).cost){
    const {cost,seconds}=tier(s);s.credits-=cost;s.job=s.last+1000*seconds;
    say(s,'Workshop '+(s.level+1)+' started · '+seconds+'s');
  }else return false;
  return true;
}
export function pulse(s,t){
  const position=(1-Math.cos(2*Math.PI*t/2.4))/2;
  const half=s.partner===1?.22:.13;
  return {position,half,perfect:Math.abs(position-.5)<=half};
}
// Each stop needs an explicit interaction. A timed tap gives a bonus. Missing
// the pulse never fails the job or takes anything from the player.
export function interact(s,now,t,partner=0){
  tick(s,now);
  if(!atStop(s))return false;
  if(s.step===0){
    s.epoch=s.last=now;s.partner=n(partner,0,1);s.step=1;
    s.x=-62;s.z=0;s.aim=0;
    say(s,CREW[s.partner].name+' on dispatch · '+CREW[s.partner].road);return true;
  }
  const perfect=pulse(s,t).perfect, step=s.step;
  if(perfect){s.perfect++;score(s,1,150);}
  const extra=perfect?6:0;
  if(step===1){
    if(!s.level)s.job=s.last+85000;
    s.bank+=8+extra;score(s,3,100);s.step=2;
    say(s,(perfect?'Perfect · ':'')+'Relay loaded · +'+(8+extra)+'s saved');
  }else if(step===2){
    s.step=3;score(s,2,120);s.credits+=20;
    const cut=18+(s.partner===0?12:0)+extra;
    if(s.job){
      say(s,(s.partner===0?'Mothlight + you':'Delivery')+' · −'+cut+'s · +20 credits');reduce(s,cut);
    }else{s.bank+=6+extra;say(s,'Delivered · +20 credits · +'+(6+extra)+'s saved');}
  }else if(step===3){
    s.step=s.level?5:4;s.bank+=8+extra;
    say(s,'East link ready · +'+(8+extra)+'s saved');
    reduce(s,18);
    if(!s.lap&&gateOpen(s))say(s,'Gate open · take the shortcut home');
  }else if(step===4){
    s.supply=1-s.supply;score(s,2,60);say(s,'Supply drop · −'+(30+extra)+'s');reduce(s,30+extra);
  }else if(step===5){
    score(s,2,180);s.lap++;stamp(s);s.step=1;s.credits+=40;s.bank+=10+extra;
    say(s,'Shift '+s.lap+' complete · +40 credits · +'+(10+extra)+'s saved');
    s.partner=1-s.partner;s.assisted=false;
  }
  return true;
}
