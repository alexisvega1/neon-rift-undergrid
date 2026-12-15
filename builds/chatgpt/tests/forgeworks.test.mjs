// Independent of the legacy game and browser. Run with node builds/chatgpt/tests/forgeworks.test.mjs.
import assert from 'node:assert/strict';
import {
  SAVE_KEY, SAVE_VERSION, STAGES, CREW, headingForward, headingToYaw,
  dist, open, route, initial, gateOpen, restore, objective, atStop,
  clock, left, signal, say, tick, tier, command, pulse, interact
} from '../forgeworks/shift.mjs';

const start = Date.UTC(2026,11,15,12), windowMs = 180_000;
const at = sec => start + sec*1000;
const copy = obj => JSON.parse(JSON.stringify(obj));
let passed = 0;
function test(name, fn) {
  try { fn(); passed++; }
  catch (error) { console.error('FAIL:',name); throw error; }
}
function stop(s, sec=0, phase=0, partner=0) {
  const {x,z}=objective(s);
  Object.assign(s,{x,z});
  assert.ok(interact(s,at(sec),phase,partner),'expected stop to accept interaction');
}
function ride(partner=0) { const s=initial(); stop(s,0,0,partner); return s; }
function loaded(partner=0) { const s=ride(partner); stop(s); return s; }
function firstLap() {
  const s=loaded();
  stop(s,10); stop(s,20); stop(s,30); stop(s,40);
  assert.equal(s.lap,1);
  return s;
}
const length = path => path.slice(1).reduce((total,p,i)=>total+dist(p,path[i]),0);

test('dedicated save key and isolated initial state',()=>{
  assert.equal(SAVE_KEY,'chatgpt:forgeworks:v1');
  const s=initial(); s.news.push('test');
  assert.deepEqual(initial().news,[]);
  assert.equal(initial().v,SAVE_VERSION);
});
test('orientation contract holds across the circle',()=>{
  for(let i=-32;i<=32;i++) {
    const theta=Math.PI*i/16, f=headingForward(theta), yaw=headingToYaw(theta);
    assert.ok(Math.abs(f.x-Math.sin(yaw))<1e-10 && Math.abs(f.z-Math.cos(yaw))<1e-10);
  }
});
test('bounds, building interiors, road edges and barrier',()=>{
  for (const gate of [false,true]) {
    for(const [x,z] of [[78,0],[0,54],[-78,0],[-72,-54],[48,30],[NaN,0],[72,Infinity]])
      assert.equal(open(x,z,gate),false);
    for(const [x,z] of [[77,53],[-77,-53],[2,0],[-2,0],[24,35],[-5,-48]])
      assert.ok(open(x,z,gate));
    for(const x of [-1.99,0,1.99])for(const z of [-5,0,5])assert.equal(open(x,z,gate),gate);
  }
});
test('gate changes the shortest drive home and its reverse',()=>{
  const a={x:24,z:0}, b={x:-72,z:0};
  for(const [from,to] of [[a,b],[b,a]]) {
    assert.equal(length(route(from,to,false)),192);
    assert.equal(length(route(from,to,true)),96);
  }
  assert.deepEqual(route(a,a,false),[a]);
});
test('guidance stays on roads from sampled lane offsets and intersections',()=>{
  let paths=0;
  const targets = [[-62,0],[-24,-48],[-24,48],[72,-48],[72,48],[24,0],[72,0],[-72,0]];
  for(const gate of [false,true])for(let x=-77;x<=77;x+=7)for(let z=-53;z<=53;z+=5) {
    if(!open(x,z,gate))continue;
    for(const [tx,tz] of targets) {
      const from={x,z}, to={x:tx,z:tz}, path=route(from,to,gate);
      assert.deepEqual(path[0],from);
      assert.deepEqual(path.at(-1),to);
      for(let i=1;i<path.length;i++) {
        const a=path[i-1], b=path[i], steps=Math.ceil(dist(a,b));
        assert.ok((a.x===b.x || a.z===b.z) && steps>0);
        for(let j=0;j<=steps;j++) {
          const px=a.x+(b.x-a.x)*j/steps, pz=a.z+(b.z-a.z)*j/steps;
          assert.ok(open(px,pz,gate),'guidance crosses a closed tile');
        }
      }
      paths++;
    }
  }
  assert.ok(paths>2500);
});
test('title is untimed and commands require entry',()=>{
  const s=initial();
  tick(s,at(900));
  for(const key of ['spend','upgrade','post','help','other'])assert.ok(!command(s,key,at(900)));
  assert.equal(signal(s,at(900)),180);
  assert.ok(!atStop(s) && !interact(s,at(900),0));
  assert.deepEqual(s,initial());
});
test('non-overlapping stops require explicit action',()=>{
  const s=ride(1);
  assert.equal(s.epoch,start);
  assert.equal(s.step,1);
  assert.equal(interact(s,start,0),false);
  const {x,z}=objective(s);
  Object.assign(s,{x:x+4.61,z});
  assert.ok(!atStop(s));
  s.x=x+4.59;
  tick(s,at(30));
  assert.ok(atStop(s) && s.step===1);
});
test('pulse rewards both crossings and the wider south window',()=>{
  const north=ride(), south=ride(1);
  for(const t of [.6,1.8,3,4.2])assert.ok(pulse(north,t).perfect);
  for(const t of [0,1.2,2.4])assert.ok(!pulse(south,t).perfect);
  assert.ok(!pulse(north,.45).perfect && pulse(south,.45).perfect);
  assert.ok(pulse(north,0).half<pulse(south,0).half);
});
test('perfect relay awards extra seconds even outside Blade',()=>{
  const s=ride(); stop(s,0,.6);
  assert.deepEqual([s.bank,s.perfect,s.points],[14,1,0]);
});
for(const partner of [0,1]) {
  test(CREW[partner].name+' dispatch, delivery, sync and supply loop',()=>{
    const s=ride(partner), z=partner ? 48 : -48;
    assert.equal(objective(s).z,z);
    stop(s);
    assert.deepEqual([objective(s).z,s.bank,left(s,start)],[z,8,85]);
    stop(s);
    assert.deepEqual([s.step,s.credits,left(s,start)],[3,20,partner?67:55]);
    stop(s);
    assert.deepEqual([s.step,s.bank,gateOpen(s)],[4,16,false]);
    const seen=[];
    for(let i=0;i<2;i++){seen.push(objective(s).z);stop(s);}
    assert.deepEqual(seen,[0,48]);
    assert.deepEqual([s.step,s.level,s.badge,s.job,gateOpen(s)],[5,1,1,0,true]);
    stop(s);
    assert.deepEqual([s.lap,s.step,s.credits,s.bank,s.partner],[1,1,60,26,1-partner]);
    assert.ok(gateOpen(s));
  });
}
test('passive workshop completion requires the east link to open the gate',()=>{
  const s=loaded();
  tick(s,at(85));
  assert.ok(s.level===1 && !gateOpen(s));
  stop(s,86);
  assert.ok(s.bank===14 && s.step===3 && !gateOpen(s));
  stop(s,87);
  assert.ok(s.step===5 && gateOpen(s));
});
test('time alone opens a linked gate and cancels the supply stop',()=>{
  const s=loaded(); stop(s); stop(s);
  assert.equal(left(s,start),37);
  tick(s,at(36.999)); assert.equal(s.step,4);
  tick(s,at(37)); assert.equal(s.step,5);
  assert.equal(objective(s).x,-72);
  assert.ok(!interact(s,at(37),0));
});
test('later shifts keep the gate open and never restart the free workshop',()=>{
  const s=firstLap();
  for(let lap=2;lap<=5;lap++) {
    for(const step of [1,2,3,5]) {
      assert.equal(s.step,step);
      stop(s,lap*25);
      assert.ok(gateOpen(s) && !s.job);
    }
    assert.equal(s.lap,lap);
    assert.equal(s.credits,lap*60);
  }
});
test('paid upgrade deducts once even with a pending Forge badge',()=>{
  const s=firstLap(), {cost,seconds}=tier(s);
  assert.deepEqual([cost,seconds],[40,117]);
  assert.ok(command(s,'upgrade',at(40)));
  assert.equal(s.credits,20);
  assert.equal(left(s,at(40)),117);
  assert.ok(!command(s,'upgrade',at(41)));
  const previous=s.bank;
  tick(s,at(157));
  assert.deepEqual([s.level,s.job,s.badge,s.bank],[2,0,1,previous+6]);
  assert.ok(!command(s,'upgrade',at(157)));
});
test('level cap, insufficient funds and invalid commands protect the wallet',()=>{
  const s=firstLap();
  s.credits=39; assert.ok(!command(s,'upgrade',at(40)));
  s.level=10; s.credits=900;
  const before=copy(s);
  assert.ok(!command(s,'upgrade',at(40)) && !command(s,'unknown',at(40)));
  assert.deepEqual(s,before);
});
test('spending returns all unused whole seconds and never pays twice',()=>{
  const s=loaded();
  assert.equal(left(s,at(82.5)),3);
  assert.ok(command(s,'spend',at(82)));
  assert.deepEqual([s.bank,s.points,s.job,s.badge],[5,12,0,1]);
  assert.ok(!command(s,'spend',at(82)));
  assert.ok(command(s,'post',at(82)));
  assert.deepEqual([s.points,s.badge],[192,0]);
  assert.ok(!command(s,'post',at(82)));
});
test('spending less than remaining work advances the job',()=>{
  const s=loaded();
  assert.ok(command(s,'spend',at(5)));
  assert.deepEqual([left(s,at(5)),s.bank,s.points],[72,0,32]);
  assert.ok(!command(s,'spend',at(5)) && !command(s,'help',at(5)));
});
test('help debits once and returns once, including on a cold reload',()=>{
  const s=loaded(1);
  assert.ok(command(s,'help',at(2)));
  assert.deepEqual([s.bank,s.assisted,s.reply],[2,true,at(14)]);
  tick(s,at(13.999)); assert.equal(s.rep,0);
  const cold=restore(copy(s),at(14));
  tick(s,at(14)); assert.deepEqual(cold,s);
  assert.deepEqual([cold.rep,cold.bank,cold.reply],[1,14,0]);
  assert.ok(!command(cold,'help',at(15)));
  tick(cold,at(16)); assert.equal(cold.bank,14);
  assert.ok(cold.news.some(line=>line.includes(CREW[1].name)));
});
test('no idle currency across four separate boundaries or a long gap',()=>{
  const s=ride();
  for(const t of [180,360,540,720,86400])tick(s,at(t));
  assert.deepEqual([s.window,s.points,s.stars,s.bank,s.receipt],[480,0,0,0,'']);
});
test('stage clock boundaries and rollback while open',()=>{
  const s=ride();
  assert.equal(signal(s,at(179.999)),1);
  tick(s,at(180)); assert.equal(signal(s,at(180)),180);
  tick(s,at(185)); tick(s,at(120));
  assert.deepEqual(restore(copy(s),at(120)),s);
  assert.deepEqual([s.window,clock(s,start),signal(s,at(120))],[1,at(185),175]);
  tick(s,at(720)); assert.equal(STAGES[s.window%4][0],'Forge');
});
test('actions settle the prior window before testing stage eligibility',()=>{
  const s=loaded();
  assert.ok(!command(s,'post',at(180)));
  assert.deepEqual([s.window,s.badge,s.points],[1,1,0]);
  stop(s,181,.6);
  assert.equal(s.points,150);
  stop(s,360,.6);
  assert.deepEqual([s.window,s.stars,s.points],[2,2,0]);
  stop(s,361);
  assert.equal(s.points,180);
});
test('stage-specific scoring distinguishes Street, Scavenge and Forge',()=>{
  const s=ride();
  stop(s,360);
  stop(s,361);
  assert.equal(s.points,120);
  stop(s,362);
  stop(s,363);
  assert.equal(s.points,180);
  assert.ok(command(s,'help',at(540)));
  assert.deepEqual([s.stars,s.points],[2,100]);
  assert.ok(!command(s,'post',at(540)));
  assert.ok(command(s,'post',at(720)));
  assert.deepEqual([s.stars,s.points],[3,180]);
});
test('one badge may be postponed for a full cycle without locking construction',()=>{
  const s=firstLap();
  assert.ok(command(s,'upgrade',at(45)));
  tick(s,at(200));
  assert.deepEqual([s.level,s.badge,s.job],[2,1,0]);
  assert.ok(command(s,'post',at(720)));
  assert.equal(s.points,180);
});
for(const [points,stars] of [[1,1],[149,1],[150,2],[299,2],[300,3],[1000,3]]) {
  test(points+' points settle once across live, skipped and restored windows',()=>{
    const s=ride(); s.points=points;
    const saved=copy(s), cold=restore(saved,at(920));
    tick(s,at(180)); tick(s,at(920));
    assert.deepEqual(s,cold);
    assert.deepEqual([s.stars,s.bank,s.points,s.window],[stars,stars*4,0,5]);
    assert.ok(s.receipt.includes('Forge'));
    assert.deepEqual(restore(copy(s),at(920)),s);
  });
}
test('saved actions and equivalent live actions lead to identical progress',()=>{
  let cold=ride(1);
  const live=copy(cold);
  const actions=[[10,'stop'],[11,'help'],[22,'stop'],[25,'stop'],[26,'spend'],
    [35,'stop'],[40,'stop'],[42,'upgrade'],[195,'stop'],[220,'stop'],[720,'post']];
  for(const [second,key] of actions) {
    cold=restore(copy(cold),at(second));
    for(const s of [live,cold]) {
      if(key==='stop')stop(s,second,.6);
      else assert.ok(command(s,key,at(second)));
    }
    assert.deepEqual(cold,live);
  }
});
test('malformed or unrelated saves cannot inject invalid state',()=>{
  for(const bad of [null,{},42,{v:99,level:10}])assert.deepEqual(restore(bad,start),initial());
  const bad={...initial(),step:88,x:0,z:0,level:-4,bank:NaN,points:-1,credits:Infinity,
    partner:7,job:NaN,badge:20,reply:at(8),news:[5,'x'.repeat(300)],aim:Infinity};
  const s=restore(bad,start);
  assert.ok(open(s.x,s.z,gateOpen(s)));
  assert.deepEqual([s.step,s.partner,s.level,s.bank,s.credits,s.badge,s.reply,s.aim],[4,1,0,0,0,0,0,0]);
  assert.ok(s.job>start && s.news.length===1 && s.news[0].length<=130);
});
test('recent activity stays bounded and newest first',()=>{
  const s=ride();
  for(let i=0;i<9;i++)say(s,String(i));
  assert.deepEqual(s.news,['8','7','6','5','4']);
});

import {ticket,accept,createId,stamp} from '../forgeworks/relay.mjs';
import {streets,pedestrians} from '../forgeworks/drive.mjs';
function driver(seed=1,route=1){
  const s=ride(route);s.rel.id=createId(seed);return s;
}
function done(seed=1,route=1){
  const s=driver(seed,route);
  for(const t of [5,15,25,100]){tick(s,at(t));stop(s,t);}
  assert.equal(s.lap,1);return s;
}
test('tickets are created on shift completion with the driver’s actual route',()=>{
  assert.equal(ticket(driver()),'');
  const a=done(),b=driver(2,0);
  assert.equal(ticket(a).length,13);
  assert.equal(accept(b,ticket(a).toLowerCase()),'');
  assert.equal(b.bank,12);assert.equal(b.partner,1);
  assert.equal(objective(b).z,48);
  assert.equal(ticket(restore(copy(a),at(150))),ticket(a));
});
test('a self-code, typo or invented text awards nothing',()=>{
  const a=done(),b=driver(2),code=ticket(a);
  assert.ok(accept(a,code));
  for(const bad of [null,undefined,'',code.slice(1),code.replace('S','N'),'<b>123</b>','FOO-222222']){
    assert.ok(accept(b,bad));assert.equal(b.bank,0);
  }
});
test('one driver assist per shift persists across restarts',()=>{
  const a=done(),b=driver(2),c=done(3);
  assert.equal(accept(b,ticket(a)),'');
  const r=restore(copy(b),at(20));
  assert.ok(accept(r,ticket(a)));assert.ok(accept(r,ticket(c)));
  assert.equal(r.bank,12);
  for(const t of [25,35,45,120]){tick(r,at(t));stop(r,t);}
  assert.ok(accept(r,ticket(a)));
  assert.equal(accept(r,ticket(c)),'');
});
test('an older code is rejected after a newer one and routes lock at pickup',()=>{
  const a=done(),b=driver(2),old=ticket(a);
  a.lap=3;stamp(a);
  assert.equal(accept(b,ticket(a)),'');
  b.lap=1;assert.ok(accept(b,old));
  stop(b,1);assert.ok(accept(b,ticket(done(4))));
});
test('pending help names the original partner when a shift changes',()=>{
  const s=loaded();
  stop(s,10);stop(s,20);
  tick(s,at(50));
  assert.ok(command(s,'help',at(51)));
  stop(s,52);
  const r=restore(copy(s),at(55));
  assert.equal(r.partner,1);assert.ok(!command(r,'help',at(56)));
  tick(r,at(63));
  assert.ok(r.news[0].includes('Mothlight'));
  assert.ok(command(r,'help',at(64)));
});
test('walking, returning to the coupe and manual override preserve the job',()=>{
  const s=loaded(),r=streets(s),saved=copy(s);
  assert.ok(r.park());assert.ok(r.walking);
  for(let i=0;i<90;i++)r.move(1/30,1,0,false);
  assert.deepEqual(s,saved);assert.ok(!r.park());
  r.follow();assert.ok(r.auto);r.move(1/60,1,0,false);assert.ok(!r.auto);
  r.follow();for(let i=0;i<300&&r.auto;i++)r.move(1/30,0,0,false);
  assert.ok(r.near()&&r.park()&&r.driving());
  assert.deepEqual(s,saved);
});
test('two return circuits from each starting partner run from real positions',()=>{
  for(const partner of [0,1]){
    const s=initial(),r=streets(s);
    for(let i=0;i<6000&&s.lap<2;i++){
      const now=at(i/25);tick(s,now);
      if(r.near())assert.ok(interact(s,now,i/25,partner));
      if(!r.auto)r.follow();r.move(.04,0,0,true);
      assert.ok(open(s.x,s.z,gateOpen(s)));
    }
    assert.equal(s.lap,2);assert.equal(s.credits,120);
  }
});
test('manual turns and reverse use +Z heading and respect the barrier',()=>{
  const s=ride(),r=streets(s);
  for(let i=0;i<200;i++)r.move(.05,0,1,true);
  assert.ok(s.x<=-2&&s.x>-3&&s.z===0);
  for(let i=0;i<20;i++)r.move(.05,0,-1,true);
  assert.ok(s.x<-6);
  r.move(.05,1,0,true);assert.ok(s.aim>0);
  assert.ok(pedestrians(100,s).every(p=>Number.isFinite(p.x+p.z+p.aim)));
});
console.log('forgeworks.test: '+passed+' passed, 0 failed');
