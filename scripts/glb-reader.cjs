// Minimal GLB reader + area-weighted surface sampler.
const fs=require('fs');
function readGLB(file){
  const b=fs.readFileSync(file);
  if(b.readUInt32LE(0)!==0x46546c67) throw Error('not glb '+file);
  let off=12,json,bin;
  while(off<b.length){const len=b.readUInt32LE(off),type=b.readUInt32LE(off+4);const chunk=b.subarray(off+8,off+8+len);
    if(type===0x4E4F534A)json=JSON.parse(chunk.toString('utf8'));else if(type===0x004E4942)bin=chunk;off+=8+len;}
  return {json,bin};
}
const N={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},C={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function accessor(g,i){const a=g.json.accessors[i],v=g.json.bufferViews[a.bufferView];const comps=C[a.type],sz=N[a.componentType];
  const stride=v.byteStride||comps*sz,base=(v.byteOffset||0)+(a.byteOffset||0);const out=new Float64Array(a.count*comps);
  for(let k=0;k<a.count;k++)for(let c=0;c<comps;c++){const o=base+k*stride+c*sz;let x;
    switch(a.componentType){case 5126:x=g.bin.readFloatLE(o);break;case 5125:x=g.bin.readUInt32LE(o);break;case 5123:x=g.bin.readUInt16LE(o);break;case 5121:x=g.bin[o];break;case 5122:x=g.bin.readInt16LE(o);break;case 5120:x=g.bin.readInt8(o);break;}
    if(a.normalized){if(a.componentType===5121)x/=255;else if(a.componentType===5123)x/=65535;else if(a.componentType===5122)x=Math.max(x/32767,-1);else if(a.componentType===5120)x=Math.max(x/127,-1);}
    out[k*comps+c]=x;}
  return out;}
function mul(a,b){const r=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];r[i*4+j]=s;}return r;}
function local(n){if(n.matrix)return n.matrix.slice();const t=n.translation||[0,0,0],q=n.rotation||[0,0,0,1],s=n.scale||[1,1,1];const[x,y,z,w]=q;
  return [(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0, 2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0, 2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0, t[0],t[1],t[2],1];}
function tris(file){const g=readGLB(file);const out=[];// [ax,ay,az,bx,...]
  const ext=g.json.extensionsUsed||[];
  const scene=g.json.scenes[g.json.scene||0];
  const walk=(ni,m)=>{const n=g.json.nodes[ni];const M=mul(m,local(n));
    if(n.mesh!==undefined)for(const p of g.json.meshes[n.mesh].primitives){if(p.mode!==undefined&&p.mode!==4)continue;
      const P=accessor(g,p.attributes.POSITION);const cnt=P.length/3;const I=p.indices!==undefined?accessor(g,p.indices):Float64Array.from({length:cnt},(_,i)=>i);
      const tp=new Float64Array(P.length);for(let i=0;i<cnt;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];tp[i*3]=M[0]*x+M[4]*y+M[8]*z+M[12];tp[i*3+1]=M[1]*x+M[5]*y+M[9]*z+M[13];tp[i*3+2]=M[2]*x+M[6]*y+M[10]*z+M[14];}
      for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;out.push(tp[a],tp[a+1],tp[a+2],tp[b],tp[b+1],tp[b+2],tp[c],tp[c+1],tp[c+2]);}}
    for(const c of n.children||[])walk(c,M);};
  for(const r of scene.nodes)walk(r,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  return {tris:Float64Array.from(out),ext};}
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
// sample count points; edgeShare fraction sampled along sharp triangle edges (crease emphasis)
function sample(T,count,seed=7){const r=rng(seed);const n=T.length/9;const cum=new Float64Array(n);let tot=0;
  for(let i=0;i<n;i++){const o=i*9;const ux=T[o+3]-T[o],uy=T[o+4]-T[o+1],uz=T[o+5]-T[o+2],vx=T[o+6]-T[o],vy=T[o+7]-T[o+1],vz=T[o+8]-T[o+2];
    const cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx;tot+=Math.hypot(cx,cy,cz)/2;cum[i]=tot;}
  const pts=new Float64Array(count*6);
  for(let k=0;k<count;k++){const t=r()*tot;let lo=0,hi=n-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<t)lo=m+1;else hi=m;}
    const o=lo*9;let a=r(),b=r();if(a+b>1){a=1-a;b=1-b;}
    for(let c=0;c<3;c++)pts[k*6+c]=T[o+c]+(T[o+3+c]-T[o+c])*a+(T[o+6+c]-T[o+c])*b;
    const ux=T[o+3]-T[o],uy=T[o+4]-T[o+1],uz=T[o+5]-T[o+2],vx=T[o+6]-T[o],vy=T[o+7]-T[o+1],vz=T[o+8]-T[o+2];
    let cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx;const l=Math.hypot(cx,cy,cz)||1;pts[k*6+3]=cx/l;pts[k*6+4]=cy/l;pts[k*6+5]=cz/l;}
  return pts;}
function bounds(T){const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<T.length;i+=3)for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],T[i+c]);mx[c]=Math.max(mx[c],T[i+c]);}return{mn,mx};}
module.exports={tris,sample,bounds,readGLB};
