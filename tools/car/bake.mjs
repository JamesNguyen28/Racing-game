// Packs the raw GLBs from build.py into game assets: detailed car, rival car, far car, wheel (two levels), steering wheel with hands.
// usage: node tools/car/bake.mjs <raw dir>
import{NodeIO}from'@gltf-transform/core';import{KHRMeshQuantization}from'@gltf-transform/extensions';import{weld,simplify,prune,dedup,quantize,join,flatten}from'@gltf-transform/functions';import{MeshoptSimplifier}from'meshoptimizer';import fs from'fs';import{gzipSync}from'zlib';
await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions([KHRMeshQuantization]),dir=process.argv[2];
async function make(src,out,{ratio=1,error=.0005,drop=/^$/,nodes,plain,merge}){const d=await io.read(`${dir}/${src}.glb`),R=d.getRoot();/* keep materials distinct: dedup would merge look-alikes */R.listMaterials().forEach((m,i)=>m.setRoughnessFactor((i+1)/64));
 for(const n of R.listNodes())if(nodes&&!nodes.test(n.getName()))n.setMesh(null);
 for(const m of R.listMeshes())for(const p of m.listPrimitives()){const n=p.getMaterial().getName();if(drop.test(n)){m.removePrimitive(p);continue}if(merge&&merge[n]){if(n==='Carbon'){const c=p.getAttribute('COLOR_0'),e=[];for(let i=0;i<c.getCount();i++){c.getElement(i,e);e[0]*=.035;e[1]*=.036;e[2]*=.039;c.setElement(i,e)}}const t=R.listMaterials().find(x=>x.getName()===merge[n]);p.setMaterial(t)}if(plain&&n!=='Paint')p.setAttribute('TEXCOORD_0',null)}
 await d.transform(prune({keepAttributes:true}));if(merge)await d.transform(flatten(),join({keepNamed:false}));
 const tris=()=>R.listMeshes().flatMap(m=>m.listPrimitives()).reduce((a,p)=>a+p.getIndices().getCount()/3,0),t0=tris();await d.transform(weld(),...(ratio<1?[simplify({simplifier:MeshoptSimplifier,ratio,error,lockBorder:false})]:[]));
 for(const a of R.listAccessors());for(const m of R.listMeshes())for(const p of m.listPrimitives()){const c=p.getAttribute('COLOR_0');if(c){const s=c.getArray(),k=s instanceof Uint16Array?1/65535:1,o=new Uint8Array(s.length);/* square-root encoded, the shader squares it back */for(let i=0;i<s.length;i++)o[i]=Math.round(Math.sqrt(s[i]*k)*255);c.setArray(o).setNormalized(true)}}
 await d.transform(prune({keepAttributes:true}),dedup(),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12,quantizeColor:8}));await io.write(out,d);console.log(out,Math.round(t0),'->',Math.round(tris()),(fs.statSync(out).size/1024|0)+' KB, '+(gzipSync(fs.readFileSync(out)).length/1024|0)+' gz',R.listMeshes().flatMap(m=>m.listPrimitives()).length+' parts')}
const A='src/assets/',LOD={Gloss:'Glass',Lens:'Glass',Metal:'Trim',Carbon:'Trim',MirrorL:'Glass',MirrorR:'Glass',Rain:'Tail'};
for(const k of['gt','proto']){await make(k+'-body',A+k+'.glb',{ratio:.24,error:.0008});await make(k+'-body-lod',A+k+'-lod.glb',{ratio:.42,error:.004,plain:true,merge:LOD});await make(k+'-body-far',A+k+'-far.glb',{ratio:.35,error:.03,plain:true,merge:LOD})}
await make('wheel',A+'wheel.glb',{ratio:.85,error:.0008});await make('wheel-lod',A+'wheel-lod.glb',{plain:true,merge:{Nut:'Rim',Metal:'Rim'}});
await make('steer',A+'steer.glb',{ratio:.8,error:.0006});
// gzip: the game unpacks these itself, so any static host serves them small
for(const f of['gt','gt-lod','gt-far','proto','proto-lod','proto-far','wheel','wheel-lod','steer']){fs.writeFileSync(A+f+'.pack',gzipSync(fs.readFileSync(A+f+'.glb'),{level:9}));fs.unlinkSync(A+f+'.glb')}
