import*as THREE from'three';
import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';import{unzipSync}from'three/addons/libs/fflate.module.js';
import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';
import{VEHICLES}from'./specs.js';
// My cars: models the player loads from their own device. They are kept in this browser's storage, work offline, and are never uploaded or shared.
const DB='wetline-garage',cars={};export const isOwn=id=>/^own/.test(id);
const db=()=>new Promise((ok,no)=>{let r;try{r=indexedDB.open(DB,1)}catch(e){return no(e)}r.onupgradeneeded=()=>r.result.createObjectStore('cars',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('cars',mode),q=f(t.objectStore('cars'));t.oncomplete=()=>{ok(q?.result);d.close()};t.onerror=t.onabort=()=>{no(t.error);d.close()}})};
const BASE={gt:['GT car','Rear-engined GT'],proto:['Prototype','Le Mans prototype'],formula:['Single-seater','Single-seater'],halvard:['Front GT','Front-engined GT'],hyper:['Hybrid supercar','Hybrid supercar']};export const BASES=BASE;
function register(c){const b=VEHICLES[c.base]||VEHICLES.gt,m=c.fit||{};VEHICLES[c.id]={...b,...m,id:c.id,base:b.id,own:1,name:c.name,cls:'My car',blurb:`Your own model. It drives like the ${b.name}.`,colors:b.colors}}
export async function loadGarage(){try{for(const c of await tx('readonly',s=>s.getAll())||[]){cars[c.id]=c;register(c)}}catch{}return Object.keys(cars)}
export async function addCar(file){let buf=await file.arrayBuffer(),name=file.name.replace(/\.[^.]+$/,'');const h=new Uint8Array(buf,0,4);
 if(h[0]===0x50&&h[1]===0x4b){const z=unzipSync(new Uint8Array(buf),{filter:f=>/\.glb$/i.test(f.name)}),k=Object.keys(z).sort((a,b)=>z[b].length-z[a].length)[0];if(!k)throw new Error('There is no .glb file in that zip');buf=z[k].slice().buffer}
 else if(!(h[0]===0x67&&h[1]===0x6c&&h[2]===0x54&&h[3]===0x46))throw new Error('Choose a .glb file, or a .zip with a .glb in it');
 name=name.replace(/^[0-9a-f]{8}-/,'').replace(/[_-]+/g,' ').trim().slice(0,28)||'My car';const c={id:'own'+Date.now().toString(36),name:name[0].toUpperCase()+name.slice(1),base:'gt',flip:0,blob:new Blob([buf])};cars[c.id]=c;
 try{await prepare(c.id,true)}catch(e){delete cars[c.id];throw e}register(c);let saved=true;try{await put(c)}catch{saved=false}return{id:c.id,saved}}
const put=c=>tx('readwrite',s=>s.put({id:c.id,name:c.name,base:c.base,flip:c.flip,fit:c.fit,blob:c.blob}));
export async function editCar(id,d){const c=cars[id];if(!c)return;Object.assign(c,d);if('flip'in d){c.model=null;await prepare(id)}register(c);try{await put(c)}catch{}}
export async function removeCar(id){delete cars[id];delete VEHICLES[id];try{await tx('readwrite',s=>s.delete(id))}catch{}}
export const carOf=id=>cars[id];
const chain=o=>{let s='';for(let i=0;o&&i<3;i++,o=o.parent)s+=' '+(o.name||'');return s};
// read the file, find the wheels, face it forward, scale it to metres and merge it into few draw calls
export async function prepare(id,guess){const c=cars[id];if(!c)throw new Error('That car is no longer here');if(c.model)return c.model;
 const l=new GLTFLoader();l.register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'plain-textures'}});let sc,want;try{const f=await l.parseAsync(await c.blob.arrayBuffer(),'');sc=f.scene;want=f.asset?.extras?.wetline?.base}catch(e){throw new Error('This model could not be read'+(/DRACO|meshopt|KTX/i.test(e.message)?' because it is compressed':''))}
 sc.updateMatrixWorld(true);const P=[],v=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3();let tris=0;
 sc.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;const g=o.geometry,a=g.attributes,N=a.position.count,ix=g.index,pos=new Float32Array(N*3),nor=new Float32Array(N*3),uv=new Float32Array(N*2);if(!a.normal)g.computeVertexNormals();nm.getNormalMatrix(o.matrixWorld);for(let i=0;i<N;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld).toArray(pos,i*3);n.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nm).normalize().toArray(nor,i*3);if(a.uv){uv[i*2]=a.uv.getX(i);uv[i*2+1]=a.uv.getY(i)}}
  const I=ix?Uint32Array.from(ix.array):Uint32Array.from({length:N},(_,i)=>i);if(o.matrixWorld.determinant()<0)for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}tris+=I.length/3;const m=[].concat(o.material)[0],k=(chain(o)+' '+(m.name||'')).toLowerCase(),own=((o.name||'')+' '+(m.name||'')).toLowerCase().replace(/detail/g,'');P.push({pos,nor,uv,I,m,k,own})});
 if(!P.length||tris<200)throw new Error('There is no car in that model');if(tris>1.6e6)throw new Error('That model is too detailed for a browser (over 1.6 million triangles)');
 const steer=p=>/steer/.test(p.k),wheel=p=>!steer(p)&&/wheel|tyre|tire|sidewall|\brim|rim_|caliper|rotor|disc(?!r)|brake_?d/.test(p.k)&&!/light|mirror|arch|fender/.test(p.own),tyre=p=>wheel(p)&&/tyre|tire|sidewall|rubber/.test(p.k);
 const box=(L,f)=>{const b=new THREE.Box3();for(const p of L)for(let i=0;i<p.pos.length;i+=3){v.set(p.pos[i],p.pos[i+1],p.pos[i+2]);if(!f||f(v))b.expandByPoint(v)}return b},mid=(L)=>{const s=new THREE.Vector3();let k=0;for(const p of L)for(let i=0;i<p.pos.length;i+=3){s.x+=p.pos[i];s.y+=p.pos[i+1];s.z+=p.pos[i+2];k++}return s.multiplyScalar(1/Math.max(1,k))};
 const turn=a=>{const s=Math.sin(a),k=Math.cos(a);for(const p of P)for(const A of[p.pos,p.nor])for(let i=0;i<A.length;i+=3){const x=A[i],z=A[i+2];A[i]=x*k+z*s;A[i+2]=-x*s+z*k}};
 let b=box(P),sz=b.getSize(new THREE.Vector3());if(sz.x>sz.z){turn(Math.PI/2);b=box(P);sz=b.getSize(new THREE.Vector3())}
 const tails=P.filter(p=>/tail|rear_?light|brake_?light|exhaust/.test(p.own)),heads=P.filter(p=>/head_?light|front_?light/.test(p.own)),cz=(b.min.z+b.max.z)/2;let back=tails.length?mid(tails).z>cz:heads.length?mid(heads).z<cz:false;if(!!c.flip!==back)turn(Math.PI);
 // size: trust sensible metres, otherwise scale to a normal car
 const open=tails.concat(P).some(p=>/f1|formula|halo|rb\d\d/.test(p.k))||/f1|formula|rb\d\d/i.test(c.name);b=box(P);sz=b.getSize(new THREE.Vector3());const S=sz.z>3.4&&sz.z<6.4?1:(open?5.4:4.6)/sz.z;if(S!==1)for(const p of P)for(let i=0;i<p.pos.length;i++)p.pos[i]*=S;b=box(P);const cx=(b.min.x+b.max.x)/2;let ctr=(b.min.z+b.max.z)/2;
 const W=P.filter(wheel),T=P.filter(tyre),Q=[[],[],[],[]],WB=[];let R=.35,ground=b.min.y;const src=T.length?T:W;
 if(src.length){const wb=box(src);ctr=(wb.min.z+wb.max.z)/2;ground=wb.min.y;for(let i=0;i<4;i++){const s=i%2?-1:1,f=i<2;WB[i]=box(src,v=>(v.x-cx)*s>.25&&(f?v.z>ctr:v.z<ctr))}}
 const ok=WB.length===4&&WB.every(q=>!q.isEmpty()&&q.max.y-q.min.y>.35&&q.max.y-q.min.y<1.1);
 // split wheel triangles into the four corners
 const geo=(p,sel)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(p.nor,3));g.setAttribute('uv',new THREE.BufferAttribute(p.uv,2));g.setIndex(new THREE.BufferAttribute(sel||p.I,1));return g.toNonIndexed()},by=()=>new Map(),push=(M,m,g)=>{(M.get(m)||M.set(m,[]).get(m)).push(g)};
 const B=by(),WM=[by(),by(),by(),by()],C=ok?WB.map(q=>q.getCenter(new THREE.Vector3())):[];
 for(const p of P){if(!ok||!wheel(p)){if(!steer(p))push(B,p.m,geo(p));continue}const L=[[],[],[],[],[]];for(let i=0;i<p.I.length;i+=3){const a=p.I[i]*3,d=p.I[i+1]*3,e=p.I[i+2]*3,x=(p.pos[a]+p.pos[d]+p.pos[e])/3-cx,y=(p.pos[a+1]+p.pos[d+1]+p.pos[e+1])/3,z=(p.pos[a+2]+p.pos[d+2]+p.pos[e+2])/3,j=(z>ctr?0:2)+(x>0?0:1),q=WB[j],r=(q.max.y-q.min.y)/2;const inn=Math.hypot(y-C[j].y,z-C[j].z)<r*1.03&&x+cx>q.min.x-.10&&x+cx<q.max.x+.06;L[inn?j:4].push(p.I[i],p.I[i+1],p.I[i+2])}for(let j=0;j<5;j++)if(L[j].length)push(j<4?WM[j]:B,p.m,geo(p,Uint32Array.from(L[j])))}
 const st=P.filter(steer),sb=st.length?box(st.filter(p=>!/holder|column/.test(p.k)).length?st.filter(p=>!/holder|column/.test(p.k)):st):null,ST=by();for(const p of st)push(ST,p.m,geo(p));
 const ex=P.filter(p=>/exhaust/.test(p.own)),eb=ex.length?box(ex):null;const mats=new Set(P.map(p=>p.m));for(const m of mats){if(m.aoMap?.channel)m.aoMap=null;for(const k of['normalMap','metalnessMap','roughnessMap','emissiveMap','map'])if(m[k]?.channel)m[k]=null;if(m.transmission)m.transmission=0,m.transparent=true,m.opacity=Math.min(m.opacity,.35);m.envMapIntensity=1.05;shrink(m)}
 const lamp=re=>{const L=P.filter(p=>re.test(p.own)&&!/glass/.test((p.m.name||'').toLowerCase()));return L.length?box(L):null},tb=lamp(/tail_?light|tail_?lamp|rear_?light|brake_?light/),hb=lamp(/head_?light|head_?lamp|daylight/);
 const fuse=M=>[...M].map(([m,l])=>({m,g:l.length>1?mergeGeometries(l):l[0]}));const fr=ok?(C[0].z+C[1].z)/2:ctr+1.35,rr=ok?(C[2].z+C[3].z)/2:ctr-1.35;if(ok)R=(WB[0].max.y-WB[0].min.y+WB[2].max.y-WB[2].min.y)/4;
 if(guess)c.base=BASE[want]?want:open?'formula':'gt';c.fit={wb:+(fr-rr).toFixed(3),R:+R.toFixed(3),len:+(b.max.z-b.min.z).toFixed(2),wid:+Math.min(2.04,b.max.x-b.min.x).toFixed(2)};
 // a wheel pivots about its own centre
 const model=c.model={body:fuse(B),wheels:ok?WM.map(fuse):null,c:C.map(q=>[q.x-cx,q.y-ground,q.z]),steer:fuse(ST),cx,ground,fr,rr,sb,exh:eb?[[(eb.max.x-cx)*.72,(eb.min.y+eb.max.y)/2-ground,eb.min.z],[(eb.min.x-cx)*.72,(eb.min.y+eb.max.y)/2-ground,eb.min.z]]:[[0,.42,b.min.z+.06]],top:b.max.y-ground,tris,tail:tb&&[(tb.max.x-cx)*.72,(tb.min.y+tb.max.y)/2-ground,tb.min.z-.04],head:hb&&[(hb.max.x-cx)*.84,(hb.min.y+hb.max.y)/2-ground,hb.max.z-.12]};
 if(eb&&eb.max.x-eb.min.x<.2)model.exh.length=1;return model}
let cap=2048;export const textureCap=n=>{cap=n};
function shrink(m){for(const k in m){const t=m[k];if(!t?.isTexture||!t.image)continue;const w=t.image.width,h=t.image.height,f=cap/Math.max(w,h);t.anisotropy=4;if(f<1){const x=document.createElement('canvas');x.width=Math.max(1,w*f|0);x.height=Math.max(1,h*f|0);x.getContext('2d').drawImage(t.image,0,0,x.width,x.height);t.image=x;t.source=new THREE.Source(x);t.needsUpdate=true}}}
const fac=new THREE.Color();
export function buildOwn(spec,color){const c=cars[spec.id],M=c.model,root=new THREE.Group(),body=new THREE.Group(),F=spec.cgf*spec.wb,dz=F-M.fr;root.add(body);const dup=new Map(),glow=(n,col,i)=>{const t=new THREE.MeshStandardMaterial({color:0x222222,emissive:col,emissiveIntensity:i});t.name=n;return t};
 const o={root,body,wheels:[],head:glow('head',0xf2f6ff,0),tail:glow('tail',0xff1206,0),rainL:glow('rain',0xff0a0a,0),spec,color,live:[],own:true,glass:[],mirrors:[],lit:[]};
 const tails=[],mat=m=>{let r=dup.get(m);if(r)return r;const nm=(m.name||'').toLowerCase().replace(/detail/g,''),glass=/glass|window|windscreen|windshield/.test(nm),body=/paint|^body|car_?paint|carroceria/.test(nm)&&!m.transparent;
  if(body&&!m.isMeshPhysicalMaterial){r=new THREE.MeshPhysicalMaterial();THREE.MeshStandardMaterial.prototype.copy.call(r,m);r.defines={STANDARD:'',PHYSICAL:''}}else r=m.clone();dup.set(m,r);
  if(body){if(!r.clearcoat){r.clearcoat=1;r.clearcoatRoughness=.02;r.roughness=Math.max(.24,r.roughness)}r.envMapIntensity=1.15;if(!o.paint)o.paint=r;o.live.push(r);if(color&&color!=='own'){r.map=null;r.color.set(color)}}
  else if(r.transparent){if(r.metalness>.5)r.metalness=0;r.roughness=Math.max(.02,r.roughness);r.depthWrite=false;r.envMapIntensity=1.5;if(glass)o.live.push(r)}
  else if(r.clearcoat||r.metalness>.5&&r.roughness<.35)o.live.push(r);
  if(/tail|rear_?light|brake_?light|stop/.test(nm)&&!/glass/.test(nm)){if(r.emissive.getHex()===0)r.emissive.set(0xff1206);tails.push([r,Math.max(.35,Math.min(1.6,r.emissiveIntensity||1))])}
  else if(/head_?light_?l|light_head|^light$|drl|daylight/.test(nm)){if(r.emissive.getHex()===0)r.emissive.set(0xf2f6ff);r.userData.e0=Math.min(2.2,r.emissiveIntensity||1);o.lit.push(r);if(!o.hd)o.hd=r}return r};
 const put=(L,g,x,y,z)=>{for(const{m,g:q}of L){const e=new THREE.Mesh(q,mat(m));e.position.set(x,y,z);e.castShadow=!e.material.transparent;e.receiveShadow=true;if(e.material.transparent){e.renderOrder=6;if(/glass|window|wind/.test((m.name||'').toLowerCase()))o.glass.push(e)}g.add(e)}};
 put(M.body,body,-M.cx,-M.ground,dz);if(M.steer.length){const s=new THREE.Group();put(M.steer,s,-M.cx,-M.ground,dz);body.add(s)}
 for(let i=0;i<4;i++){const g=new THREE.Group(),sp=new THREE.Group(),f=i<2,disc={emissiveIntensity:0};if(M.wheels){const[x,y,z]=M.c[i];put(M.wheels[i],sp,-x-M.cx,-y-M.ground,-z);g.position.set(x,y,z+dz)}g.add(sp);root.add(g);o.wheels.push({g,spin:sp,disc,f})}
 if(!o.paint)o.paint=new THREE.MeshStandardMaterial();const sb=M.sb,ce=sb?[(sb.min.x+sb.max.x)/2-M.cx,sb.max.y-M.ground,(sb.min.z+sb.max.z)/2+dz]:[0,M.top*.72,dz+(M.fr+M.rr)/2+.1];const fo=spec.base==='formula';
 if(tails.length)o.tail=Object.defineProperty({},'emissiveIntensity',{get:()=>tails[0][0].emissiveIntensity,set:v=>{for(const[m,k]of tails)m.emissiveIntensity=v*k}});if(o.lit.length)o.head=Object.defineProperty({},'emissiveIntensity',{get:()=>o.lit[0].emissiveIntensity,set:v=>{for(const m of o.lit)m.emissiveIntensity=m.userData.e0*(.55+v*.3)}});
 o.lampT=M.tail&&[M.tail[0],M.tail[1],M.tail[2]+dz];o.lampH=M.head&&[M.head[0],M.head[1],M.head[2]+dz];
 Object.assign(o,{eye:sb?[ce[0],ce[1]+(fo?.17:.14),ce[2]-(fo?.50:.46)]:ce,hood:[0,Math.min(1.35,M.top+.06),ce[2]-.1],wing:M.top,exh:M.exh.map(e=>[e[0],e[1],e[2]+dz])});return o}
