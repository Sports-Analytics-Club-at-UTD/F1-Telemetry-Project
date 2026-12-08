/* ==================== Extract Internals ==================== */
// Pulls the interior out of the F1 2022 Generic model in data/car-models/full-cars
// Keeps the pieces inside the bodywork, sorts them into our parts and writes one node per part in the garage's car space
// The preview flag colours each part flat so the sorting can be checked
// Needs the gltf transform core, extensions and functions packages on NODE_PATH, then compress the result
//   node frontend/scripts/extract-internals.cjs data/car-models/full-cars/f1-2022-generic.glb internals-raw.glb
//   gltf-transform optimize internals-raw.glb frontend/public/models/internals.glb --compress draco //     --texture-compress webp --texture-size 1024 --simplify false --join false --flatten false --palette false --instance false
// eslint-disable-next-line @typescript-eslint/no-require-imports
const {NodeIO}=require("@gltf-transform/core");const {ALL_EXTENSIONS}=require("@gltf-transform/extensions");
const [src,dst,flag]=process.argv.slice(2); const PREVIEW=flag==="--preview";
const SKIP=new Set(["Livery","Glass","tyres","rims","mirror","Steer","brake"]);
function classify(mat,c,s){
  const [x,y,z]=c, ax=Math.abs(x);
  if(SKIP.has(mat)) return null;
  if(z>-0.2||z<-3.1||ax>0.75||y>1.0) return null;
  if(mat==="carbon") return null;
  if(s[0]>1.0) return null;                       // suspension and driveshafts across the car
  if(ax>0.45) return null;
  if(mat==="exhaust") return "power-unit";
  if(z>-0.8&&Math.max(...s)>0.3) return "fuel";
  if(y<0.3&&z>-1.5&&z<-1.0) return "battery";
  if(z<-2.3){ if(y>0.75) return null; return "gearbox"; }
  return "power-unit";
}
const COL={"power-unit":[0.9,0.2,0.2,1],battery:[0.2,0.85,0.3,1],fuel:[0.95,0.75,0.1,1]};
// The source car points +z with its axles at z = 1.92 and -2.72; ours points +x with axles 3.4 m apart about x = 0
const K=3.4/(1.92+2.72), MID=(1.92-2.72)/2;
const toCar=(x,y,z)=>[(z-MID)*K, y*K, -x*K];
(async()=>{
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc=await io.read(src); const root=doc.getRoot();
const scene=root.listScenes()[0];
const groups={}; for(const k of Object.keys(COL)){ const n=doc.createNode(k); groups[k]={node:n,mesh:doc.createMesh(k)}; n.setMesh(groups[k].mesh); }
const flat={}; if(PREVIEW) for(const k of Object.keys(COL)) flat[k]=doc.createMaterial(k).setBaseColorFactor(COL[k]).setRoughnessFactor(0.6);
const stats={};
for(const node of root.listNodes()){ const mesh=node.getMesh(); if(!mesh||Object.values(groups).some(g=>g.mesh===mesh)) continue; const M=node.getWorldMatrix();
 for(const prim of mesh.listPrimitives()){ const pos=prim.getAttribute("POSITION"); const n=pos.getCount(); const idx=prim.getIndices(); const I=idx?idx.getArray():Uint32Array.from({length:n},(_,i)=>i); const tc=I.length/3;
  const P=new Float32Array(n*3); const v=[0,0,0];
  for(let i=0;i<n;i++){pos.getElement(i,v); const [a,b,c]=v; P[i*3]=M[0]*a+M[4]*b+M[8]*c+M[12]; P[i*3+1]=M[1]*a+M[5]*b+M[9]*c+M[13]; P[i*3+2]=M[2]*a+M[6]*b+M[10]*c+M[14];}
  const par=new Int32Array(n); for(let i=0;i<n;i++) par[i]=i; const f=(a)=>{while(par[a]!==a){par[a]=par[par[a]];a=par[a];}return a;}; const u=(a,b)=>{a=f(a);b=f(b); if(a!==b) par[a]=b;};
  const key=new Map(); for(let i=0;i<n;i++){const k=Math.round(P[i*3]*2000)+","+Math.round(P[i*3+1]*2000)+","+Math.round(P[i*3+2]*2000); const j=key.get(k); if(j===undefined) key.set(k,i); else u(i,j);}
  for(let t=0;t<tc;t++){u(I[t*3],I[t*3+1]); u(I[t*3+1],I[t*3+2]);}
  const box=new Map(); for(let t=0;t<tc;t++){const r=f(I[t*3]); let b=box.get(r); if(!b){b={min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]}; box.set(r,b);} for(let q=0;q<3;q++){const vi=I[t*3+q]; for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],P[vi*3+k]); b.max[k]=Math.max(b.max[k],P[vi*3+k]);}}}
  const mat=prim.getMaterial()?.getName()||"?";
  const cls=new Map(); for(const [r,b] of box){ cls.set(r, classify(mat, b.min.map((m,k)=>(m+b.max[k])/2), b.min.map((m,k)=>b.max[k]-m))); }
  const per={}; for(let t=0;t<tc;t++){const c=cls.get(f(I[t*3])); if(!c) continue; (per[c]??=[]).push(I[t*3],I[t*3+1],I[t*3+2]);}
  for(const [c,list] of Object.entries(per)){
    // Bake the node transform into a fresh position accessor so every part lives in one space
    const C=new Float32Array(n*3); for(let i=0;i<n;i++){const q=toCar(P[i*3],P[i*3+1],P[i*3+2]); C[i*3]=q[0];C[i*3+1]=q[1];C[i*3+2]=q[2];}
    const wp=doc.createAccessor().setType("VEC3").setArray(C);
    const np=doc.createPrimitive().setAttribute("POSITION",wp).setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(list)));
    for(const sem of prim.listSemantics()) if(sem!=="POSITION"&&sem!=="NORMAL"&&sem!=="TANGENT") np.setAttribute(sem,prim.getAttribute(sem));
    if(prim.getAttribute("NORMAL")){ const nor=prim.getAttribute("NORMAL"); const N=new Float32Array(n*3); for(let i=0;i<n;i++){nor.getElement(i,v); const [a,b,c2]=v; let X=M[0]*a+M[4]*b+M[8]*c2, Y=M[1]*a+M[5]*b+M[9]*c2, Z=M[2]*a+M[6]*b+M[10]*c2; const L=Math.hypot(X,Y,Z)||1; N[i*3]=Z/L;N[i*3+1]=Y/L;N[i*3+2]=-X/L;} np.setAttribute("NORMAL",doc.createAccessor().setType("VEC3").setArray(N)); }
    np.setMaterial(PREVIEW?flat[c]:prim.getMaterial());
    groups[c].mesh.addPrimitive(np); stats[c]=(stats[c]||0)+list.length/3;
  }
 }
}
// Keep only our part nodes
for(const n of scene.listChildren()) scene.removeChild(n);
for(const g of Object.values(groups)) scene.addChild(g.node);
for(const n of root.listNodes()) if(!Object.values(groups).some(g=>g.node===n)) n.dispose();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const {prune}=require("@gltf-transform/functions"); await doc.transform(prune());
await io.write(dst,doc); console.log(stats);
})();
