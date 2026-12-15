// Observational probe for the Stronghold branch, separate from gameplay tests.
// Run with Node from any directory. A changed balance should change the report.
import {readFileSync} from 'node:fs';
process.env.TZ = 'UTC';
const page = readFileSync(new URL('../../../stronghold.html', import.meta.url), 'utf8');
function section(start, end) {
  const a = page.indexOf(start), b = page.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw new Error('Update the Stronghold probe boundary for ' + start);
  return page.slice(a,b);
}
const game = [
  section('/* ==== PURE BEGIN', '/* ==== PURE END'),
  section('function loadSave()', 'let AC='),
  section('const COMP=', 'function buildEntities()'),
  section('function score(', '/* ---------- combat'),
  section('function liberate(', 'function updatePlayer('),
  section('function startRun(', '/* ---------- panel')
].join('\n');

// No rendered frames, input, or randomized background help. Preserve the
// original load, rollover, action scoring, rank and award implementations.
const load = new Function('Date', 'localStorage', `
  const noop = () => {}, feed = noop, emit = noop, toast = noop, floatText = noop,
        refreshCore = noop, setTimeout = noop, FX = {},
        SFX = {win:noop, buy:noop, pickup:noop};
  const G = {started:false, helpT:Infinity, reqT:Infinity, C:{}, t:0,
    cp:{position:{set:noop}, rotation:{}}};
  let S;
  ${game}
  ensureDaily();
  tickMeta(0.016);
  G.started = true;
  return {S,G,STAGE_LEN,CREW_N,COMP,CONTRACTS,STAGES,crewSize,builderSlots,
    stageAt,tickMeta,score,startUpgrade,claimJob,useChip,canUpgrade,helpAll,
    startRun,updateRun,liberate,vaultAmount,claimVault,claimContract,claimChest,
    persist,buildTime,buildCost,BUILDINGS,MAXLV};
`);
const epoch = Date.UTC(2026,11,15,12);
function session() {
  let time = epoch, json;
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [time])); }
    static now() { return time; }
  }
  const disk = {getItem:()=>json, setItem:(_,value)=>{json=value;}};
  const g = load(Clock, disk);
  return {...g, now:()=>time, at(seconds) { time = epoch + seconds*1000; g.tickMeta(0.016); },
    reload(seconds) { g.persist(); time = epoch + seconds*1000; return load(Clock,disk); }};
}
function purse({S}) {
  return {cells:S.res.cells, shards:S.res.shards, c1:S.chips.c1, c5:S.chips.c5};
}
const bill = ({G}) => G.last ? {score:G.last.my, rank:G.last.rank, band:G.last.b.label} : null;
const idle = session(), w = idle.STAGE_LEN;
const report = {windowSeconds:w, idleStart:purse(idle)};
for (let i=1; i<=4; i++) idle.at(i*w);
report.idleEnd = purse(idle);

function opening(chip=false, dojo=false) {
  const g = session();
  g.startUpgrade('core');
  if (chip) g.useChip('core','c1');
  g.at(Math.max(0, (g.S.jobs[0].end-epoch)/1000));
  g.claimJob('core');
  if (dojo) {
    g.startUpgrade('dojo');
    g.at((g.S.jobs[0].end-epoch)/1000);
    g.claimJob('dojo');
  }
  g.finishSeconds = (g.now()-epoch)/1000;
  return g;
}
for (const [name,g] of Object.entries({core:opening(), chip:opening(true), both:opening(false,true)})) {
  const before = purse(g);
  g.at(w);
  report[name] = {seconds:g.finishSeconds, scrapLeft:g.S.res.scrap, before, ...bill(g), after:purse(g)};
}
const reload = opening().reload(w), skip = opening();
skip.at(2*w);
report.reentry = {cold:{...purse(reload), stage:reload.S.stage, award:bill(reload)},
  skip:{...purse(skip), stage:skip.S.stage, award:bill(skip)}};

const hold = opening();
hold.at(w-1);
hold.claimVault();
hold.startUpgrade('dojo');
hold.at(w+hold.S.jobs[0].dur-1);
report.hold = {slots:hold.builderSlots(hold.S), jobs:hold.S.jobs.length,
  garage:hold.canUpgrade(hold.S,'garage'), secondsToForge:4*w-(hold.now()-epoch)/1000};
hold.claimJob('dojo');
report.hold.garageAfterClaim = hold.canUpgrade(hold.S,'garage');

function courier(g, fraction) {
  // Supply six checkpoint contacts over the desired fraction of par.
  g.startRun({x:0,z:0});
  const {par,pts} = g.G.run;
  for (const p of pts) { Object.assign(g.G.C,p); g.updateRun(par*fraction/pts.length); }
}
report.street = [1.5,1.1,0.9].map(fraction=>{
  const g = session();
  g.at(2*w);
  courier(g,fraction);
  const medalPurse = purse(g);
  g.at(3*w);
  return {fraction,medalPurse,...bill(g)};
});

// A scripted first cycle. Inject game actions, never computed score deltas.
const free = (g,i) => g.liberate({i,tier:i,beam:{material:{color:{setHex(){}}}}});
const route = opening(false,true);
report.cycle = [];
function settle(index) {
  route.at((index+1)*w);
  report.cycle.push({stage:route.STAGES[index].id, ...bill(route), ...purse(route)});
}
settle(0);
route.at(w+30);
for (const _ of route.COMP[0]) route.score('kill');
free(route,0);
settle(1);
route.at(2*w+30);
courier(route,1.1);
settle(2);
route.at(3*w+30);
route.claimVault();
route.claimContract('run');
route.claimContract('vault');
settle(3);

const map = session();
report.roster = {initial:map.crewSize(map.S), tagged:map.CREW_N, encounters:map.COMP.flat().length};
map.G.helpReq = 1;
map.helpAll();
report.roster.scrapAfterOneHelp = map.S.res.scrap;
map.at(7200);
const vault = () => map.vaultAmount(map.S,epoch+7200*1000);
report.vault = {fresh:vault()};
for (const [i] of map.COMP.entries()) {
  free(map,i);
  if (!i) report.vault.afterOne = vault();
}
report.vault.afterAll = vault();
report.roster.final = map.crewSize(map.S);
let scrap = 0;
for (const id of Object.keys(map.BUILDINGS))
  for (let lv=1; lv<map.MAXLV; lv++) scrap += map.buildCost(id,lv).scrap;
report.allUpgradesScrap = scrap;
const day = map.reload(86400);
courier(day,1.1);
day.claimVault();
for (const c of day.CONTRACTS) day.claimContract(c.id);
day.claimChest();
report.nextDay = {held:day.S.out.filter(Boolean).length, completed:day.S.daily.claimed,
  missing:day.CONTRACTS.filter(c=>!day.S.daily.claimed[c.id]).map(c=>c.id), chest:day.S.daily.chest};
console.log(JSON.stringify(report,null,2));
