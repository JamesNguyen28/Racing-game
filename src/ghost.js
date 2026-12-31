import*as THREE from'three';import{store,lerp,clamp}from'./util.js';import{buildVehicle}from'./vehicles.js';
// Your best lap, replayed as a see-through car. Ten samples a second: distance along the lap, offset from the centreline, heading and lean, packed into 16-bit integers.
const HZ=10,key=(t,v)=>'ghost.'+t+'.'+v;
const pack=a=>{const u=new Uint8Array(Int16Array.from(a).buffer);let s='';for(let i=0;i<u.length;i+=4096)s+=String.fromCharCode(...u.subarray(i,i+4096));return btoa(s)},unpack=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Int16Array(u.buffer)};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export class Ghost{
 constructor(scene,T){this.scene=scene;this.T=T;this.rec=[];this.lap=null;this.x=this.z=0;this.on=false}
 load(track,veh){this.k=key(track,veh);const r=store.get(this.k,null);this.lap=null;try{if(r?.d)this.use(unpack(r.d),r.t)}catch{}}
 use(a,t){const n=a.length>>2,s=new Float64Array(n);let c=0;for(let i=0;i<n;i++)s[i]=(c+=a[i*4]);this.lap={a,s,n,t}}
 // called every frame of a flying lap; samples land on exact tenths whatever the frame rate
 start(){this.rec.length=0;this.cm=0;this.p=null}
 record(t,s,car){const q=car.q,c=[t,s,q.d,wrap(car.yaw-Math.atan2(q.tx,q.tz)),car.lean||0],p=this.p;if(p)for(let k=this.rec.length/4;k/HZ<=t&&k<5000;k++){const u=clamp((k/HZ-p[0])/Math.max(1e-6,t-p[0]),0,1),S=Math.round(lerp(p[1],c[1],u)*100);this.rec.push(clamp(S-this.cm,-32000,32000),Math.round(lerp(p[2],c[2],u)*100),Math.round((p[3]+wrap(c[3]-p[3])*u)*1000),Math.round(lerp(p[4],c[4],u)*1000));this.cm=S}this.p=c}
 save(t){if(this.rec.length<80)return;const a=Int16Array.from(this.rec);this.use(a,t);store.set(this.k,{t,d:pack(a)})}
 build(spec,q){this.drop();const v=buildVehicle(spec,'#ffffff','',{...q,tier:0},true,true);v.root.updateMatrixWorld(true);const P=[],N=[],I=[],a=new THREE.Vector3(),nm=new THREE.Matrix3();v.root.traverse(o=>{if(!o.isMesh||o===v.shadow||o===v.pool||o.material.isMeshBasicMaterial||o.isInstancedMesh)return;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,b=P.length/3;if(!n)return;nm.getNormalMatrix(o.matrixWorld);for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);P.push(a.x,a.y,a.z);a.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(a.x,a.y,a.z)}const fl=o.matrixWorld.determinant()<0,c=g.index?g.index.count:p.count;for(let i=0;i<c;i+=3){const e=j=>b+(g.index?g.index.getX(i+j):i+j);I.push(e(0),e(fl?2:1),e(fl?1:2))}});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setIndex(I);
  // first pass fills depth only, so you see one clean shell instead of every part behind it
  const u=this.u={uA:{value:1},uL:{value:1}},vs='varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}';const d=new THREE.Mesh(G,new THREE.MeshBasicMaterial({colorWrite:false,transparent:true})),s=new THREE.Mesh(G,new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,transparent:true,depthWrite:false,depthFunc:THREE.LessEqualDepth,fragmentShader:`uniform float uA,uL;varying vec3 vN,vV;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(mix(vec3(.25,.62,.95),vec3(.85,.96,1.),f)*uL,(.24+.7*f*f)*uA);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));d.renderOrder=20;s.renderOrder=21;this.d=d;const o=this.o=new THREE.Group();o.add(d,s);o.traverse(m=>{m.frustumCulled=false;m.castShadow=m.receiveShadow=false});o.rotation.order='YXZ';o.visible=false;this.scene.add(o);const ms=new Set();v.root.traverse(m=>{if(m.isMesh)ms.add(m.material)});ms.forEach(m=>m.dispose())}
 drop(){if(!this.o)return;this.o.removeFromParent();this.o.children[0].geometry.dispose();for(const c of this.o.children)c.material.dispose();this.o=null}
 // t: seconds since the player crossed the line
 update(t,show,cam,night){const l=this.lap,f=t*HZ,i=Math.floor(f);this.on=!!(this.o&&l&&show&&i<l.n-1);if(!this.o)return;if(!this.on){this.o.visible=false;return}const a=l.a,u=f-i,k=i*4,s=lerp(l.s[i],l.s[i+1],u)/100,d=lerp(a[k+1],a[k+5],u)/100,p=this.T.pos(((s%this.T.len)+this.T.len)%this.T.len,d),y=a[k+2]/1000+wrap((a[k+6]-a[k+2])/1000)*u;this.s=s;this.x=p.x;this.z=p.z;const o=this.o;o.position.set(p.x,p.y+.02,p.z);const h=p.yaw+y,c=Math.cos(y),b=Math.sin(y);o.rotation.set(-Math.atan(p.o.slope*c-p.o.bank*b),h,-Math.atan(p.o.bank*c+p.o.slope*b)-lerp(a[k+3],a[k+7],u)/1000);const e=cam.position.distanceTo(o.position);const al=clamp((e-3.5)/5,0,1);this.u.uA.value=al;this.u.uL.value=lerp(1.25,.8,night);o.visible=al>.02}
}
