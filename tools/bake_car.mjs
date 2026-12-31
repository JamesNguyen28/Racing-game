// Turns the Khronos "Car Concept" sample (CC BY 4.0) into game assets: body + wheel, each in a detailed and a light version.
// usage: node tools/bake_car.mjs <path to CarConcept/glTF-JPG/CarConcept.gltf>
import{NodeIO}from'@gltf-transform/core';import{KHRMaterialsClearcoat,KHRMaterialsEmissiveStrength,KHRTextureTransform,KHRMeshQuantization}from'@gltf-transform/extensions';
import{flatten,join,weld,simplify,prune,dedup,quantize,textureCompress,normals}from'@gltf-transform/functions';import{MeshoptSimplifier}from'meshoptimizer';import sharp from'sharp';import fs from'fs';
const io=new NodeIO().registerExtensions([KHRMaterialsClearcoat,KHRMaterialsEmissiveStrength,KHRTextureTransform,KHRMeshQuantization]);await MeshoptSimplifier.ready;
const drop=/License|Emblem|TurnsignalsRear$|InteriorSteering|DoorR0[3-5]|DoorL0[3-5]/;
async function make(out,{wheel,lod,far}){
 const d=await io.read(process.argv[2]),R=d.getRoot();const wheels=R.listNodes().filter(n=>/^Wheel(Front|Rear)[LR]$/.test(n.getName()));const isW=n=>{for(let p=n;p;p=p.getParentNode?.())if(wheels.includes(p))return true;return false};
 for(const m of R.listMaterials())if(!m.getName())m.setName('Trim');
 if(wheel){const w=wheels.find(n=>n.getName()==='WheelFrontL'),sc=R.listScenes()[0];sc.listChildren().forEach(c=>sc.removeChild(c));w.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);sc.addChild(w)}
 else for(const n of R.listNodes())if(n.getMesh()&&(isW(n)||drop.test(n.getName())))n.setMesh(null);
 // thin parts carry far more triangles than they need
 if(!lod)for(const n of R.listNodes())if(/Wipers$/.test(n.getName())&&n.getMesh())n.getMesh().setName('thin');
 await d.transform(prune(),flatten(),dedup());
 if(lod){for(const n of R.listNodes())if(n.getMesh()&&/^Interior(?!Seats|Dash|Cage|Mid|Floor$)|Wipers|Mirror$|Handle|HoodInt|HoodUnder|BrakePad/.test(n.getName()))n.setMesh(null);
  for(const m of R.listMaterials()){m.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setBaseColorTexture(null).setEmissiveTexture(null)}}
 await d.transform(prune(),join({keepNamed:false}),weld());
 const tris=()=>R.listMeshes().flatMap(m=>m.listPrimitives()).reduce((a,p)=>a+(p.getIndices()?.getCount()||0)/3,0);const t0=tris();
 await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:far?.012:lod?(wheel?.05:.1):(wheel?.62:.62),error:far?.05:lod?(wheel?.02:.006):.0009,lockBorder:false}));
 if(lod)for(const m of R.listMeshes())for(const p of m.listPrimitives()){p.setAttribute('TEXCOORD_0',null);p.setAttribute('TEXCOORD_1',null)}
 else await d.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:82}));
 for(const m of R.listMeshes())for(const p of m.listPrimitives())p.setAttribute('TANGENT',null);
 await d.transform(prune(),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}));
 await io.write(out,d);console.log(out,Math.round(t0),'->',Math.round(tris()),(fs.statSync(out).size/1024|0)+'KB',R.listMaterials().map(m=>m.getName()).join())}
await make('src/assets/car.glb',{});await make('src/assets/wheel.glb',{wheel:1});await make('src/assets/car-lod.glb',{lod:1});await make('src/assets/wheel-lod.glb',{wheel:1,lod:1});
await make('src/assets/car-far.glb',{lod:1,far:1});
