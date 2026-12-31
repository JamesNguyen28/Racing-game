import*as THREE from'three';
import{GU}from'./shared.js';import{clamp}from'./util.js';
// A top-down height field of the whole circuit. It drives two things: light baked on the GPU, and occlusion culling on the CPU.
export class Field{
 constructor(world,max){const[x0,z0,x1,z1]=world.box,s=Math.max(x1-x0,z1-z0)/max;this.s=s;this.x=x0;this.z=z0;const w=this.w=Math.ceil((x1-x0)/s),h=this.h=Math.ceil((z1-z0)/s);this.sol=new Float32Array(w*h);this.d=new Float32Array(w*h*4);const{T}=world;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const g=world.ground(x0+(i+.5)*s,z0+(j+.5)*s),k=j*w+i;this.sol[k]=this.d[k*4]=Math.max(0,g)}
  for(let i=0;i<T.n;i++){const r=Math.max(T.wl[i],T.wr[i])+1;this.disc(T.x[i],T.z[i],r,k=>{this.d[k*4]=Math.max(this.d[k*4],T.y[i]-.05)})}
  for(let k=0;k<w*h;k++)this.d[k*4+1]=this.d[k*4]}
 disc(x,z,r,f){const s=this.s,a=Math.max(0,Math.floor((x-r-this.x)/s)),b=Math.min(this.w-1,Math.floor((x+r-this.x)/s)),c=Math.max(0,Math.floor((z-r-this.z)/s)),d=Math.min(this.h-1,Math.floor((z+r-this.z)/s));for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const e=Math.hypot(this.x+(i+.5)*s-x,this.z+(j+.5)*s-z);if(e<=r+s*.35)f(j*this.w+i,e)}}
 poly(P,top){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of P){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}const s=this.s,m=P.length;for(let j=Math.max(0,Math.floor((c-this.z)/s));j<=Math.min(this.h-1,Math.floor((d-this.z)/s));j++)for(let i=Math.max(0,Math.floor((a-this.x)/s));i<=Math.min(this.w-1,Math.floor((b-this.x)/s));i++){const x=this.x+(i+.5)*s,z=this.z+(j+.5)*s;let q=false;for(let u=0,v=m-1;u<m;v=u++)if((P[u][1]>z)!==(P[v][1]>z)&&x<(P[v][0]-P[u][0])*(z-P[u][1])/(P[v][1]-P[u][1])+P[u][0])q=!q;if(q){const k=j*this.w+i;this.sol[k]=Math.max(this.sol[k],top);this.d[k*4+1]=Math.max(this.d[k*4+1],top)}}}
 tree(x,z,r,top){this.disc(x,z,r,k=>{if(this.d[k*4+1]<top)this.d[k*4+1]=top})}
 lamp(x,z){this.disc(x,z,30,(k,e)=>{this.d[k*4+2]+=1.35/(1+e*e/70)*clamp(1-e/30,0,1)})}
 clear(ex,ey,ez,px,py,pz){const s=this.s,dx=px-ex,dy=py-ey,dz=pz-ez,L=Math.hypot(dx,dz),n=Math.floor(L/s)-2,w=this.w,h=this.h,S=this.sol;for(let i=2;i<n;i++){const t=i*s/L,u=(ex+dx*t-this.x)/s|0,v=(ez+dz*t-this.z)/s|0;if(u<0||v<0||u>=w||v>=h)continue;if(S[v*w+u]>ey+dy*t+.3)return false}return true}
}
// ---- light baking: sun visibility and sky openness for every ground texel, re-baked as the sun moves
export class Baker{
 constructor(r,f){this.r=r;this.f=f;this.t=new THREE.DataTexture(f.d,f.w,f.h,THREE.RGBAFormat,THREE.FloatType);this.t.needsUpdate=true;this.rt=new THREE.WebGLRenderTarget(f.w,f.h,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false});
  const u=this.u={t:{value:this.t},uL:{value:new THREE.Vector3(0,1,0)},uS:{value:f.s},uN:{value:new THREE.Vector2(f.w,f.h)}};this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform highp sampler2D t;uniform vec3 uL;uniform float uS;uniform vec2 uN;
   float top(vec2 p){return texelFetch(t,ivec2(clamp(p,vec2(0.),uN-1.)),0).g;}
   void main(){vec2 c=gl_FragCoord.xy;vec4 d=texelFetch(t,ivec2(c),0);float y=d.r+1.4,sun=1.;vec2 l=uL.xz;float hl=max(length(l),1e-3);vec2 dir=l/hl;float sl=uL.y/hl,q=1.3;for(int i=0;i<44;i++){float m=q*uS,o=top(c+dir*q)-(y+sl*m);sun=min(sun,smoothstep(1.2+m*.012,-1.2-m*.012,o));q*=1.085;q+=.35;if(sun<.01||sl*m>260.)break;}
    float sky=0.;for(int a=0;a<12;a++){float an=float(a)*.5236+.2;vec2 e=vec2(cos(an),sin(an));float h=0.,k=1.2;for(int i=0;i<7;i++){h=max(h,(top(c+e*k)-y)/(k*uS));k*=1.65;}sky+=1./(1.+h*h);}
    gl_FragColor=vec4(sun,mix(.3,1.,sky/12.),min(d.b,1.6),d.r);}`}));this.s=new THREE.Scene();this.s.add(this.m);this.c=new THREE.Camera();this.L=new THREE.Vector3();GU.tBk.value=this.rt.texture;GU.uBk.value.set(f.x,f.z,1/(f.w*f.s),1/(f.h*f.s))}
 update(L,force){if(!force&&this.L.dot(L)>.99996)return;this.L.copy(L);this.u.uL.value.copy(L);const r=this.r,o=r.getRenderTarget(),a=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setRenderTarget(this.rt);r.render(this.s,this.c);r.setRenderTarget(o);r.shadowMap.autoUpdate=a}
 dispose(){this.rt.dispose();this.t.dispose();this.m.material.dispose()}
}
// ---- occlusion culling: which chunks can be seen from each 40 m of road. Worked out a little per frame, ahead of the car, then cached.
export class Culler{
 constructor(world,f){this.f=f;this.T=world.T;this.step=10;this.N=Math.ceil(world.T.n/this.step);this.sets=new Array(this.N);this.o=[];const b=new THREE.Box3();world.g.updateMatrixWorld(true);
  for(const m of world.g.children){if(!m.isMesh||!m.frustumCulled||m.userData.keep)continue;const g=m.geometry;if(m.userData.box)b.copy(m.userData.box);else{if(!g.boundingBox)g.computeBoundingBox();b.copy(g.boundingBox).applyMatrix4(m.matrixWorld)}if(b.isEmpty())continue;this.o.push({m,a:b.min.toArray(),b:b.max.toArray(),far:m.userData.far||1e9})}this.job=null;this.cur=-1;this.stats={hidden:0,total:this.o.length}}
 sees(o,E){const{a,b}=o,f=this.f;for(const e of E){const dx=Math.max(a[0]-e[0],0,e[0]-b[0]),dz=Math.max(a[2]-e[2],0,e[2]-b[2]);if(dx*dx+dz*dz<8100)return true;const y=b[1]+.4,cx=(a[0]+b[0])/2,cz=(a[2]+b[2])/2;if(f.clear(e[0],e[1],e[2],cx,y,cz)||f.clear(e[0],e[1],e[2],a[0],y,a[2])||f.clear(e[0],e[1],e[2],b[0],y,a[2])||f.clear(e[0],e[1],e[2],a[0],y,b[2])||f.clear(e[0],e[1],e[2],b[0],y,b[2]))return true}return false}
 work(c,budget){if(this.sets[c])return true;if(!this.job||this.job.c!==c){const T=this.T,E=[0,.5,1].map(t=>{const i=Math.floor((c+t)*this.step)%T.n;return[T.x[i],T.y[i]+2.6,T.z[i]]});this.job={c,E,i:0,s:new Uint8Array(this.o.length)}}const j=this.job,end=performance.now()+budget;while(j.i<this.o.length){j.s[j.i]=this.sees(this.o[j.i],j.E)?1:0;j.i++;if((j.i&7)===0&&performance.now()>end)return false}this.sets[c]=j.s;this.job=null;return true}
 update(s,cam,fog,on){const c=Math.floor(s/this.T.ds/this.step)%this.N,set=on?this.sets[c]:null;if(on)for(let k=0;k<5;k++)if(!this.work((c+k)%this.N,.5))break;
  const D=Math.min(6000,2.35/Math.max(fog,1e-5)),x=cam.position.x,z=cam.position.z;let h=0;for(let i=0;i<this.o.length;i++){const o=this.o[i],dx=Math.max(o.a[0]-x,0,x-o.b[0]),dz=Math.max(o.a[2]-z,0,z-o.b[2]),d=Math.sqrt(dx*dx+dz*dz),v=(!set||set[i]===1)&&d<Math.min(D,o.far);if(!v)h++;o.m.visible=v;const L=o.m.userData.lod;if(v&&L){const k=d<L.d?0:d<L.d*2.6?1:2;if(L.k!==k){L.k=k;o.m.geometry.setIndex(L.i[k])}}}this.stats.hidden=h}
}
