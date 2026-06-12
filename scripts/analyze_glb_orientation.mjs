#!/usr/bin/env node
/* Offline GLB geometry analyzer — ground truth for the COORDINATES.md import contract.
   Pure node, no deps: parses GLB (JSON + BIN chunks), walks the node hierarchy,
   reads POSITION accessors, and reports per model:
     - raw bbox extents (x/y/z)
     - plan-axis pick (longest of x/z) and wheelbase-band extents (bottom 22% of height)
     - roof-band centroid offset along each plan axis (top 35% of height)
     - animation clip names
   Usage: node scripts/analyze_glb_orientation.mjs assets/*.glb */
import fs from 'fs';

function parseGlb(buf){
  if(buf.readUInt32LE(0)!==0x46546C67)throw new Error('not a GLB');
  let off=12,json=null,bin=null;
  while(off<buf.length){
    const len=buf.readUInt32LE(off),type=buf.readUInt32LE(off+4);
    const chunk=buf.subarray(off+8,off+8+len);
    if(type===0x4E4F534A)json=JSON.parse(chunk.toString('utf8'));
    else if(type===0x004E4942)bin=chunk;
    off+=8+len;
  }
  return {json,bin};
}
function matIdentity(){return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];}
function matMul(a,b){ /* column-major like glTF */
  const o=new Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++){
    let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];
    o[c*4+r]=s;
  }
  return o;
}
function matFromTRS(t,q,s){
  const [x,y,z,w]=q;
  const x2=x+x,y2=y+y,z2=z+z;
  const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;
  const sx=s[0],sy=s[1],sz=s[2];
  return [
    (1-(yy+zz))*sx,(xy+wz)*sx,(xz-wy)*sx,0,
    (xy-wz)*sy,(1-(xx+zz))*sy,(yz+wx)*sy,0,
    (xz+wy)*sz,(yz-wx)*sz,(1-(xx+yy))*sz,0,
    t[0],t[1],t[2],1,
  ];
}
function applyMat(m,x,y,z){
  return [
    m[0]*x+m[4]*y+m[8]*z+m[12],
    m[1]*x+m[5]*y+m[9]*z+m[13],
    m[2]*x+m[6]*y+m[10]*z+m[14],
  ];
}
function nodeLocalMat(n){
  if(n.matrix)return n.matrix.slice();
  return matFromTRS(n.translation||[0,0,0],n.rotation||[0,0,0,1],n.scale||[1,1,1]);
}
function readPositions(json,bin,accIdx){
  const acc=json.accessors[accIdx];
  if(acc.componentType!==5126||acc.type!=='VEC3')return null;
  const bv=json.bufferViews[acc.bufferView];
  const stride=bv.byteStride||12;
  const base=(bv.byteOffset||0)+(acc.byteOffset||0);
  const out=new Float32Array(acc.count*3);
  for(let i=0;i<acc.count;i++){
    const p=base+i*stride;
    out[i*3]=bin.readFloatLE(p);
    out[i*3+1]=bin.readFloatLE(p+4);
    out[i*3+2]=bin.readFloatLE(p+8);
  }
  return out;
}
function analyze(file){
  const {json,bin}=parseGlb(fs.readFileSync(file));
  const sceneIdx=json.scene||0;
  const scene=json.scenes[sceneIdx];
  const pts=[]; /* world-space sampled vertices */
  const SAMPLE=7; /* every 7th vertex keeps big models cheap */
  const visit=(idx,parent)=>{
    const n=json.nodes[idx];
    const m=matMul(parent,nodeLocalMat(n));
    if(n.mesh!=null){
      const mesh=json.meshes[n.mesh];
      for(const prim of mesh.primitives||[]){
        if(prim.attributes&&prim.attributes.POSITION!=null){
          const pos=readPositions(json,bin,prim.attributes.POSITION);
          if(pos)for(let i=0;i<pos.length;i+=3*SAMPLE)
            pts.push(applyMat(m,pos[i],pos[i+1],pos[i+2]));
        }
      }
    }
    for(const c of n.children||[])visit(c,m);
  };
  for(const root of scene.nodes||[])visit(root,matIdentity());
  if(!pts.length)return {file,empty:true};
  let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of pts)for(let a=0;a<3;a++){if(p[a]<min[a])min[a]=p[a];if(p[a]>max[a])max[a]=p[a];}
  const size=[max[0]-min[0],max[1]-min[1],max[2]-min[2]];
  const h=size[1];
  const roofY=min[1]+h*0.65,wheelY=min[1]+h*0.22,topY=min[1]+h*0.85,floorY=min[1]+h*0.08;
  let roofN=0,roofX=0,roofZ=0,topN=0,topX=0,topZ=0,hwN=0,hwX=0,hwZ=0;
  let wMinX=Infinity,wMaxX=-Infinity,wMinZ=Infinity,wMaxZ=-Infinity;
  let fMinX=Infinity,fMaxX=-Infinity,fMinZ=Infinity,fMaxZ=-Infinity;
  for(const p of pts){
    if(p[1]>=roofY){roofN++;roofX+=p[0];roofZ+=p[2];}
    if(p[1]>=topY){topN++;topX+=p[0];topZ+=p[2];}
    const w=(p[1]-min[1])*(p[1]-min[1]);
    hwN+=w;hwX+=p[0]*w;hwZ+=p[2]*w;
    if(p[1]<=wheelY){
      if(p[0]<wMinX)wMinX=p[0];if(p[0]>wMaxX)wMaxX=p[0];
      if(p[2]<wMinZ)wMinZ=p[2];if(p[2]>wMaxZ)wMaxZ=p[2];
    }
    if(p[1]<=floorY){
      if(p[0]<fMinX)fMinX=p[0];if(p[0]>fMaxX)fMaxX=p[0];
      if(p[2]<fMinZ)fMinZ=p[2];if(p[2]>fMaxZ)fMaxZ=p[2];
    }
  }
  const ctr=[(min[0]+max[0])/2,(min[1]+max[1])/2,(min[2]+max[2])/2];
  const roof=roofN?[roofX/roofN-ctr[0],roofZ/roofN-ctr[2]]:[0,0];
  const top=topN?[topX/topN-ctr[0],topZ/topN-ctr[2]]:[0,0];
  const hwc=hwN?[hwX/hwN-ctr[0],hwZ/hwN-ctr[2]]:[0,0];
  const anims=(json.animations||[]).map(a=>a.name||'(unnamed)');
  return {
    file,
    verts:pts.length,
    size:size.map(v=>+v.toFixed(3)),
    planLongest:size[0]>=size[2]?'x':'z',
    wheelband:{x:+(wMaxX-wMinX).toFixed(3),z:+(wMaxZ-wMinZ).toFixed(3)},
    floorband:{x:+(fMaxX-fMinX).toFixed(3),z:+(fMaxZ-fMinZ).toFixed(3)},
    roofOffsetFrac:{x:+(roof[0]/(size[0]||1)).toFixed(4),z:+(roof[1]/(size[2]||1)).toFixed(4)},
    topOffsetFrac:{x:+(top[0]/(size[0]||1)).toFixed(4),z:+(top[1]/(size[2]||1)).toFixed(4)},
    hwOffsetFrac:{x:+(hwc[0]/(size[0]||1)).toFixed(4),z:+(hwc[1]/(size[2]||1)).toFixed(4)},
    anims,
  };
}
for(const f of process.argv.slice(2)){
  try{console.log(JSON.stringify(analyze(f)));}
  catch(e){console.log(JSON.stringify({file:f,error:e.message}));}
}
