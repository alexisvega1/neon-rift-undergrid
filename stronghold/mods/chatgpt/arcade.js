// Private Stronghold study, daylight ground. No changes to the world mesh,
// collision logic, scene lighting, active camera, player or HUD.
function makeWetStreet(api) {
  const {THREE:T,renderer:gl,scene,camera}=api;
  const {PITCH:pitch,ROAD:road,N}=api.grid;
  const ground=api.world.ground, original=ground.material;
  const mobile=typeof navigator!=='undefined' && (navigator.maxTouchPoints>0 || navigator.deviceMemory<=4);
  const side=1024, step=pitch/side;
  const color=new Uint8Array(side*side*4), field=new Uint8Array(side*side*4);
  let seed=69141;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const lattice=Float32Array.from({length:256*256},rnd);
  const sat=v=>Math.max(0,Math.min(1,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=x=>x*x*(3-2*x);
  // Both fields tile in X and Z, with no seam at the junction.
  function wave(x,z,n){
    const i=x*n,j=z*n,u=i|0,v=j|0,s=ease(i-u),t=ease(j-v);
    const a=(u+1)%n,b=((v+1)%n)*256,h=v*256;
    return mix(mix(lattice[h+u],lattice[h+a],s),mix(lattice[b+u],lattice[b+a],s),t);
  }
  // One storage row starts at increasing V, while the ground's +Z travels
  // towards decreasing V. Reverse the rows once during the material bake.
  function ink(d,half){return sat(.5+(half-Math.abs(d))/step);}
  const halfRoad=road*.5,block=pitch-road, tile=block/40;
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const k=((side-1-j)*side+i)*4, fx=(i+.5)/side,fz=(j+.5)/side;
    const x=fx*pitch,z=fz*pitch,aggregate=rnd()-.5;
    const lo=wave(fx,fz,13), mid=wave(fx,fz,47), hi=wave(fx,fz,163);
    const wash=.39*lo+.35*mid+.26*hi;
    let r,g,b,rough,water;
    if(x>=road&&z>=road){
      const tx=(x-road)/tile,tz=(z-road)/tile,ix=tx|0,iz=tz|0;
      const edge=Math.min(x-road,z-road,pitch-x,pitch-z);
      const seam=Math.min(tx-ix,tz-iz,ix+1-tx,iz+1-tz)*tile;
      const tint=lattice[ix+iz*256]-.5;
      const l=172+25*tint+18*(wash-.5)+10*aggregate-64*ink(seam,.019)+14*ink(seam-.05,.022);
      r=l+11;g=l+4;b=l-8;
      if(edge<.28){
        const curb=161+aggregate*16+26*ink(edge-.035,.026)-44*ink(seam,.028);
        r=curb+14;g=curb+7;b=curb;
      }else if(edge<.82){
        // Inset strip of fired clay with dark mortar and staggered joints.
        const u=Math.min(x-road,pitch-x)<.82?z:x;
        const gap=ink((u+(edge<.55?.19:0))%.7-.35,.023)+ink(edge-.55,.023)+ink(edge-.79,.02);
        const q=17*aggregate-49*gap+14*tint;
        r=171+q;g=110+q;b=72+q;
      }
      water=.12+.16*sat((wash-.47)*6);
      rough=.58+aggregate*.12-water*.60;
    }else{
      let curb=10,u=0,across=0;
      if(x>=road||z>=road){
        u=(x<road?z:x)-road;
        across=x<road?x:z;
        curb=Math.min(across,road-across);
      }
      const track=Math.abs(curb-road/8);
      const polish=sat(1-Math.abs((track%(road/4))-.87)*2.5);
      const pool=ease(sat((wash+.033*polish+.05*sat(1-curb)-.456)*10));
      const l=63+22*aggregate+20*(wash-.5)-12*pool-5*polish;
      r=l-2;g=l+2;b=l+8;
      rough=.47-.362*pool+.08*aggregate;
      water=.15+.83*pool;
      if(x>=road||z>=road){
        const near=Math.min(u,block-u),midline=Math.abs(across-halfRoad);
        const zebra=ink(near-1.43,1.04)*ink((across-.30+1.16)%1.16-.58,.286)*(curb>.57?1:0);
        const dash=ink(curb-road/4,.074)*ink((near+1.1)%6-3,1.30);
        const white=Math.max(zebra,ink(curb-.64,.059),
          near>3.4?Math.max(ink(midline-.124,.057),dash):0,
          ink(near-3.32,.132)*((u<block*.5)===(across>halfRoad)&&curb>.69?1:0));
        const yellow=ink(curb-.398,.082);
        const paint=Math.max(white,yellow)*sat(.91+aggregate*.24-.25*sat((hi-.74)*5));
        r=mix(r,224,paint);g=mix(g,white>yellow?222:157,paint);b=mix(b,white>yellow?210:34,paint);
        water*=1-.65*paint;rough=mix(rough,.49,paint);
        if(curb<.276){
          const drain=ink((u+2)%8-4,.63);
          const louver=ink(u%.15-.075,.034);
          const a=42+13*aggregate-29*drain+84*drain*louver+40*ink(curb-.226,.03);
          r=a;g=a+4;b=a+7;
          rough=.31;water=.29;
        }
      }
    }
    color[k]=r;color[k+1]=g;color[k+2]=b;color[k+3]=255;
    // Red and alpha store independent surface offsets, green is the
    // conventional roughness channel, blue controls the local water film.
    field[k]=(hi*.68+mid*.32)*255;
    field[k+1]=rough*255;
    field[k+2]=water*255;
    field[k+3]=(lattice[(i*107+j*59)&65535]*.36+lo*.64)*255;
  }
  function texture(bytes,srgb){
    const t=new T.DataTexture(bytes,side,side,T.RGBAFormat,T.UnsignedByteType);
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.repeat.set(N+1,N+1);
    t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
    t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.anisotropy=mobile?2:4;
    t.needsUpdate=true;
    return t;
  }
  const map=texture(color,true),roughnessMap=texture(field,false);
  const surface=new T.MeshStandardMaterial({map,roughnessMap,metalness:.04,roughness:1});
  surface.name='chatgpt-meridian-rain';
  const mirror=new T.PerspectiveCamera(),view=new T.Matrix4(),vp=new T.Vector2();
  const up=new T.Vector3(),look=new T.Vector3(),clip=new T.Plane(),eq=new T.Vector4(),q=new T.Vector4();
  const strength={value:0};
  let day=false,gone=false,busy=false,target=null,first=true;
  function fallback(){
    strength.value=0;
    if(target)target.dispose();
    target=null;
    surface.onBeforeCompile=()=>{};
    surface.needsUpdate=true;
  }
  if(gl?.getRenderTarget && gl.getDrawingBufferSize && gl.setRenderTarget && gl.render && camera?.isPerspectiveCamera){
    try{
      target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false});
      target.texture.name='chatgpt-meridian-reflection';
      surface.onBeforeCompile=shader=>{
        if(!shader.vertexShader.includes('#include <project_vertex>') ||
           !shader.fragmentShader.includes('#include <opaque_fragment>'))return;
        Object.assign(shader.uniforms,{
          meridianMirror:{value:target.texture},meridianView:{value:view},meridianSheen:strength
        });
        shader.vertexShader='uniform mat4 meridianView; varying vec4 vMeridian;\n'+shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vMeridian=meridianView*modelMatrix*vec4(transformed,1.0);');
        shader.fragmentShader='uniform sampler2D meridianMirror; uniform float meridianSheen; varying vec4 vMeridian;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          #ifdef USE_ROUGHNESSMAP
            vec2 merUV=vMeridian.xy/max(.001,vMeridian.w)*.5+.5;
            vec2 merInset=min(merUV,1.-merUV);
            float merEdge=smoothstep(.003,.051,min(merInset.x,merInset.y));
            vec4 merFilm=texture2D(roughnessMap,vRoughnessMapUv);
            float merWet=merFilm.b*meridianSheen*merEdge;
            float merF=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
            float merGloss=.13+.57*merF*merF*merF;
            vec2 merOffset=(merFilm.ra-.5)*vec2(.006,.021)*(.53+roughnessFactor);
            vec2 merSpread=vec2(.0002,.001+roughnessFactor*.021);
            vec2 merTap=merUV+merOffset;
            vec3 merRef=texture2D(meridianMirror,merTap).rgb*.48;
            merRef+=texture2D(meridianMirror,merTap+merSpread).rgb*.26;
            merRef+=texture2D(meridianMirror,merTap-merSpread).rgb*.26;
            outgoingLight=mix(outgoingLight,merRef,merGloss*merWet);
          #endif
          #include <opaque_fragment>`);
      };
    }catch{fallback();}
  }

  // Project world points using the reflected camera itself. An oblique near
  // plane discards the apron below the street without changing the main camera.
  function project(){
    camera.updateWorldMatrix(true,false);
    mirror.copy(camera,false);
    mirror.position.setFromMatrixPosition(camera.matrixWorld);
    const height=ground.position.y;
    if(mirror.position.y<=height+.04)return false;
    mirror.position.y=2*height-mirror.position.y;
    camera.getWorldDirection(look);look.y*=-1;
    up.setFromMatrixColumn(camera.matrixWorld,1).normalize();up.x*=-1;up.z*=-1;
    mirror.up.copy(up);mirror.lookAt(look.add(mirror.position));mirror.updateMatrixWorld();
    clip.normal.set(0,1,0);clip.constant=-height-.007;clip.applyMatrix4(mirror.matrixWorldInverse);
    eq.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
    q.set(Math.sign(eq.x),Math.sign(eq.y),1,1).applyMatrix4(mirror.projectionMatrixInverse);
    const d=eq.dot(q);
    if(!(d>.00001))return false;
    eq.multiplyScalar(2/d);
    const m=mirror.projectionMatrix.elements;
    m[2]=eq.x-m[3];m[6]=eq.y-m[7];m[10]=eq.z-m[11];m[14]=eq.w-m[15];
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    view.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    return true;
  }
  function pass(){
    if(!day||gone||!target||busy||!ground.visible||ground.material!==surface)return;
    strength.value=0;
    if(!project())return;
    const previous=gl.getRenderTarget(),auto=gl.shadowMap?.autoUpdate;
    busy=true;
    try{
      gl.getDrawingBufferSize(vp);
      const scale=Math.min(.5,Math.sqrt((mobile?112000:226000)/Math.max(1,vp.x*vp.y)));
      target.setSize(Math.max(1,Math.round(vp.x*scale)),Math.max(1,Math.round(vp.y*scale)));
      ground.visible=false;
      if(gl.shadowMap&&!first)gl.shadowMap.autoUpdate=false;
      gl.setRenderTarget(target);
      gl.render(scene,mirror);
      first=false;strength.value=1;
    }catch{
      fallback();
    }finally{
      ground.visible=true;
      if(gl.shadowMap)gl.shadowMap.autoUpdate=auto;
      busy=false;
      gl.setRenderTarget(previous);
    }
  }
  function setDay(enabled){
    if(gone)return;
    day=!!enabled;first=true;strength.value=0;
    ground.material=day?surface:original;
  }
  function dispose(){
    if(gone)return;
    if(ground.material===surface)ground.material=original;
    gone=true;target?.dispose();surface.dispose();map.dispose();roughnessMap.dispose();
  }
  setDay(true);
  return {pass,setDay,dispose};
}

// Meridian retail elevations. One atlas holds all type, windows and reflected skyline.
// Local coordinates are horizontal along the facade, vertical, depth towards the street.
async function addFronts(api) {
  const T=api.THREE, root=new T.Group(), road=api.grid.roadMid(4);
  root.name='chatgpt-shopfronts';
  const fronts=api.world.buildings, mat=new T.Matrix4(), faces=[];
  if(!fronts?.isInstancedMesh) return root;
  for(let i=0;i<fronts.count;i++){
    fronts.getMatrixAt(i,mat);
    const e=mat.elements, s=Math.sign(road-e[12]), x=e[12]+s*e[0]/2,z=e[14], w=e[10], h=e[5];
    const dist=Math.abs(x-road);
    if(dist<api.grid.ROAD/2 || dist>api.grid.ROAD/2+5 || z<0 || z>145 || h<9 || w<17) continue;
    // Leave the entire atrium wall untouched, including its high windows and overhangs.
    if(x>road && z+w/2>46 && z-w/2<70) continue;
    faces.push({x,z,w:w-.08,h,s});
  }
  if(!faces.length)return root;
  faces.sort((a,b)=>a.z-b.z||a.x-b.x);
  let fold;
  try {fold=(await api.loadGLB('./assets/chatgpt/fold.glb')).scene;} catch (_) {}
  let seed=873;
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  const ice='#7bfded', ivory='#fff2ca', rose='#ffab88', snow='#edfbff';
  const brands=[
    ['FOLD','SOUND LAB',ice,'#103a3c'],
    ['ORBIT','PRIVATE BANK',ivory,'#211e24'],
    ['SORA','KITCHEN & BAR',ivory,'#481a2d'],
    ['TIDE','RECORDS',snow,'#10353f'],
    ['BASE 09','TRANSIT',ice,'#111d29'],
    ['LUMEN','OPTICS',snow,'#193836'],
    ['MUSE','HOTEL',ivory,'#251d29'],
    ['CINDER','COFFEE ROASTERS',rose,'#341d18'],
    ['ECHO','BOOKS & VINYL',snow,'#202129'],
    ['ATLAS','SOCIAL CLUB',ivory,'#163538'],
    ['SHIFT','ATELIER',snow,'#79251e'],
    ['VOLT','MOTORS',rose,'#141e22']
  ];
  const cv=document.createElement('canvas');
  cv.width=1024;cv.height=2048;
  const g=cv.getContext('2d');
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function shade(x,y,w,h,...colors){
    const grad=g.createLinearGradient(x,y,x,y+h);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    rect(x,y,w,h,grad);
  }
  function label(word,x,y,width,size,c,face='sans-serif',weight=600){
    g.textAlign='center';g.textBaseline='middle';g.font=weight+' '+size+'px '+face;
    g.fillStyle=c;g.shadowColor=c;g.shadowBlur=4;
    g.fillText(word,x,y,width);g.shadowBlur=0;
  }
  function emblem(id,x,y,c){
    g.fillStyle=c;g.strokeStyle=c;g.lineWidth=2.25;
    if(id%3===1) for(const r of [19,13,4]){
      g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
    } else if(id%3===2){
      for(const s of [-1,1]) {
        g.save();g.translate(x+s*10,y);g.rotate(s*.51);
        rect(-4,-18,8,36,c);g.restore();
      }
    } else for(let k=-2;k<=2;k++) {
      const h=38-Math.abs(k)*11;rect(x+7*k-2,y-h/2,4,h,c);
    }
  }
  rect(0,0,1024,2048,'#0b191f');
  const boards=[],fins=[],cases=[],ads=[];
  brands.forEach(([name,sub,ink,bg],i)=>{
    const y=i*96, fancy=i===1||i===2||i===6||i===9;
    shade(0,y,640,96,'#131a21',bg,bg,bg,'#101318');
    for(let side of [70,570])emblem(i,side,y+48,ink);
    label(name.split('').join(' '),320,y+38,396,52,ink,fancy?'serif':'sans-serif',fancy?500:800);
    label(sub.split('').join(' '),320,y+76,359,14,'#dccbb6');
    boards.push([4,y+4,632,88]);
    const x=(i%4)*125,k=1160+248*Math.floor(i/4);
    rect(x,k,125,244,bg);
    rect(x+8,k+8,109,3,ink);rect(x+8,k+233,109,3,ink);
    emblem(i,x+62,k+52,ink);
    label(name[0],x+62,k+124,83,77,ink,fancy?'serif':'sans-serif',800);
    label(String(i+1).padStart(2,'0'),x+62,k+195,89,33,'#f6dfbd','monospace');
    fins.push([3+x,k+3,119,238]);
  });
  // Four different backlit interiors. The brass frames and pull bars are real geometry.
  for(let n=0;n<4;n++){
    const x=649,y=286*n, warm=(n===1||n===3), pale=warm?'#ffdfaf':'#acf6ee', timber=warm?'#70452e':'#24404b';
    g.save();g.translate(x,y);
    shade(0,0,370,282,'#091522',timber,'#18202a','#09181e');
    for(let i=0;i<19;i++)rect(8+19*i,34,2,193,'#130d1450');
    for(let p=0;p<3;p++){
      const u=10+p*118;
      shade(u,31,105,170,'#00000017',warm?'#ca875380':'#90b8be60','#0000002e');
      if(n<2){
        for(let j=0;j<3;j++) {
          const yy=90+49*j;
          for(let h=0;h<5;h++){
            const height=9+26*rand(),left=u+4+19*h;
            rect(left,yy-height,15,height,[pale,'#303533','#b56e48','#bcae78','#164c58'][Math.floor(5*rand())]);
            rect(left+2,yy-4,9,1,'#fff4b8');
          }
          rect(u,yy,105,7,'#111a21');rect(u,yy+1,105,1.8,pale);
        }
      } else {
        rect(u+10,50,85,111,warm?'#39232b':'#153043');
        emblem(1+p,u+52,107,pale);rect(u+28,146,50,1.5,pale);
        rect(u+13,182,78,30,'#252326');rect(u+14,181,76,2,pale);
      }
      rect(u+4,20,98,2,pale);
      shade(u+4,23,98,62,'#f8e9ca49','#f8e9ca00');
    }
    rect(0,216,370,66,timber);rect(0,216,370,3,pale);
    shade(0,217,370,62,'#07090c33','#0c151cce');
    for(let p=0;p<4;p++){
      rect(10+88*p,0,4,282,'#17222c');rect(14+88*p,0,1,282,'#ccc4a26b');
    }
    rect(0,0,370,282,'#0d23345e');rect(0,152,370,1,'#cfe0ea7c');
    g.restore();cases.push([x+3,y+3,364,276]);
  }
  for(let i=0;i<3;i++){
    const x=504+i*173,c=[ice,ivory,snow][i];
    rect(x,1160,170,738,['#0f3c3b','#932c23','#1c272c'][i]);
    rect(x+9,1172,152,3,c);rect(x+9,1883,152,3,c);
    emblem(i,x+85,1220,c);
    g.save();g.translate(x+85,1520);g.rotate(-Math.PI/2);
    label(['M E T R O','S H I F T','P L A Z A'][i],0,-6,446,73,c,'sans-serif',800);
    label('M E R I D I A N    /    0 7',0,48,375,19,c);g.restore();
    label('07',x+85,1814,112,61,c,'monospace',400);
    ads.push([x+4,1164,162,730]);
  }
  // Reflected environment strip. A Fresnel-weighted lookup moves with the camera.
  shade(0,1920,1024,128,'#779eb5','#bbcbd1','#31454d','#757778');
  for(let i=0;i<40;i++) {
    const y=1922+58*rand(),x=25.6*i;
    rect(x,y,25.6,2012-y,['#213846','#112734','#37505d','#293543'][i%4]);
    rect(x,y,1.5,2010-y,'#81989f');
    for(let j=y+4;j<2007;j+=6)rect(x+3,j,18,1.1,rand()<.13?'#f1c792':'#4e687367');
    rect(x,2011,23,1,rand()<.4?ice:ivory);
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const panels=new T.MeshBasicMaterial({map,vertexColors:true});
  panels.onBeforeCompile=sh=>{
    sh.vertexShader='attribute float glaze; varying vec4 vElevation;\n'+sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nvElevation=vec4((modelMatrix*vec4(transformed,1.0)).xyz,glaze);');
    sh.fragmentShader='varying vec4 vElevation;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(vElevation.w>0.0){
        vec3 viewRay=normalize(cameraPosition-vElevation.xyz);
        float edge=1.0-abs(viewRay.x);
        vec2 uvSky=vec2(.5+.455*viewRay.z,clamp(.020-.056*viewRay.y,.003,.059));
        vec3 sky=texture2D(map,uvSky).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,sky,(.17+.62*edge*edge)*vElevation.w);
      }`);
  };
  const positions=[],colors=[],uv=[],glaze=[],indexes=[];
  const boxes=[[],[]];
  const black=0x14212a,steel=0x48565d,burnish=0xb89764, warm=0xffdeb1, dark=0x0b141a;
  for(const f of faces){
    const {x,z,w,h,s}=f;
    // +u goes to screen right when the viewer looks squarely into the shop.
    const p=(u,y,d)=>[x+s*d,y,z-s*u];
    function box(u,y,d,width,height,depth,color,lit=0){
      boxes[lit?1:0].push([p(u,y,d),[depth,height,width],new T.Color(color).multiplyScalar(lit||1)]);
    }
    function quad(u,y,d,width,height,tex,col=0xffffff,brightness=1,glass=0,blade=0){
      const [a,b,c,k]=tex,idx=glaze.length, rgb=new T.Color(col).multiplyScalar(brightness);
      for(const [l,t] of [[0,0],[1,0],[1,1],[0,1]]){
        const dx=(l-.5)*width,dy=y+(t-.5)*height;
        positions.push(...(blade?p(u,dy,d+dx*blade):p(u+dx,dy,d)));
        colors.push(rgb.r,rgb.g,rgb.b);glaze.push(glass);
        uv.push((a+c*l)/cv.width,1-(b+k*(1-t))/cv.height);
      }
      indexes.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
    }
    const prime=z>46&&z<70&&s>0;
    const ids=prime?[1,0]:z<46?[7,5]:z<102?(s>0?[4,3]:[2,6]):s>0?[10,8]:[9,11];
    const boundary=prime?w/2-11.94:(ids[0]%3-1)*1.09;
    const rib=ids[0]%2?burnish:steel;
    for(let i=0;i<2;i++){
      const id=ids[i],a=i===0?-w/2:boundary,b=i===0?boundary:w/2;
      const center=(a+b)/2,width=b-a-.042;
      const [,,ink,bg]=brands[id];
      if(id===0&&fold?.children.length){
        fold.name='chatgpt-fold';
        fold.rotation.y=api.headingToYaw(s>0?0:Math.PI);
        fold.position.set(...p(center,.016,.026));
        fold.scale.set(width/12,1,.572);
        fold.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
        root.add(fold);
      }else{
        box(center,2.19,.067,width,4.38,.13,black);
        box(center,3.795,.348,width,1.202,.467,dark);
        quad(center,3.797,.59,width-.46,1.02,boards[id],0xffffff,1.62);
        box(center,3.15,.653,width-.09,.127,1.278,black);
        box(center,3.162,1.305,width-.19,.059,.045,rib);
        box(center,3.083,1.231,width-.36,.027,.049,warm,2.17);
        for(let k=1;k<=9;k++)box(a+k*width/10,3.071,.831,.044,.026,.60,ink,1.62);
        box(center,.155,.254,width-.069,.29,.437,black);
        const outer=width/2-.293;
        for(const j of [-1,1]){
          const border=center+j*(width/2-.134);
          box(border,2.18,.31,.273,4.36,.528,steel);
          for(let k=-1;k<=1;k++)box(border+.082*k,2.19,.587,.033,4.34,.066,rib);
          const post=center+1.039*j;
          box(post,1.665,.27,.119,2.811,.291,black);
          box(post,1.668,.423,.036,2.807,.039,rib);
          const cover=outer-1.04,mid=center+j*(1.04+cover*.5);
          quad(mid,1.699,.212,cover,2.776,cases[(id+(j+1)/2)%4],0xffffff,1.12,.91);
          box(mid,1.701,.262,.057,2.799,.108,steel);
          box(mid,2.643,.251,cover,.067,.097,black);
          box(mid,.344,.31,cover,.045,.14,burnish);
          box(mid,2.852,.246,cover-.09,.031,.063,warm,1.03);
          quad(center+j*.5,1.691,.174,.99,2.764,cases[3],0x516c75,.74,1);
          box(center+j*.038,1.673,.214,.039,2.819,.102,steel);
          box(center+j*.172,1.413,.357,.049,.948,.051,burnish);
          for(const y of [1,1.834])box(center+j*.172,y,.258,.053,.049,.18,steel);
        }
      }
      // Two-sided blade signs read from both directions on the avenue.
      const end=center+(i?1:-1)*(width*.5-.54);
      for(const y of [4.68,7.18])box(end,y,.77,.107,.097,1.38,rib);
      box(end,5.921,1.22,.146,2.398,1.113,black);
      for(const side of [-1,1])quad(end+.081*side,5.92,1.22,1.064,2.315,fins[id],0xffffff,1.45,0,-side);
    }
    const floors=Math.max(1,Math.round((h-4.51)/3.46)),rise=(h-4.51)/floors;
    const count=ids[0]%2?11:9,pitch=w/count;
    box(0,4.421,.46,w,.23,.95,black);
    box(0,4.399,.958,w,.052,.066,warm,1.315);
    for(let j=0;j<floors;j++){
      const base=4.51+j*rise;
      box(0,base+.193,.168,w,.392,.36,black);
      box(0,base+.391,.194,w,.049,.42,rib);
      if(j%5===2)box(0,base+.201,.366,w,.193,.583,steel);
      for(let u=0;u<count;u++){
        const mid=(u+.5)*pitch-w*.5,lit=rand()<.071;
        const tint=[0x4c6676,0x314960,0x648293,0x395467,0x6a7783][Math.floor(rand()*5)];
        quad(mid,base+.191+rise*.5,.035,pitch,rise-.37, cases[lit?1:2],
          lit?0xffd69d:tint,lit?.98:.86,lit?.45:1.21);
        if(j<3&&rand()<.52)box(mid,base+rise-.266,.063,pitch-.06,.451,.035,lit?warm:steel,lit?.67:0);
      }
    }
    for(let k=0;k<=count;k++){
      const u=k*pitch-w/2;
      box(u,(h+4.48)/2,.123,.073,h-4.48,.269,black);
      if(k%4===0||k===count){
        box(u,(h+4.48)/2,.242,.231,h-4.48,.495,steel);
        box(u,(h+4.48)/2,.498,.111,h-4.48,.043,rib);
      }
    }
    if(!prime&&h>=14){
      const u=.20*w*(s>0?1:-1);
      box(u,8.64,.644,1.925,7.811,.269,dark);
      quad(u,8.64,.79,1.842,7.70,ads[ids[0]%3],0xffffff,1.41);
    }
    box(0,h-.165,.22,w+.11,.402,.486,steel);
  }
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  shell.setAttribute('glaze',new T.Float32BufferAttribute(glaze,1));
  shell.setIndex(indexes);
  shell.computeBoundingSphere();
  const skin=new T.Mesh(shell,panels);
  skin.name='chatgpt-elevations';
  root.add(skin);
  const unit=new T.BoxGeometry();
  boxes.forEach((arr,j)=>{
    const m=j?new T.MeshBasicMaterial():new T.MeshStandardMaterial({metalness:.415,roughness:.37});
    const inst=new T.InstancedMesh(unit,m,arr.length);
    inst.name=j?'chatgpt-shop-lights':'chatgpt-shop-trim';
    arr.forEach(([pos,size,tint],idx)=>{
      mat.makeScale(...size).setPosition(...pos);
      inst.setMatrixAt(idx,mat);inst.setColorAt(idx,tint);
    });
    inst.castShadow=!j;inst.receiveShadow=!j;
    inst.computeBoundingSphere();root.add(inst);
  });
  root.userData.fronts=faces;
  api.scene.add(root);
  return root;
}

// Meridian promenade. Poses are local +Z, while heading and motion use the host helpers.
// Everything is cosmetic. No colliders, save writes, timers or gameplay dependency.
function addLife(api){
  const T=api.THREE, root=new T.Group(), PI=Math.PI;
  root.name='chatgpt-street-life';
  api.scene.add(root);
  // Walk short stretches between groups of people who are talking or window shopping.
  // The east side of the bridge is deliberately clear for the arcade entrance.
  const actors=[
    // x, z, heading, pace, end of walk, height factor, outfit, start phase in metres
    [26.17,52.7, PI/2,1.04,68.5,.987,0,2.1],
    [27.03,59.3,1.21,0,0,.951,3],
    [27.42,60.14,-2.03,0,0,1.013,5],
    [26.13,79.5,-PI/2,.99,96.8,1.04,2,4.5],
    [27.25,86,-3.03,0,0,.93,4],
    [47.95,74,PI/2,.85,96,.969,1,4.2],
    [48.94,90,.6,0,0,.95,6],[49.11,90.95,-1.94,0,0,1.055,3],
    [26.24,123,PI/2,1,143.5,1,6,11],
    [48.1,123,-PI/2,1.09,140,.97,4,14],
    [26.3,155,PI/2,.97,171,.95,1,7],
    [47.9,155,PI/2,1.2,172,1.02,0,2]
  ].map(([x,z,a,s,e,h,k,p=0],i)=>({x,z,a,s,e,h,k,p,phase:i*1.737}));
  // Jacket, trousers, skin, hair, footwear
  const wardrobe=[
    [0x2d6977,0x303749,0xb77a54,0x2c2023,0xeedccb],
    [0xe3a145,0x283145,0x88553d,0x18151c,0xe6ede8],
    [0xbbd6e1,0x4b595d,0xe4ae89,0xb38549,0x343d47],
    [0xae4b44,0x29344a,0xe1a885,0x2b2235,0xede3db],
    [0xccb998,0x425265,0x6e3e2b,0x16131d,0xba7546],
    [0x30394e,0x666459,0xc99674,0x4d3429,0x333640],
    [0x63857b,0x3b3742,0xa56741,0x1d1618,0xdaceb9]
  ];
  let xyz=[],ix=[],rgb=[];
  const c=new T.Color();
  function vertex(x,y,z,col,t=1){
    xyz.push(x,y,z);c.setHex(col).multiplyScalar(t);rgb.push(c.r,c.g,c.b);
  }
  function shape(rings,colour=0xffffff,n=9){
    const base=xyz.length/3;
    for(let j=0;j<rings.length;j++){
      const [y,w,d,z=0,x=0,t=1]=rings[j];
      for(let k=0;k<n;k++){
        const a=2*PI*k/n, p=base+j*n+k,q=base+j*n+(k+1)%n;
        vertex(x+w*Math.sin(a),y,z+d*Math.cos(a),colour,t);
        if(j)ix.push(p-n,q-n,p,q-n,q,p);
      }
    }
    const top=base+n*(rings.length-1);
    for(let k=1;k<n-1;k++)ix.push(base,base+k+1,base+k,top,top+k,top+k+1);
  }
  function block(x,y,z,w,h,d,col,slope=0){
    const p=xyz.length/3;
    for(let j of [-1,1])for(let k of [-1,1])for(let l of [-1,1])
      vertex(x+l*w*.5+slope*j,y+j*h*.5,z+k*d*.5,col,j>0?1:.77);
    for(const i of [0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3])ix.push(i+p);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(ix);g.computeVertexNormals();xyz=[];ix=[];rgb=[];return g;
  }
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
  const batches=[];
  function part(name,column,copies=1,material=cloth){
    const m=new T.InstancedMesh(geometry(),material,actors.length*copies);
    m.name=name;m.castShadow=material===cloth;m.receiveShadow=true;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(let i=0;i<actors.length;i++){
      const outfit=wardrobe[actors[i].k];
      for(let j=0;j<copies;j++)m.setColorAt(i*copies+j,c.setHex(outfit[column]??0xffffff));
    }
    // Cover every point of all closed paths, without computing fresh union bounds per tick.
    m.boundingSphere=new T.Sphere(new T.Vector3(37,1,110),66);
    root.add(m);batches.push(m);return m;
  }
  shape([[-.066,.157,.104,0,0,.52],[.033,.172,.122],[.125,.145,.104]]);
  const hip=part('Waist',1);
  shape([[0,.163,.121,0,0,.62],[.034,.174,.131],[.117,.145,.104],[.296,.179,.124,.012],
    [.381,.204,.101],[.42,.185,.079],[.455,.078,.056]]);
  shape([[.415,.093,.096],[.485,.088,.081]],0xa3abb6);
  const jacket=part('Jacket',0);
  // Two zipper tapes, sleeve patch, phone sling and metal closures.
  block(0,.245,.13,.011,.346,.011,0x222c38);
  block(.092,.294,.124,.075,.016,.017,0xf3cd91);
  block(0,.23,-.12,.033,.36,.014,0x252737,.162);
  block(-.013,.215,-.148,.236,.152,.068,0x25282f,.026);
  block(-.015,.229,-.186,.189,.009,.003,0x91acad,.001);
  block(.061,.213,-.191,.015,.036,.008,0xe8c192);
  const trim=part('Sling and trim',null);
  shape([[-.072,.055,.05],[.025,.061,.054]]);
  shape([[-.005,.058,.061,.035],[.044,.085,.093,.015],[.133,.092,.101],[.195,.076,.076],[.215,.047,.051]]);
  shape([[.063,.015,.015,.108],[.075,.019,.018,.109],[.107,.01,.009,.097]],0xf4e5dd,6);
  const face=part('Face',2);
  shape([[.106,.094,.092,-.017],[.16,.11,.119,-.018],[.22,.077,.091,-.03],[.24,.026,.044,-.035]]);
  shape([[.046,.085,.051,-.055],[.119,.097,.071,-.046]]);
  const hair=part('Crown',3);
  shape([[-.043,.068,.055,-.088],[.097,.099,.063,-.073],[.164,.077,.062,-.065]]);
  const bob=part('Long hair',3);
  block(0,.101,.094,.155,.031,.022,0x222d3c);
  block(0,.105,.106,.14,.003,.002,0x769499);
  const lenses=part('Eyewear',null);
  shape([[-.292,.046,.053,0,0,.67],[-.236,.055,.058],[-.052,.067,.07],[.006,.065,.058],[.055,.041,.041]]);
  const sleeves=part('Jacket sleeves',0,2);
  shape([[-.233,.044,.043,0,0,.57],[-.199,.052,.049],[-.078,.055,.058],[.024,.049,.048]]);
  const cuff=part('Cuffs',0,2);
  shape([[-.344,.022,.031],[-.306,.034,.049],[-.247,.025,.034],[-.224,.026,.028]]);
  const hands=part('Hands',2,2);
  shape([[-.467,.049,.059],[-.403,.064,.075],[-.175,.081,.083],[-.038,.091,.097],[.051,.074,.069]]);
  const thigh=part('Thighs',1,2);
  shape([[-.417,.051,.056],[-.381,.057,.058],[-.181,.07,.081,-.008],[-.086,.063,.073],[.022,.057,.066]]);
  const calf=part('Calves',1,2);
  shape([[-.082,.067,.143,.069],[-.059,.068,.144,.069],[-.031,.064,.134,.066],[.034,.055,.075,.005],[.059,.053,.062]],0xffffff,10);
  shape([[-.085,.064,.144,.069],[-.066,.071,.148,.069]],0x8d8c8e);
  const trainer=part('Trainers',4,2);
  // Feathered ground contact. Vertex alpha avoids textures and hard shadow rims.
  const disc=new T.CircleGeometry(.43,14);disc.rotateX(-PI/2);
  const rgba=new Float32Array(disc.attributes.position.count*4);rgba[3]=.77;
  disc.setAttribute('color',new T.BufferAttribute(rgba,4));
  const shadowMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const shade=new T.InstancedMesh(disc,shadowMat,actors.length);
  shade.name='Contact shadows';shade.boundingSphere=hip.boundingSphere.clone();root.add(shade);batches.push(shade);
  // Small-scale furniture is merged into one static mesh.
  const graph=0x242e34, gold=0xfcb958,stone=0xc6bcae,umber=0x815039;
  for(const z of [53,56.35,63.1,68.7,81,89,97,128,133,137,151,166]){
    for(const x of z<72?[27.67]:[27.67,46.33]){
      function tube(y0,y1,r,colour){shape([[y0,r,r,z,x],[y1,r,r,z,x]],colour,9);}
      tube(.01,.089,.104,graph);tube(.087,.193,.08,graph);tube(.19,.829,.061,graph);
      tube(.73,.769,.063,gold);tube(.825,.873,.071,0x606566);
    }
  }
  for(const [x,z] of [[27.27,65.99],[46.78,84],[27.26,95.5],[46.71,136],[27.26,149]]){
    const s=x<37?1:-1;
    for(const d of [-.69,.69]){
      block(x,.212,z+d,.48,.39,.089,graph);
      block(x-s*.28,.577,z+d,.065,.489,.05,graph,-s*.037);
      block(x,.63,z+d,.47,.045,.055,graph);
      block(x+s*.178,.525,z+d,.044,.189,.04,graph);
    }
    for(let i=0;i<5;i++)block(x+(i-2)*.116,.432,z,.105,.065,1.96,i%2?umber:0xb77349);
    for(let i=0;i<3;i++)block(x-s*(.286+.014*i),.571+.101*i,z,.063,.091,1.96,i%2?0xba784e:umber);
  }
  let seed=231;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [x,z] of [[27.26,55],[27.26,83.5],[46.72,88.5],[46.72,130.7],[27.24,145.7]]){
    block(x,.103,z,.73,.185,1.89,graph);
    block(x,.336,z,.871,.39,2.03,stone);
    block(x,.515,z,.914,.064,2.082,0xd7cfc5);
    block(x,.55,z,.795,.025,1.96,0x493937);
    block(x+(x<37?.438:-.438),.345,z,.019,.038,.26,gold);
    for(let j=0;j<44;j++){
      const bx=x+(random()-.5)*.626,bz=z+(random()-.5)*1.66,h=.14+random()*.29;
      const range=.28*(random()-.5),skew=.37*(random()-.5);
      shape([[.55,.028,.027,bz,bx],[.55+h*.48,.063,.061,bz+skew*.33,bx+range*.33],[.55+h,.004,.004,bz+skew,bx+range]],
        [0x36644b,0x2d7753,0x819d60,0x445e42][j%4],4);
    }
  }
  const furniture=new T.Mesh(geometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.61,flatShading:true}));
  furniture.name='Promenade seating and planting';furniture.castShadow=true;furniture.receiveShadow=true;root.add(furniture);
  const pose=new T.Object3D(),base=new T.Matrix4(),head=new T.Matrix4(),motion=new T.Matrix4();
  function place(batch,i,x,y,z,rx=0,ry=0,rz=0,factor=1,parent=base){
    pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz);pose.scale.setScalar(factor);
    pose.updateMatrix();motion.multiplyMatrices(parent,pose.matrix);
    batch.setMatrixAt(i,motion);
  }
  let seconds=0;
  function tick(dt){
    seconds+=Math.max(0,dt);
    const ref=api.camera?.position;
    root.visible=!ref||(Math.abs(ref.x-37)<117 && ref.z>-37 && ref.z<263);
    if(!root.visible)return;
    for(let i=0;i<actors.length;i++){
      const a=actors[i],s=a.s, height=a.h;
      let yaw=a.a,z=a.z,walk=0,weight=0;
      if(s){
        const length=a.e-a.z,d=(seconds*s+a.p)%(2*length);
        const run=a.a<0?(d+length)%(2*length):d;
        z+=Math.min(run,length*2-run);
        const u=run%length;
        const dir=run<length?1:-1;
        const turn=Math.min(1,Math.max(0,1-(length-u)/.58));
        yaw=dir*(.5-turn*turn*(3-2*turn))*PI;
        weight=Math.min(1,u/.41,(length-u)/.41);
        walk=2*PI*(seconds*s+a.p)/(1.062*height);
      }
      const f=api.headingForward(yaw);
      pose.position.set(a.x+.027*f.x,0,z+.027*f.z);pose.rotation.set(0,api.headingToYaw(yaw),0);
      pose.scale.setScalar(height);pose.updateMatrix();base.copy(pose.matrix);
      const bobbing=Math.sin(seconds*2.1+a.phase),cycling=Math.sin(walk)*weight;
      const hipY=.927-.037*cycling*cycling;
      place(hip,i,0,hipY,0,0,.056*cycling);
      const torso=hipY+.069+.005*bobbing;
      place(jacket,i,0,torso,0,.039,-.089*cycling);
      place(trim,i,0,torso,0,.039,-.089*cycling);
      place(face,i,0,torso+.485,.012,.01*bobbing,.17*bobbing-.056*cycling);
      head.copy(motion);
      place(hair,i,0,0,0,0,0,0,1,head);
      place(bob,i,0,0,0,0,0,0,i%3===1?1:.001,head);
      place(lenses,i,0,0,0,0,0,0,i%4===3?.001:1,head);
      place(shade,i,0,.018,.044);
      for(const sign of [-1,1]){
        const j=2*i+(sign>0?1:0),swing=sign*cycling,arm=.075-swing*.329+bobbing*.031;
        const ax=sign*.19,ay=torso+.365,az=swing*.018;
        place(sleeves,j,ax,ay,az,arm,0,sign*.088);
        const elbowX=ax+sign*.023,elbowY=ay-.276*Math.cos(arm),elbowZ=az-.276*Math.sin(arm);
        const elbow=arm-.269-Math.abs(swing)*.096;
        place(cuff,j,elbowX,elbowY,elbowZ,elbow);
        place(hands,j,elbowX,elbowY,elbowZ,elbow);
        // Signed stance phase with linear travel at floor speed. Solve both links
        // from the ankle target so knees bend forwards during foot clearance.
        const p=(walk/(2*PI)+(sign<0?.5:0)+.25)%1;
        const air=p<.5?0:Math.sin((2*p-1)*PI);
        const reach=s?weight*(p<.5?.2655-p*1.062:-.2655*Math.cos((2*p-1)*PI)):sign*.057;
        const ankle=.086+.114*air*air*weight;
        const dy=hipY-ankle,dist=Math.min(.869,Math.hypot(reach,dy));
        const alpha=-Math.atan2(reach,dy)-Math.acos(Math.min(1,(.443**2+dist**2-.428**2)/(.886*dist)));
        const ky=hipY-.443*Math.cos(alpha),kz=-.443*Math.sin(alpha),hx=sign*.089;
        place(thigh,j,hx,hipY,0,alpha);
        place(calf,j,hx,ky,kz,Math.atan2(kz-reach,ky-ankle));
        place(trainer,j,hx,ankle,reach,.17*air*air*weight);
      }
    }
    for(const m of batches)m.instanceMatrix.needsUpdate=true;
  }
  tick(0);
  return {tick};
}

// Matching lighting and street props for review only. With look=host, Grok's
// materials, time of day and geometry stay intact for comparison.
function streetStudy(api){
  const {THREE:T,scene,world:W,renderer,grid}=api;
  const wet=makeWetStreet(api),life=addLife(api);
  const street=grid.roadMid(4),arc=grid.blockMid(4)-13;
  const root=new T.Group();root.name='chatgpt-avenue';scene.add(root);

  const dark=new T.MeshStandardMaterial({color:0x323c45,roughness:.46,metalness:.42});
  const strip=new T.MeshBasicMaterial({color:0xffdfaa});
  const steel=new T.MeshStandardMaterial({color:0x8e826b,metalness:.51,roughness:.37});
  const unit=new T.BoxGeometry(1,1,1);
  const blocks=new Map();
  function panel(x,y,z,w,h,d,mat){
    if(!blocks.has(mat))blocks.set(mat,[]);
    blocks.get(mat).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  }
  // A second, higher transit line closes the distant end of the street view.
  for(const [z,y] of [[93,12.5],[137,16.4]]){
    panel(street,y,z,31,.92,4.5,dark);
    for(const sign of [-1,1]){
      panel(street,y+.19,z+2.24*sign,31,.143,.18,steel);
      panel(street,y-.22,z+2.24*sign,31,.065,.16,strip);
      panel(street,y+.71,z+2.19*sign,31,.063,.11,steel);
    }
    for(let j=-6;j<=6;j++){
      panel(street+2*j,y-.53,z,.15,.14,4.38,steel);
      panel(street+2*j,y-.62,z,.067,.039,3.8,strip);
    }
  }
  for(const [m,ms] of blocks){
    const b=new T.InstancedMesh(unit,m,ms.length);ms.forEach((x,i)=>b.setMatrixAt(i,x));b.castShadow=true;root.add(b);
  }
  const palms=api.loadGLB('./assets/chatgpt/palm.glb').then(({scene:tree})=>{
    const sites=[];
    for(const x of [27.55,46.35])for(const z of [50,76,92,125,142])sites.push([x,z]);
    tree.updateMatrixWorld(true);
    tree.traverse(obj=>{
      if(!obj.isMesh)return;
      const palms=new T.InstancedMesh(obj.geometry,obj.material,sites.length);
      for(const [i,[x,z]] of sites.entries())palms.setMatrixAt(i,new T.Matrix4().makeTranslation(x,.01,z).multiply(obj.matrixWorld));
      palms.castShadow=palms.receiveShadow=true;root.add(palms);
    });
  }).catch(()=>{
    for(const x of [27.55,46.35])for(const z of [50,76,92,125,142]){
      const trunk=new T.Mesh(new T.CylinderGeometry(.12,.18,5.8,7),dark);
      trunk.position.set(x,2.9,z);root.add(trunk);
      const canopy=new T.Mesh(new T.IcosahedronGeometry(1.5,1),new T.MeshStandardMaterial({color:0x275847}));
      canopy.scale.set(1.2,.65,1);canopy.position.set(x,5.87,z);root.add(canopy);
    }
  });
  const sky=W.sky.material.uniforms,bu=W.buildings.material.uniforms;
  const orig=[W.hemi.color,W.hemi.groundColor,W.sun.color,W.fog.color,bu.wall.value,sky.top.value,sky.hor.value,sky.glow.value].map(c=>c.clone());
  const base=[W.hemi.intensity,W.sun.intensity,W.fog.density,bu.glow.value,sky.stars.value];
  const daylight=[0xe0f5ff,0xc4aa8f,0xffe5ba,0xacc2d5,0x36404e,0x5792c1,0xdef0f9,0xffe6c2];
  W.sun.target.position.set(street,0,arc+4);scene.add(W.sun.target);
  W.sun.position.set(street-25,58,arc-15);
  const sc=W.sun.shadow.camera;Object.assign(sc,{left:-31,right:31,top:31,bottom:-31,near:.65,far:148});sc.updateProjectionMatrix();
  W.sun.shadow.mapSize.set(1024,1024);W.sun.shadow.normalBias=.025;
  W.ground.receiveShadow=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const stage={
    ready:Promise.all([palms,addFronts(api)]),
    setDay(day){
      stage.day=day;wet.setDay(day);
      [W.hemi.color,W.hemi.groundColor,W.sun.color,W.fog.color,bu.wall.value,sky.top.value,sky.hor.value,sky.glow.value]
        .forEach((c,i)=>day?c.setHex(daylight[i]):c.copy(orig[i]));
      [W.hemi.intensity,W.sun.intensity,W.fog.density,bu.glow.value,sky.stars.value]=day?[1.85,2.41,.012,.12,0]:base;
      W.fogColor.copy(W.fog.color);W.sun.castShadow=day;
      W.rain.visible=W.strips.visible=W.lamps.visible=!day;
    },
    tick(dt){life.tick(dt);},pass(){wet.pass();}
  };
  stage.setDay(true);return stage;
}

async function addCourier(api){
  const {THREE:T,G,scene,headingToYaw}=api;
  const {scene:model,animations}=await api.loadGLB('./assets/chatgpt/runner.glb');
  const mixer=new T.AnimationMixer(model),clips={};
  for(const key of ['Idle','Walk','Run']){
    const clip=animations.find(c=>c.name===key);
    if(!clip)throw Error('Courier missing clip '+key);
    clips[key]=mixer.clipAction(clip);
  }
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  model.name='chatgpt-courier';model.visible=false;scene.add(model);
  const disc=new T.Mesh(new T.CircleGeometry(.4,20),new T.MeshBasicMaterial({transparent:true,color:0x0a0f18,opacity:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  disc.rotation.x=-Math.PI/2;disc.scale.y=1.31;disc.visible=false;scene.add(disc);
  let last='',x=G.P.x,z=G.P.z,speed=0;
  function tick(dt,h,standing){
    const p=G.P, moving=dt>0?Math.hypot(p.x-x,p.z-z)/dt:0;
    x=p.x;z=p.z;
    speed+=((moving>9?0:moving)-speed)*Math.min(1,dt*15);
    const foot=G.mode==='foot'&&G.started;
    const show=foot && p.atkT<0 && p.parryT<0 && p.dodgeT<=0 && p.hp>0;
    if(foot)p.f.g.visible=!show;
    model.visible=disc.visible=show;
    if(!show)return;
    model.position.set(x,h,z);disc.position.set(x,h+.026,z);
    model.rotation.y=headingToYaw(p.aim);
    const next=standing||speed<.17?'Idle':speed<2.9?'Walk':'Run';
    if(next!==last){
      if(last)clips[last].fadeOut(.16);
      clips[next].reset().play();if(last)clips[next].fadeIn(.16);last=next;
    }
    clips[next].timeScale=next==='Idle'?1:Math.min(1.58,Math.max(.63,speed/(next==='Run'?3.9:1.44)));
    mixer.update(dt);
  }
  return {tick,model,get clip(){return last;}};
}

// Positions are based on the actual host footprint. The walkable room is in
// that footprint, not a remote scene. Local X = +world Z, depth = +world X.
async function openGallery(api){
  const {THREE:T,world,grid,scene,G,headingToYaw,hits}=api;
  const tower=world.buildings,tx=new T.Matrix4(),at=new T.Vector3(),size=new T.Vector3(),q=new T.Quaternion();
  const street=grid.roadMid(4),block=grid.blockMid(4);
  let idx=-1;
  for(let i=0;i<tower.count;i++){
    tower.getMatrixAt(i,tx);tx.decompose(at,q,size);
    if(at.x>street && at.x<street+30 && at.z<block && at.z>block-25 && size.y>15.1){idx=i;break;}
  }
  if(idx<0)throw Error('The tower is absent on this map.');
  const gate=at.x-size.x/2, origin=at.z;
  const hall=new T.Group();hall.name='chatgpt-arcade';hall.position.set(gate,.014,origin);
  hall.rotation.y=headingToYaw(Math.PI);
  const V=(u,d)=>({x:gate+d,z:origin+u});
  const geom=new T.BoxGeometry(1,1,1);
  const trim=new T.MeshStandardMaterial({metalness:.42,roughness:.32,color:0x293543});
  const amber=new T.MeshBasicMaterial({color:0xffe4ab});
  function box(u,h,d,w,height,depth,m=trim){
    const o=new T.Mesh(geom,m);o.scale.set(w,height,depth);o.position.set(u,h,-d);hall.add(o);
  }
  let resolved=false;
  try{
    const data=await api.loadGLB('./assets/chatgpt/atrium.glb');
    const s=new T.Box3().setFromObject(data.scene);
    if(s.min.x> -9 || s.max.x<9 || s.max.y<14 || s.min.z> -19)throw Error('Wrong gallery bounds');
    hall.add(data.scene);resolved=true;
  }catch(e){
    // Low-detail walk-through survives a missing asset, including both stairways.
    box(0,-.063,10,20,.14,20);box(0,7.5,19.9,20,15,.22);box(0,14.92,10,20,.18,20);
    for(const s of [-1,1]){
      box(s*9.93,7.5,10,.14,15,20);
      for(let i=0;i<3;i++){
        box(s*9.6,3.6+i*4.5,10,.52,.15,20,amber);
        if(i){box(s*8,i*4.5-.1,10,4,.2,20);box(0,i*4.5-.1,18,12,.2,4);}
      }
    }
    for(let j=0;j<2;j++){
      const h=j*4.5,d=j?12.5:9,sign=j?-1:1;
      for(let n=0;n<32;n++){
        box(sign*((n+.5)*9.2/32-4.6),h+4.5*(n+1)/32-.11,d,9.2/32,.22,1.62);
        box(sign*(n*9.2/32-4.6),h+4.5*(n+1)/32,d,.035,.022,1.6,amber);
      }
      box(sign*5.4,h+4.39,d,1.76,.22,3.4);
    }
  }
  // Continuous tower lintel above the three floors, fascia and brass reveals.
  box(0,14.74,.03,20,.53,.45);box(0,14.4,-.14,19.8,.054,.19,amber);
  for(const s of [-1,1]){
    box(s*9.81,7.33,0,.55,14.66,.8);box(s*9.63,7.31,-.432,.05,14.51,.08,amber);
    box(s*9.98,7.42,10,.12,14.94,20);
  }
  const panel=document.createElement('canvas');panel.width=1024;panel.height=112;
  const c=panel.getContext('2d');c.fillStyle='#0f171e';c.fillRect(0,0,1024,112);
  c.fillStyle='#ffdf9d';c.font='bold 50px sans-serif';c.textAlign='center';c.fillText('07     /     M E R I D I A N     A R C A D E',512,73);
  const tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;
  const logo=new T.Mesh(new T.PlaneGeometry(10.06,1.1),new T.MeshBasicMaterial({map:tex}));
  logo.position.set(0,4.18,.33);hall.add(logo);box(0,4.18,0,10.12,1.16,.58);
  box(0,3.59,-.27,10.12,.034,.14,amber);
  const glows=[[-3,7.1,5,0xffd9b5,52],[3,11.8,14,0xbceaff,91]];
  for(const [u,y,d,col,k] of glows){const lamp=new T.PointLight(col,k,14);lamp.position.set(u,y,-d);hall.add(lamp);}
  size.y-=15;at.y+=15;
  tower.setMatrixAt(idx,tx.compose(at,q,size));tower.instanceMatrix.needsUpdate=true;
  tower.computeBoundingSphere();scene.add(hall);
  const flights=[{d:9,s:1},{d:12.5,s:-1}];
  const state={gate,origin,model:resolved,level:0,height:0,trip:null,near:null,V};
  // Footprint override only. Driving, enemies and all other buildings retain host collision.
  function wall(x,z,r=.43){
    const u=z-origin,d=x-gate,a=Math.abs(u);
    if(d>=-r && d<21.7 && a<10.6){
      if(state.trip)return true;
      if(state.level===0){
        if(a>6.55 || d>18.15)return true;
        if(a<3.73&&a>.45&&(Math.abs(d-7.22)<.81||Math.abs(d-14.88)<.81))return true;
        if(a<4.93 && Math.abs(d-9)<1.28)return true;
        return false;
      }
      const right=state.level===1&&u>=5.03&&u<=8.4&&d>=7.96&&d<=13.54;
      const left=state.level===2&&u<=-5.03&&u>=-8.4&&d>=11.16&&d<=13.54;
      const surround=d>.64 && d<18.1 && a<8.4 && (a>=6.59||d>=16.48);
      const post=Math.abs(a-7.567)<.57 && (Math.abs(d-5.75)<.69||Math.abs(d-15.31)<.69);
      return !(right||left||surround)||post;
    }
    if(state.level>0)return true;
    if(x>24 && x<25.7+r && z>=48 && z<=70)return true;
    return hits(x,z,r);
  }
  world.footHits=wall;
  function spot(){
    if(state.trip||G.mode!=='foot')return null;
    for(let i=0;i<2;i++){
      const f=flights[i],up=state.level===i;
      if(!up && state.level!==i+1)continue;
      const s=f.s*(up?1:-1),a=V(-5.64*s,f.d);
      if(Math.hypot(G.P.x-a.x,G.P.z-a.z)<1.54)return {i,up,s,a,d:f.d,to:up?i+1:i};
    }
    return null;
  }
  function ride(){
    const choice=spot();
    if(!choice)return false;
    state.trip={...choice,t:0,u0:G.P.z-origin,d0:G.P.x-gate};
    return true;
  }
  function advance(dt){
    const f=state.trip;
    if(!f)return;
    f.t=Math.min(1,f.t+dt/5.45);
    const k=f.t*f.t*(3-2*f.t),along=-5.6+11.2*k,blend=Math.min(1,k/.095);
    const u=f.u0*(1-blend)+f.s*along*blend;
    const v=V(u,f.d0*(1-blend)+f.d*blend);
    state.height=4.5*(state.level+(f.up?1:-1)*Math.max(0,Math.min(1,(along+4.6)/9.2)));
    Object.assign(G.P,v,{aim:f.s*Math.PI/2,walk:0});
    G.P.f.g.position.set(v.x,state.height,v.z);
    G.P.f.g.rotation.y=headingToYaw(G.P.aim);
    G.camAim=G.P.aim;
    if(f.t>=1){state.level=f.to;state.trip=null;state.height=4.5*state.level;}
  }
  return Object.assign(state,{ride,advance,spot,wall});
}

// The normal game never imports this module. The offline version and #meridian
// use the same camera, model loaders, inputs and Stronghold simulation.
function launchMeridian(api,mod){
  const {G,IN,camera,THREE:T,headingForward:forward,grid}=api;
  const {C,P}=G;
  const hold=(x,a,b)=>Math.max(a,Math.min(b,x));
  const blendAngle=(a,b,q)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*q;
  const options=new URLSearchParams(location.search);
  const host=options.get('look')==='host',manualCamera=options.get('camera')==='host';
  const stage=host?null:streetStudy(api);
  const sheet=document.createElement('style');sheet.textContent="body.meridian-view{--edge:max(4vw,env(safe-area-inset-left),22px);--amber:#ffd372;--ice:#9aeee0}\nbody.meridian-view #start{display:none!important}\nbody.meridian-view:not(.mr-active) #hud,body.mr-tour #hud,body.mr-riding #hud,body.mr-quiet :is(#bars,#hint,#topL,#mm,#obj,#menu,#stage,#feed,#modline,#toasts){display:none!important}\nbody.mr-quiet #btns .b{background:#0a17256e;border-color:#f2fcffc7;box-shadow:none;font-family:system-ui;color:white}\nbody.mr-quiet #stick{background:#0a17253a;border-color:#eef5ff6b}\nbody.mr-quiet #nub{background:#eff6ff8a}\nbody.mr-full #chatgpt-meridian .mr-bar{top:calc(72px + env(safe-area-inset-top));right:calc(env(safe-area-inset-right) + 8px)}\n#chatgpt-meridian{font-family:Inter,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;position:fixed;inset:0;z-index:3;pointer-events:none;color:white;text-shadow:0 1px 9px #020e21a3}\n#chatgpt-meridian *{box-sizing:border-box}\n#chatgpt-meridian button{line-height:1.1;font-family:inherit;font-size:14px;font-weight:650;letter-spacing:.01em;border-radius:8px;border:1px solid #f7f9fc40;padding:14px 20px;pointer-events:auto;background:#08141ed9;color:#f6f8fb;min-height:44px;display:flex;gap:10px;align-items:center;justify-content:center;touch-action:manipulation;transition:background .18s ease}\n#chatgpt-meridian button:hover{background:#263642}\n#chatgpt-meridian button:active{transform:translateY(1px)}\n#chatgpt-meridian button:focus-visible{outline:3px solid white;outline-offset:3px}\n#chatgpt-meridian button:disabled{opacity:.5;pointer-events:none}\n#chatgpt-meridian .mr-go{background:var(--amber);color:#141a21;border-color:#ffd475}\n#chatgpt-meridian .mr-go:hover{background:#ffe49a}\n#chatgpt-meridian .mr-mask{position:absolute;inset:0;background:linear-gradient(180deg,#030d1a99 0%,transparent 21%,transparent 55%,#050e17c9 100%),linear-gradient(72deg,#030d18a6 0%,transparent 48%)}\n#chatgpt-meridian .mr-id{position:absolute;top:max(4.5vh,calc(env(safe-area-inset-top) + 12px));left:var(--edge);display:flex;align-items:center;gap:15px}\n#chatgpt-meridian .mr-lines{transform:skew(-22deg);display:inline-block;background:var(--amber);height:27px;width:7px;box-shadow:11px 0 var(--amber),22px 0 var(--amber);margin-right:20px}\n#chatgpt-meridian .mr-id b{display:block;font-weight:860;font-size:17px;letter-spacing:.14em;line-height:1.2}\n#chatgpt-meridian .mr-id small{font-size:9px;letter-spacing:.33em;font-weight:560;color:#ffffffd9}\n#chatgpt-meridian .mr-bar{position:absolute;right:max(var(--edge),env(safe-area-inset-right));top:max(3.7vh,calc(env(safe-area-inset-top) + 10px));display:flex;gap:7px}\n#chatgpt-meridian .mr-bar button{font-size:12px;padding:11px 15px;min-height:39px;background:#07141ebf}\n#chatgpt-meridian .mr-bar svg{width:16px;height:16px}\n#chatgpt-meridian .mr-deck{position:absolute;bottom:max(5.7vh,calc(env(safe-area-inset-bottom) + 14px));left:var(--edge);max-width:calc(100vw - var(--edge) * 2)}\n#chatgpt-meridian .mr-zone{display:flex;gap:12px;align-items:center;font:700 11px/1.2 ui-monospace,monospace;letter-spacing:.17em;color:var(--amber)}\n#chatgpt-meridian .mr-zone i{display:inline-block;width:35px;height:1px;background:currentColor}\n#chatgpt-meridian h1{font-size:clamp(44px,min(8vw,10vh),104px);line-height:.97;letter-spacing:-.056em;font-weight:700;margin:10px 0 20px}\n#chatgpt-meridian .mr-actions{display:flex;gap:9px;flex-wrap:wrap}\n#chatgpt-meridian .mr-help{margin-top:13px;color:#e5e8e9;font-size:13px;line-height:1.4;font-weight:480}\n#chatgpt-meridian .mr-trip{position:absolute;left:var(--edge);bottom:max(6vh,calc(env(safe-area-inset-bottom) + 16px));padding:14px 20px 13px;background:#07131bc9;backdrop-filter:blur(9px);border-left:3px solid var(--amber);border-radius:0 7px 7px 0}\n#chatgpt-meridian .mr-trip b{display:block;font-size:17px;margin-top:6px;font-weight:600;letter-spacing:-.02em}\n#chatgpt-meridian .mr-trip small{font:650 10px ui-monospace,monospace;color:var(--amber);letter-spacing:.15em}\n#chatgpt-meridian .mr-loc{position:absolute;left:max(14px,env(safe-area-inset-left));top:max(3.7vh,calc(env(safe-area-inset-top) + 10px));font:650 11px ui-monospace,monospace;letter-spacing:.11em;padding:11px 12px;background:#0c1724a6;border-radius:6px}\n#chatgpt-meridian .mr-loc em{font-style:normal;color:var(--amber)}\n#chatgpt-meridian #mr-ride{position:absolute;top:calc(70px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);white-space:nowrap}\n#chatgpt-meridian [hidden],body.mr-active #chatgpt-meridian .mr-mask,body:not(.mr-active) #chatgpt-meridian :is(.mr-loc,#mr-hud,#mr-repeat),body:not(.mr-tour) #chatgpt-meridian :is(.mr-trip,#mr-manual),body.mr-tour #chatgpt-meridian :is(.mr-loc,#mr-hud,#mr-repeat),body.mr-full #chatgpt-meridian :is(.mr-loc,#mr-repeat,#mr-day),body.duel #chatgpt-meridian{display:none!important}\n@media(max-width:660px){\n #chatgpt-meridian .mr-actions{gap:6px}\n #chatgpt-meridian .mr-actions button{font-size:13px;padding:12px 14px}\n #chatgpt-meridian .mr-bar{right:12px}\n #chatgpt-meridian .mr-bar button{font-size:11px;padding:9px 11px;gap:5px}\n #chatgpt-meridian .mr-bar button svg{display:none}\n #chatgpt-meridian .mr-help{font-size:12px}\n #chatgpt-meridian .mr-loc{font-size:10px;letter-spacing:.03em;padding:12px 8px}\n}\n@media(max-width:495px){body.mr-active:not(.mr-tour) #chatgpt-meridian #mr-day{display:none}}\n@media(max-height:520px){\n #chatgpt-meridian h1{font-size:37px;margin:6px 0 12px}\n #chatgpt-meridian .mr-deck{bottom:max(12px,env(safe-area-inset-bottom))}\n #chatgpt-meridian .mr-help{font-size:11px;margin-top:6px}\n #chatgpt-meridian .mr-actions button{padding:10px 16px;font-size:13px}\n #chatgpt-meridian .mr-trip{padding:8px 14px;bottom:max(12px,env(safe-area-inset-bottom))}\n}\n@media(max-width:360px){#chatgpt-meridian .mr-actions button{font-size:12px;padding:11px 10px}}\n";
  const panel=document.createElement('section');panel.id='chatgpt-meridian';panel.innerHTML="<div class=\"mr-mask\">\n <div class=\"mr-id\"><i class=\"mr-lines\"></i><span><b>NEON RIFT</b><small>STRONGHOLD</small></span></div>\n <div class=\"mr-deck\">\n  <div class=\"mr-zone\"><i></i>DISTRICT 07</div>\n  <h1>Meridian</h1>\n  <div class=\"mr-actions\">\n   <button id=\"mr-tour\" class=\"mr-go\" disabled><svg width=\"12\" height=\"14\" viewBox=\"0 0 12 14\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M1 1Q1 .3 2 .8L11 6.4Q12 7 11 7.6L2 13.2Q1 13.7 1 13Z\"/></svg>Take the tour</button>\n   <button id=\"mr-drive\" disabled>Drive</button>\n   <button id=\"mr-walk\" disabled>Walk</button>\n  </div>\n  <div class=\"mr-help\" id=\"mr-status\" aria-live=\"polite\">Loading the district\u2026</div>\n </div>\n</div>\n<div class=\"mr-loc\"><em>07</em> &nbsp;<span id=\"mr-place\">MERIDIAN</span></div>\n<div class=\"mr-bar\">\n <button id=\"mr-day\"><svg viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" aria-hidden=\"true\"><path d=\"M8 2a8 8 0 1 0 10 10A8 8 0 0 1 8 2Z\"/></svg><span id=\"mr-cycle\">Dusk</span></button>\n <button id=\"mr-repeat\" title=\"Restart the guided drive\">Replay</button>\n <button id=\"mr-manual\">Take control</button>\n <button id=\"mr-hud\" title=\"Toggle the full game controls\">HUD +</button>\n</div>\n<div class=\"mr-trip\"><small id=\"mr-part\">01 &nbsp; / &nbsp; 05</small><b id=\"mr-guide\">Meridian Avenue</b></div>\n<button hidden class=\"mr-go\" id=\"mr-ride\">Ride up</button>\n";
  document.head.appendChild(sheet);document.body.appendChild(panel);
  const $=id=>document.getElementById('mr-'+id),cls=document.body.classList;
  cls.add('meridian-view','mr-quiet');
  const route={phase:'title',guided:false,elapsed:0,age:0,events:[],hall:null,actor:null};
  mod.route=route;
  const road=grid.roadMid(4),bridge=grid.blockMid(4)-13,park=bridge+4.35;
  const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
  let fresh=true,lastMode=null,saved=null,wait=0,freeTurn=0,floorCue=null;
  const cp=new T.Vector3(),cl=new T.Vector3(),want=new T.Vector3(),target=new T.Vector3();
  const history=route.events;
  function phase(name){
    if(route.phase===name)return;
    route.phase=name;route.age=0;
    history.push({name,time:+route.elapsed.toFixed(3),x:P.x,z:P.z});
    if(history.length>32)history.shift();
    const step={drive:[1,'Meridian Avenue'],park:[2,'Arriving at the arcade'],exit:[2,'Leaving the coupe'],approach:[3,'Crossing the promenade'],lobby:[3,'Entering the atrium'],gallery:[4,'Ground floor'],board:[4,'Approaching the escalator'],up:[5,'Riding to the gallery'],view:[5,'Walk forward for level 03']};
    if(step[name]){
      setText($('part'),'0'+step[name][0]+'  /  05');setText($('guide'),step[name][1]);
    }
  }
  function setGuide(v){route.guided=v;cls.toggle('mr-tour',v);}
  function cancel(){
    if(!route.guided)return;
    setGuide(false);phase('explore');
  }
  function place(driving){
    Object.assign(C,{x:road+4.92,z:bridge-14,aim:Math.PI/2,vAim:Math.PI/2,spd:0});
    Object.assign(P,{x:driving?C.x:road+8.1,z:driving?C.z:bridge-6.25,aim:Math.PI/2,walk:0});
    G.camAim=Math.PI/2;G.camPitch=.141;G.camFree=0;
    P.f.g.position.set(P.x,0,P.z);P.f.g.visible=false;
    C.g.position.set(C.x,0,C.z);C.g.rotation.y=api.headingToYaw(C.aim);
  }
  place(true);
  function begin(mode){
    if(!route.loaded || G.started)return;
    const driving=mode!=='walk';
    place(driving);
    G.mode=driving?'car':'foot';setGuide(mode==='tour');phase(route.guided?'drive':'explore');
    cls.add('mr-active');api.start();fresh=true;lastMode=G.mode;
  }
  $('tour').onclick=()=>begin('tour');$('drive').onclick=()=>begin('drive');$('walk').onclick=()=>begin('walk');
  $('repeat').onclick=()=>location.reload();$('manual').onclick=cancel;
  $('hud').onclick=()=>{
    const quiet=cls.toggle('mr-quiet');cls.toggle('mr-full',!quiet);
    setText($('hud'),quiet?'HUD +':'HUD −');
  };
  $('day').hidden=host;
  if(stage)$('day').onclick=()=>{stage.setDay(!stage.day);setText($('cycle'),stage.day?'Dusk':'Daylight');};
  $('ride').onclick=()=>{cancel();route.hall?.ride();};
  function synthetic(mx,my){
    if(!saved)saved=[IN.mx,IN.my];
    IN.mx=mx;IN.my=my;
  }
  function walkTo(point,next,speed,dt){
    const dx=point.x-P.x,dz=point.z-P.z,d=Math.hypot(dx,dz);
    if(d<.105){synthetic(0,0);phase(next);return;}
    const aim=Math.atan2(dz,dx);
    G.camAim=blendAngle(G.camAim,aim,1-Math.exp(-dt*4.2));
    const f=forward(G.camAim),throttle=Math.sqrt(Math.min(speed,d*6)/6.4);
    synthetic(throttle*(-dx*f.z+dz*f.x)/d,throttle*(dx*f.x+dz*f.z)/d);
  }
  function before(dt){
    if(!route.loaded||!G.started||G.panel)return;
    const hall=route.hall;
    route.elapsed+=dt;route.age+=dt;
    const intent=Math.hypot(IN.mx,IN.my)>.08 || Object.values(IN.keys).some(Boolean)||Object.keys(IN.edge).length>0||G.camFree>1.4;
    if(route.guided&&intent)cancel();
    if(!route.guided&&hall?.spot() && IN.edge.act){IN.edge.act=false;hall.ride();}
    if(hall?.trip){
      // The ride is constrained to the tread centre. Ignore ability inputs until landing.
      IN.edge={};synthetic(0,0);
      return;
    }
    if(!route.guided)return;
    const time=route.age;
    synthetic(0,0);
    if(route.phase==='drive'){
      if(time<.85)return;
      const d=park-C.z;
      const aim=Math.PI/2-Math.atan2(road+6.57-C.x,Math.max(1.9,d));
      const turn=hold((aim-C.aim)*2.12,-.45,.45);
      const v=Math.min(7.85,Math.max(0,d*1.48),Math.sqrt(Math.max(0,14*(d-.07))));
      synthetic(turn,v/(30+2*(api.S.lv.garage-1)));
      if(d<.28 && C.spd<.58)phase('park');
      if(time>11)cancel();
    }else if(route.phase==='park'&&time>.72){
      if(G.mode==='car' && Math.abs(C.spd)<1){IN.edge.act=true;phase('exit');}
      else if(time>1.7)cancel();
    }else if(route.phase==='exit'){
      G.camAim=blendAngle(G.camAim,-.65,1-Math.exp(-dt*2.7));
      if(time>.83)phase('approach');
    }else if(route.phase==='approach'){
      if(!hall){cancel();return;}
      walkTo(hall.V(1.65,-1.1),'lobby',1.93,dt);
    }else if(route.phase==='lobby'){
      walkTo(hall.V(-.08,3.96),'gallery',2.62,dt);
    }else if(route.phase==='gallery'){
      if(time<1.55){G.camAim=blendAngle(G.camAim,0,dt*4);return;}
      walkTo(hall.V(-5.62,5.15),'board',2.42,dt);
    }else if(route.phase==='board'){
      walkTo(hall.V(-5.62,9),'up',1.87,dt);
      if(route.phase==='up'&&!hall.ride())cancel();
    }else if(route.phase==='up'&&!hall.trip){
      phase('view');G.camAim=0;
    }else if(route.phase==='view'){
      G.camAim=blendAngle(G.camAim,-.29,dt*3);
      if(time>2.1)cancel();
    }
    if(route.age>12)cancel();
  }
  function pose(dt){
    if(manualCamera && G.started && !route.hall?.trip && !route.hall?.level && P.x<47.6)return;
    if(G.mode!=='car' && G.mode!=='foot'){fresh=true;return;}
    const h=route.hall,inside=h&&P.x>h.gate-.85 && Math.abs(P.z-h.origin)<10;
    const narrow=camera.aspect<.91,level=h?.height||0;
    let fov=54,rate=10;
    if(!G.started||G.mode==='car'){
      const a=api.chaseCameraPose(C.x,C.z,C.aim,0,0,Math.abs(C.spd)>23,{
        back:narrow?9.0:7.72,height:narrow?3.14:2.57,lookAhead:4.2,lookHeight:1.45,
        fovBase:narrow?65:52.5,fovBoost:6,backBoost:.85
      });
      const intro=G.started?0:Math.sin(Math.min(1,G.rt*.24)*1.67);
      const offset=narrow?-.16:-.82-.32*intro;
      const f=forward(C.aim);
      let x=a.camX+f.z*offset,z=a.camZ-f.x*offset;
      for(let i=1;i<=20;i++){
        const k=i/20;
        if(api.hits(C.x+(x-C.x)*k,C.z+(z-C.z)*k,.28)){
          x=C.x+(x-C.x)*(i-1)/20;z=C.z+(z-C.z)*(i-1)/20;break;
        }
      }
      want.set(x,a.camY+.08*intro,z);target.set(a.lookX,a.lookY,a.lookZ);fov=a.fov;
    }else if(h?.trip){
      const s=h.trip.s;
      // A lateral travelling camera on the open side of the flight, clear of the gallery beams.
      want.set(P.x-3.48,level+2.05,P.z-1.36*s);
      target.set(P.x+.65,level+1.42,P.z+.54*s);fov=narrow?68:61;rate=6;
    }else{
      const f=forward(G.camAim);
      const inLobby=inside && h.level===0;
      const upper=!!h?.level;
      let dist=upper?2.86:inLobby?3.25:4.48;
      const shoulder=upper?.28:.53;
      let d=dist;
      for(let i=1;i<=16;i++){
        const k=dist*i/16,x=P.x-f.x*k-f.z*shoulder,z=P.z-f.z*k+f.x*shoulder;
        if(h&&((x>=h.gate-.07&&x<=h.gate+20.3&&Math.abs(z-h.origin)<10.1)||inside)){
          if(Math.abs(z-h.origin)<8.72 && x<h.gate+18.6 && (!upper || x>h.gate+.32))continue;
        }
        if(api.hits(x,z,.21)){d=Math.max(.56,k-.29);break;}
      }
      const pitch=hold(G.camPitch,.08,1);
      want.set(P.x-f.x*d-f.z*shoulder,1.52+level+Math.sin(pitch)*d,P.z-f.z*d+f.x*shoulder);
      target.set(P.x+f.x*2-f.z*shoulder*.38,1.39+level+(inLobby?.75:0),P.z+f.z*2+f.x*shoulder*.38);
      fov=narrow?67:inside?61:54;
      if(route.guided&&route.phase==='gallery'&&route.age<1.47){
        want.set(h.gate+.8,1.78,h.origin-.53);target.set(h.gate+10.08,4.34,h.origin+.1);fov=63;
      }
      if(route.guided&&route.phase==='board'){
        want.set(P.x-3.94,2.27,P.z-1.05);target.set(P.x+2.11,1.69,P.z+(narrow?.65:1.47));fov=62;
      }
      if(route.phase==='view'){want.set(h.gate+5.9,6.59,h.origin+6.65);target.set(h.gate+12.15,6.21,h.origin+3.85);}
      if(freeTurn>0){
        rate=5.6;
        if(route.guided && narrow){
          const t=freeTurn/.85;
          target.x+=t*1.74;target.z-=t*.37;
        }
      }
    }
    const k=fresh?1:1-Math.exp(-dt*rate);
    cp.lerp(want,k);cl.lerp(target,k);camera.position.copy(cp);
    camera.lookAt(cl);camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    api.world.sky.position.copy(cp);fresh=false;
  }
  function after(dt){
    if(saved){[IN.mx,IN.my]=saved;saved=null;}
    const h=route.hall,step=G.panel?0:dt;
    if(G.started&&lastMode==='car'&&G.mode==='foot'){
      if(route.guided){
        // Step onto the open curb side after the host completes the normal exit.
        const f=forward(C.aim),x=C.x+f.z*2.52,z=C.z-f.x*2.52;
        if(!api.hits(x,z,.45)){P.x=x;P.z=z;}
        P.aim=-.8;
      }
      P.f.g.position.set(P.x,0,P.z);P.f.g.visible=true;freeTurn=.85;
    }
    if(h){
      if(G.mode!=='foot'){h.trip=null;h.level=0;h.height=0;}
      else if(h.trip)h.advance(step);
      if(G.mode==='foot'){P.f.g.position.y=h.height;P.light.position.y=h.height+2.4;}
    }
    if(G.started)lastMode=G.mode;
    freeTurn=Math.max(0,freeTurn-step);
    if(!G.started)P.f.g.visible=false;
    route.actor?.tick(step,h?.height||0,!!h?.trip);
    if(G.wind?.pts && (route.guided || cls.contains('mr-quiet')))G.wind.pts.visible=false;
    const cue=route.guided?null:h?.spot();
    $('ride').hidden=!cue;
    if(cue)setText($('ride'),(cue.up?'Ride up':'Ride down')+' · 0'+(cue.to+1)+'   [E]');
    const lobby=h && P.x>=h.gate-.28 && P.x<h.gate+20 && Math.abs(P.z-h.origin)<10;
    setText($('place'),G.mode==='car'?Math.round(Math.abs(C.spd)*3.6)+' KM/H':lobby?['PLAZA','SOUND','GARDEN'][h.level]:'MERIDIAN');
    if(floorCue!==!!h?.trip){floorCue=!!h?.trip;cls.toggle('mr-riding',floorCue);}
    stage?.tick(step);pose(dt);
  }
  api.on('beforeStep',before);api.on('afterCamera',after);
  api.on('beforeRender',()=>{if(!route.hall?.level)stage?.pass();});
  mod.ready=Promise.allSettled([
    openGallery(api).then(h=>route.hall=h),
    addCourier(api).then(model=>route.actor=model),
    stage?.ready
  ]).then(outcomes=>{
    const problems=outcomes.filter(item=>item.status==='rejected');
    for(const q of problems)console.warn('Meridian fallback:',q.reason?.message);
    $('tour').disabled=!route.hall;
    $('drive').disabled=$('walk').disabled=false;
    setText($('status'),problems.length?'Some models are unavailable. You can still explore.':'Drive under the bridge, step out and ride up to the gallery.');
    route.loaded=true;return route;
  });
  return mod.ready;
}
export default {
  id:'chatgpt.arcade',name:'Meridian Arcade',owner:'chatgpt',
  init(api){if(api.version>=4&&api.review)return launchMeridian(api,this);}
};
