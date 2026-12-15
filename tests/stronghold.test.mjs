/* Pure-logic tests for stronghold.html. Run: node tests/stronghold.test.mjs
   Evaluates the real PURE block from the page, the same way pure.test.js does for index.html. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const html=fs.readFileSync(path.join(here,'..','stronghold.html'),'utf8');
const m=html.match(/\/\* ==== PURE BEGIN ====[\s\S]*?\/\* ==== PURE END ==== \*\//);
if(!m){console.error('PURE block not found');process.exit(1);}
const names=['mulberry32','hashStr','lerpAngle','headingForward','headingToYaw','chaseCameraPose','vehicleDriveMove','FACTIONS','clamp','fmtT','fmtN',
  'N','BLOCK','ROAD','PITCH','HALF','blockMin','blockMid','roadMid','OUTPOST_BLOCKS','COURIER_STARTS','BUILDINGS','MAXLV','buildTime','buildCost','buildPower','corePartner','canUpgrade',
  'liberated','builderSlots','crewSize','ALBUM','setDone','totalPower','dmgMult','maxHp','incomeRate','VAULT_CAP_S','vaultAmount','STAGE_LEN','STAGES','stageAt','stagePoints',
  'RIVALS','CREW_N','crewRoster','stageReward','vaultSettle','rivalStageScore','rivalPower','rankOf','bandFor','CONTRACTS','newSave','sanitizeSave'];
const P=new Function(m[0]+'\nreturn {'+names.join(',')+'};')();
let pass=0,fail=0;
const ok=(c,msg)=>{if(c)pass++;else{fail++;console.error('FAIL: '+msg);}};
const near=(a,b,e=1e-9)=>Math.abs(a-b)<e;

/* coordinate contract carried over from index.html */
for(const a of[0,Math.PI/2,Math.PI,-Math.PI/2,1.234]){
  const f=P.headingForward(a),yaw=P.headingToYaw(a);
  ok(near(Math.sin(yaw),f.x)&&near(Math.cos(yaw),f.z),'a +Z-forward mesh at headingToYaw(aim) faces headingForward(aim), aim='+a);
  const c=P.chaseCameraPose(5,7,a,0,0,false,{});
  ok((5-c.camX)*f.x+(7-c.camZ)*f.z>0,'chase camera sits behind the hull, aim='+a);
}
const mv=P.vehicleDriveMove(0,0,0,10,0.1,1,()=>false);ok(near(mv.x,1)&&near(mv.y,0)&&mv.moved,'vehicleDriveMove moves along heading');
ok(P.vehicleDriveMove(0,0,0,10,0.1,1,()=>true).blocked,'vehicleDriveMove reports a block');

/* world grid */
ok(near(P.blockMid(3),0),'centre block is at the origin');
ok(near(P.roadMid(0),-P.HALF+P.ROAD/2)&&near(P.roadMid(P.N),P.HALF-P.ROAD/2),'outer roads sit inside the world edge');
ok(P.OUTPOST_BLOCKS.length===6&&!P.OUTPOST_BLOCKS.some(b=>b[0]===3&&b[1]===3),'six outposts, none on the stronghold');

/* the Core gates everything */
const now=1e12,S=P.newSave(now);
ok(P.canUpgrade(S,'core').ok,'first upgrade available: Core');
ok(!P.canUpgrade(S,'dojo').ok&&/Core/.test(P.canUpgrade(S,'dojo').why),'Dojo cannot pass the Core');
S.lv.core=2;ok(P.canUpgrade(S,'dojo').ok,'Dojo opens after Core 2');
ok(!P.canUpgrade(S,'core').ok&&/Dojo/.test(P.canUpgrade(S,'core').why),'Core 3 needs Dojo 2');
S.lv.dojo=2;ok(/GARAGE/.test(P.canUpgrade(S,'core').why),'Core 3 also needs its partner building');
S.lv.garage=2;S.res.scrap=1e6;ok(P.canUpgrade(S,'core').ok,'Core 3 opens with both prerequisites');
S.jobs.push({id:'lab',end:now+1e4,dur:10});ok(/Builders/.test(P.canUpgrade(S,'core').why),'one builder until an outpost is freed');
S.out[0]=1;ok(P.builderSlots(S)===2&&P.canUpgrade(S,'core').ok,'freeing an outpost unlocks the second builder');
S.res.scrap=0;ok(/scrap/.test(P.canUpgrade(S,'core').why),'cost is checked');
ok(P.buildTime('core',5,0)>P.buildTime('core',4,0)&&P.buildTime('dojo',5,8)<P.buildTime('dojo',5,0),'timers grow with level and shrink with crew');
ok(P.buildCost('dojo',6).shards===1&&P.buildCost('lab',6).shards===0&&P.buildCost('lab',2).cells===0,'late levels add currencies');
const p0=P.totalPower(P.newSave(now));const S2=P.newSave(now);S2.lv.core=2;ok(P.totalPower(S2)-p0===P.buildPower('core',2)-P.buildPower('core',1),'power moves by the building delta');

/* the Signal: staged scoring */
const S3=P.newSave(now);
ok(P.stageAt(S3,now).idx===0&&near(P.stageAt(S3,now).remain,P.STAGE_LEN),'stage 0 opens at t0');
ok(P.stageAt(S3,now+P.STAGE_LEN*1000+1).idx===1,'stage advances after STAGE_LEN');
ok(P.stageAt(S3,now+P.STAGE_LEN*4000+1).idx===0&&P.stageAt(S3,now+P.STAGE_LEN*4000+1).n===4,'stages cycle');
ok(P.stagePoints(0,'power',100)===100&&P.stagePoints(0,'kill')===0,'FORGE scores power, not kills');
ok(P.stagePoints(1,'kill')===100&&P.stagePoints(1,'power',100)===0,'BLADE scores kills, not power');
ok(P.stagePoints(2,'medal',3)===900&&P.stagePoints(3,'echo')===500,'STREET and SCAVENGE score their own actions');
ok(P.rivalStageScore(0,3,0)===0&&P.rivalStageScore(0,3,1)>=P.rivalStageScore(0,3,0.5),'rival scores climb through a stage');
ok(P.rivalStageScore(2,5,1)===P.rivalStageScore(2,5,1),'rival scores are deterministic');
ok(P.rankOf(10,[5,20,30])===3&&P.rankOf(99,[5,20,30])===1,'rankOf');
ok(P.bandFor(1).c5>P.bandFor(2).c5&&P.bandFor(3).label===P.bandFor(2).label&&P.bandFor(4).label===P.bandFor(6).label&&P.bandFor(7).c5===0,'reward bands');
ok(P.rivalPower(0,600)>P.rivalPower(0,0),'rival power grows');

/* idle income, album, save */
const S4=P.newSave(now);const r0=P.incomeRate(S4);S4.out[0]=1;ok(P.incomeRate(S4)>r0,'held ground raises income');
ok(P.vaultAmount(S4,now+10000)===Math.floor(P.incomeRate(S4)*10),'vault accrues with time');
ok(P.vaultAmount(S4,now+1e12)===Math.floor(P.incomeRate(S4)*P.VAULT_CAP_S),'vault is capped');
S4.echo[4]=S4.echo[5]=S4.echo[6]=1;ok(!P.setDone(S4,1)&&P.dmgMult(S4)===1,'three of four echoes give no bonus');S4.echo[7]=1;ok(P.setDone(S4,1)&&P.dmgMult(S4)>1,'a full set gives its bonus');
ok(P.crewSize(P.newSave(now))===2&&P.crewSize(S4)===3,'crew grows with freed outposts');
const bad=P.sanitizeSave({v:1,lv:{core:99,dojo:-4},res:{scrap:'x'},jobs:[{id:'nope'},{id:'core',end:5,dur:5}],out:[1],echo:'no',t0:now+9e9},now);
ok(bad.lv.core===P.MAXLV&&bad.lv.dojo===1&&bad.res.scrap===0&&bad.jobs.length===1&&bad.out[0]===1&&bad.echo.length===12&&bad.t0===now,'sanitizeSave clamps and repairs');
ok(P.sanitizeSave(null,now).lv.core===1&&P.sanitizeSave({v:7},now).res.scrap===120,'unknown saves fall back to a new game');
/* fixes from the chatgpt clock review (builds/chatgpt/STRONGHOLD_CLOCK_REVIEW.md) */
ok(P.stageReward(3,0)===null&&P.stageReward(3,-5)===null,'an empty stage pays nothing');
ok(P.stageReward(3,1).b.label==='7th+'&&P.stageReward(3,1e9).rank===1,'a scored stage pays its band');
const V=P.newSave(now);const before=P.vaultAmount(V,now+3600e3);P.vaultSettle(V,now+3600e3);V.out[0]=1;
ok(P.vaultAmount(V,now+3600e3)===before,'freeing an outpost does not reprice scrap already accrued');
ok(P.vaultAmount(V,now+3700e3)===before+Math.floor(P.incomeRate(V)*100),'the new rate applies from then on');
const full=P.vaultAmount(V,now+P.VAULT_CAP_S*1000);ok(P.vaultAmount(V,now+9e9)===full,'the vault stops filling two hours after the last claim, whatever the rate');
const V2=P.newSave(now);V2.out=[1,1,1,1,1,1];ok(P.crewRoster(V2).length===8&&P.crewRoster(P.newSave(now)).length===2,'one roster drives crew size and crew tags');
const old=P.sanitizeSave({v:1,vaultT:now-5000},now);ok(old.vaultC===now-5000&&old.vaultBank===0&&old.credit===0&&old.spare===0,'older saves gain the new vault and credit fields');
const withMods=P.sanitizeSave({v:1,mods:{'claude.incursion':{best:3}}},now);
ok(withMods.mods['claude.incursion'].best===3,'mod state survives a save round-trip');
ok(JSON.stringify(P.sanitizeSave({v:1,mods:[1,2]},now).mods)==='{}'&&JSON.stringify(P.newSave(now).mods)==='{}','mod state defaults to an empty object');
ok(P.fmtT(65)==='1:05'&&P.fmtT(3700)==='1h 1m'&&P.fmtN(12345)==='12.3K','formatters');

console.log(`\nstronghold.test: ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
