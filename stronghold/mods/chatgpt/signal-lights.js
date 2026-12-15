// API v1, visual only. World-space lighting avoids touching another mod's
// character rig, car model, controls, clocks or reward state.
const ID='chatgpt.signal-lights';
const PALETTE=[0xffc254,0xff5879,0x44dfff,0x76f2a7];
let api,config,effect,trail,halo,tail,ring,age,stage,tint;
const enabled=()=>config.enabled!==false;
function pulse(color){
  if(!enabled())return;
  const at=api.G.mode==='car'?api.G.C:api.G.P;
  ring.color.setHex(color);
  halo.position.set(at.x,.095,at.z);
  halo.visible=true;
  age=0;
}
function sync(){
  effect.visible=enabled();
  if(!enabled()){age=1;trail.visible=halo.visible=false;}
}
export default {
  id:ID,owner:'chatgpt',name:'Signal lights',
  init(a){
    api=a;
    const T=a.THREE;
    config=a.store(ID);
    if(typeof config.enabled!=='boolean')
      config.enabled=!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
    effect=new T.Group();effect.name='chatgpt-signal-lights';
    trail=new T.Group();
    const glow=hex=>new T.MeshBasicMaterial({
      color:hex,blending:T.AdditiveBlending,transparent:true,opacity:0,
      depthWrite:false,toneMapped:false,side:T.DoubleSide
    });
    stage=a.stage().idx;tint=PALETTE[stage];tail=glow(tint);ring=glow(tint);
    const strip=new T.PlaneGeometry(.125,1);
    for(const side of [-1,1]){
      const ribbon=new T.Mesh(strip,tail);
      ribbon.rotation.x=-Math.PI/2;
      ribbon.position.set(side*.81,.14,-.5);
      trail.add(ribbon);
    }
    const geom=new T.RingGeometry(.95,1,64,1,0,Math.PI*.44);
    halo=new T.Group();
    for(let i=0;i<4;i++){
      const arc=new T.Mesh(geom,ring);
      arc.rotation.x=-Math.PI/2;arc.rotation.z=i*Math.PI/2;
      halo.add(arc);
    }
    trail.visible=halo.visible=false;age=1;
    effect.add(halo,trail);a.scene.add(effect);sync();
    a.on('stage',i=>{stage=i;tint=PALETTE[stage];tail.color.setHex(tint);pulse(tint);});
    a.on('claim',()=>pulse(PALETTE[0]));
    a.on('run',medal=>pulse([0x44dfff,0xff9754,0xcedeef,0xffdd69][medal]));
    a.on('liberate',()=>pulse(0x76f2a7));
    a.on('incursion:wave',()=>pulse(0xc082ff));
    a.on('incursion:end',count=>pulse(count===5?0x76f2a7:0xff9754));
    a.on('down',()=>{age=1;halo.visible=trail.visible=false;});
  },
  update(dt){
    if(!enabled())return;
    const car=api.G.C;
    trail.visible=api.G.mode==='car'&&car.spd>9;
    if(trail.visible){
      const f=api.headingForward(car.aim);
      trail.position.set(car.x-f.x*2.12,0,car.z-f.z*2.12);
      trail.rotation.y=api.headingToYaw(car.aim);
      const strength=Math.min(1,(car.spd-9)/28);
      trail.scale.z=.35+strength*3.4;
      tail.opacity=strength*.58;
    }
    if(age<1){
      age=Math.min(1,age+dt/1.05);
      halo.visible=age<1;
      halo.scale.setScalar(1.25+4.9*(1-(1-age)**2));
      halo.rotation.y=age*.48;
      ring.opacity=.8*(1-age)**1.4;
    }
  },
  tab:{
    label:'LIGHTS',
    render(){
      return '<div class="card"><h3>SIGNAL LIGHTS</h3>'+
        '<p>Speed trails follow the Signal. Gold for Forge, pink for Blade, blue for Street and green for Scavenge. A violet ring marks each Incursion wave.</p>'+
        '<div class="row"><button class="act go" data-a="mod:toggle">'+(enabled()?'TURN OFF':'TURN ON')+'</button><span>Visual effects only</span></div></div>';
    },
    act(name){
      if(name!=='toggle')return;
      config.enabled=!enabled();sync();api.persist();
      if(enabled())pulse(tint);
    }
  }
};
