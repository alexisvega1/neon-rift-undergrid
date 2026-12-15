// Stronghold API v3. Only touches the player's visible body and one overhead crossing.
// No camera, fog, exposure, lamps, collision, simulation state or save writes.
const carPath = './assets/chatgpt/chrome-rift-mobile.glb';
const bridgePath = './assets/chatgpt/meridian-span.glb';
const wheelNames = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'];

// Provide the metal with local highlights when the scene has no reflection map.
// This is a texture on the coupe only. A world environment always wins.
function reflection(T) {
  const w = 256, h = 128, pixels = new Uint8Array(w*h*4);
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    const u = i/w, v = (j+.5)/h, panel = u*13 % 1, at = (j*w+i)*4;
    const sky = v > .58+.22*(.5+.5*Math.sin(Math.floor(u*13)*5));
    const trim = (v>.476 && v<.51 || v>.55 && v<.57) && panel<.84;
    const value = trim ? 238 : sky ? 172-65*v : v<.46 ? 19 : 5+14*panel;
    const warm = trim && u>.18 && u<.51;
    pixels.set([value*(warm?1:.78),value*(warm?.78:.95),value*(warm?.49:1.04),255],at);
  }
  const map = new T.DataTexture(pixels,w,h,T.RGBAFormat);
  map.mapping = T.EquirectangularReflectionMapping;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function shadow(T) {
  const n=64, rgba=new Uint8Array(n*n*4);
  for (let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const d=Math.pow((2*x+1-n)/n,4)+Math.pow((2*y+1-n)/n,4);
    rgba[4*(x+n*y)+3]=Math.round(162*Math.max(0,1-d)**2);
  }
  const tex=new T.DataTexture(rgba,n,n);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  const pad=new T.Mesh(new T.PlaneGeometry(2.69,5.22),
    new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  pad.name='chatgpt-contact';
  pad.rotation.x=-Math.PI/2;
  pad.position.y=.028;
  return pad;
}

function fitCar(api, model) {
  const T = api.THREE, wheels = wheelNames.map(name => model.getObjectByName(name));
  if (wheels.some(w => !w) || wheels.some((w,i) => i<2 ? w.position.z<=0 : w.position.z>=0))
    throw Error('Missing or reversed wheel pivots');
  // Exported as +Z by Blender. No heading adjustment is applied to the imported mesh.
  const bounds = new T.Box3().setFromObject(model,true);
  const size = bounds.getSize(new T.Vector3()), centre = bounds.getCenter(new T.Vector3());
  if (!(size.z>size.x && size.y>.5 && size.z<9)) throw Error('Invalid body bounds');
  const scale=4.3/size.z;
  model.scale.multiplyScalar(scale);
  model.position.set(-centre.x*scale,-bounds.min.y*scale,-centre.z*scale);
  const metals=new Set();
  model.traverse(o=>{
    if (!o.isMesh) return;
    o.castShadow=true;
    o.receiveShadow=true;
    for (const m of [o.material].flat()) {
      if (m.transparent) {m.depthWrite=false; m.side=T.FrontSide;}
      if (m.metalness>.15) metals.add(m);
    }
  });
  const body=new T.Group();
  body.name='chatgpt-chrome-rift';
  body.add(model,shadow(T));
  let useWorld, probe;
  function reflect() {
    const supplied=!!api.scene.environment;
    if (useWorld===supplied) return;
    useWorld=supplied;
    if (!supplied && !probe) probe=reflection(T);
    for (const m of metals) {
      m.envMap=supplied?null:probe;
      m.envMapIntensity=supplied?1:m.name==='Mercury'?1.63:.75;
      m.needsUpdate=true;
    }
  }
  reflect();
  const car=api.G.C;
  if (car.model) return null; // Preserve an earlier contributor's explicit choice.
  api.setCarModel(body);
  let x=car.x,z=car.z,roll=0;
  const radius=(wheels[0].position.y-bounds.min.y)*scale;
  return () => {
    if (car.model!==body) return;
    reflect();
    const dx=car.x-x,dz=car.z-z;
    x=car.x; z=car.z;
    if (api.G.mode!=='car' || Math.hypot(dx,dz)>4) return; // Ignore call-car jumps.
    const f=api.headingForward(car.aim);
    roll=(roll+(dx*f.x+dz*f.z)/radius)%(Math.PI*2);
    for (const wheel of wheels) wheel.rotation.x=roll;
  };
}

function basicSpan(T) {
  const group=new T.Group();
  for(const [height,y,color] of [[.26,.13,0x223042],[2.35,1.435,0x244253],[.22,2.72,0xb9ab8c]]) {
    const bar=new T.Mesh(new T.BoxGeometry(25.4,height,2.92),new T.MeshStandardMaterial({color}));
    bar.position.y=y;
    group.add(bar);
  }
  group.userData.procedural=true;
  return group;
}

// Sample both storefronts so the bridge actually enters the walls. Avoid the
// open Core block and preserve the existing ground-level path under the sign.
function crossing(api) {
  const {roadMid,blockMid,ROAD}=api.grid;
  const x=roadMid(4),z=blockMid(4)-13;
  function reach(dir) {
    for (let d=ROAD/2;d<=ROAD/2+7;d+=.125) if(api.hits(x+dir*d,z,.02)) return d+.28;
    return null;
  }
  const left=reach(-1),right=reach(1);
  if(!left || !right) return null;
  return {x:x+(right-left)/2,z,width:left+right};
}

export default {
  id:'chatgpt.meridian',name:'Meridian',owner:'chatgpt',
  init(api) {
    if (api.version<3 || !api.loadGLB || !api.setCarModel) return;
    const load=async url=>{
      const gltf=await api.loadGLB(url);
      if (!gltf?.scene?.children?.length) throw Error('Empty scene');
      return gltf.scene;
    };
    const car=load(carPath).then(model=>{this.roll=fitCar(api,model);})
      .catch(e=>console.warn('[Meridian] Keeping original car.',e.message));
    const place=crossing(api);
    const bridge=place && load(bridgePath).catch(()=>basicSpan(api.THREE)).then(model=>{
      model.name='chatgpt-meridian-span';
      model.position.set(place.x,8,place.z);
      model.scale.x=place.width/25.4;
      api.scene.add(model);
    });
    // loadMods intentionally does not block play. QA can wait for both GLBs.
    this.ready=Promise.allSettled([car,bridge]);
    return this.ready;
  },
  update() {this.roll?.();}
};
