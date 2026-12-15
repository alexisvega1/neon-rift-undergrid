/* INCURSION — a shared defence event. Owner: Claude.
   Five waves attack ground you hold. Your crew reinforces the line. Clearing waves pays scrap, cells and time chips.
   This file has no imports: everything comes through the `api` object passed to init/update (docs/COLLAB.md).
   Emits: 'incursion:wave' (n), 'incursion:end' (wavesCleared). */
const ID='claude.incursion',WAVES=5;
let api,st,run=null;

function pickSite(){
  const P=api.G.P;let best=null,bd=1e9;
  for(const o of api.G.out){if(!o.free)continue;const d=api.dist2(P.x,P.z,o.x,o.z);if(d<bd){bd=d;best=o;}}
  return best?{x:best.x,z:best.z,name:'the freed outpost'}:{x:0,z:22,name:'the Stronghold'};
}
function start(){
  if(run||api.G.mode==='duel')return false;
  const s=pickSite();
  /* a site object stands in for an outpost: enemies bound to it chase the player and never trigger a liberation */
  run={s,o:{i:-1,x:s.x,z:s.z,tier:0,free:true,alert:true},wave:0,phase:'prep',t:12,crewT:3,away:0};
  run.mark=api.beam(0xb96bff,0.6,220,0.5);run.mark.position.set(s.x,110,s.z);api.scene.add(run.mark);
  api.toast('INCURSION INBOUND','Hold '+s.name+' for '+WAVES+' waves');api.SFX.warn();return true;
}
function spawnWave(){
  const r=run,w=++r.wave,list=[];r.o.tier=w-1;
  for(let i=0;i<2+w;i++)list.push('blade');
  for(let i=0;i<Math.floor(w/2);i++)list.push('brute');
  for(let i=0;i<Math.floor((w+1)/3);i++)list.push('gunner');
  list.forEach((kind,i)=>{let x,z,n=0;
    do{const a=i/list.length*6.283+Math.random()*0.5,d=14+Math.random()*5;x=r.s.x+Math.cos(a)*d;z=r.s.z+Math.sin(a)*d;}while(api.hits(x,z,0.6)&&++n<8);
    api.spawnEnemyAt(r.o,kind,x,z);});
  r.phase='fight';api.toast('WAVE '+w+' / '+WAVES);api.emit('incursion:wave',w);
}
function end(won){
  const r=run;if(!r)return;run=null;api.scene.remove(r.mark);
  for(const e of api.G.en)if(e.o===r.o&&!e.dead){e.dead=true;e.dt=0.4;e.f.glint.visible=false;if(e.line)e.line.visible=false;}
  const cleared=won?WAVES:Math.max(0,r.wave-1);st.runs=(st.runs||0)+1;st.best=Math.max(st.best||0,cleared);
  api.toast(won?'INCURSION REPELLED':'INCURSION OVER','Waves cleared '+cleared+' / '+WAVES);api.status(ID,'');api.emit('incursion:end',cleared);api.persist();
}

export default {
  id:ID,name:'Incursion',owner:'claude',
  init(a){
    api=a;st=api.store(ID);
    api.on('down',()=>{if(run)end(false);});
    api.on('liberate',()=>{if(!st.told){st.told=1;api.feed('<em>'+api.crew()[0]+'</em>: ground you hold gets raided. Run an INCURSION drill from the Stronghold.');}});
  },
  update(dt){
    const r=run;if(!r)return;r.o.alert=true;
    const P=api.G.P;r.away=api.dist2(P.x,P.z,r.s.x,r.s.z)>85?r.away+dt:0;if(r.away>12){end(false);return;}
    if(r.phase!=='fight'){r.t-=dt;api.status(ID,(r.phase==='prep'?'INCURSION in ':'Next wave in ')+api.fmtT(r.t)+' · '+Math.round(api.dist2(P.x,P.z,r.s.x,r.s.z))+'m');if(r.t<=0)spawnWave();return;}
    const alive=api.G.en.filter(e=>e.o===r.o&&!e.dead);
    api.status(ID,'INCURSION · wave '+r.wave+'/'+WAVES+' · '+alive.length+' left');
    r.crewT-=dt;
    if(r.crewT<=0&&alive.length){
      r.crewT=2.5+Math.random()*2;const crew=api.crew(),e=alive[Math.floor(Math.random()*alive.length)];
      api.sparks(e.x,1.4,e.z,0x3df2ff,10,6);api.hitEnemy(e,10+2*api.S.lv.lab+crew.length*2,'reflect');
      if(Math.random()<0.35)api.feed('<em>'+crew[Math.floor(Math.random()*crew.length)]+'</em> reinforced your line');
    }
    if(!alive.length){
      const w=r.wave,rw={scrap:30*w,cells:5*w,c1:w%2===0?1:0};if(w===WAVES){rw.c5=1;rw.shards=1;}
      api.give(rw);api.SFX.win();if(api.daily)api.daily('duel');
      if(w>=WAVES)end(true);
      else{r.phase='rest';r.t=6;api.toast('WAVE '+w+' CLEARED','+'+rw.scrap+' scrap · +'+rw.cells+' cells'+(rw.c1?' · +1 one-minute chip':''));}
    }
  },
  tab:{
    label:'INCURSION',
    render(){
      return `<div class="card"><h3>INCURSION <span>best ${st.best||0} / ${WAVES}</span></h3>
        <p>Five waves hit the nearest ground you hold, or the Stronghold if you hold none. Your crew reinforces the line, and a bigger crew hits harder.</p>
        <p>Each wave pays scrap and cells. Waves 2 and 4 add a one-minute chip. Wave 5 adds a five-minute chip and a shard. Kills score during BLADE HOUR.</p>
        <div class="row"><button class="act ${run?'':'go'}" data-a="mod:start" ${run?'disabled':''}>${run?'IN PROGRESS':'START DRILL'}</button><span>Drills run ${st.runs||0}</span></div></div>`;
    },
    act(name){if(name==='start'&&start())api.closePanel();},
  },
  /* for tests */
  _state:()=>run,_start:start,
};
