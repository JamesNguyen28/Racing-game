// Knockdowns. A wrecked car leaves its rails and becomes a free rigid body that flips, slides, hits the barriers and comes to rest. Five seconds later it is back on the road.
import*as THREE from'three';import{clamp}from'./util.js';
export const OUT=5,SAFE=2.4;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),c=V(),r=V(),n=V(),vp=V(),t=V(),j=V(),a=V(),iq=new THREE.Quaternion(),dq=new THREE.Quaternion(),E=new THREE.Euler(),H=1/120;
export class Wreck{
 // s: anything with x y z yaw, speed u along the nose; push: world direction of the blow; hard: 0..1
 constructor(T,s,spec,vel,push,hard,hit){this.T=T;this.hint=s.hint??(Math.floor(s.s/T.ds)%T.n);this.R=V(spec.wid/2,spec.kind==='bike'?.52:.5,spec.len/2*.94);this.cy=this.R.y;this.p=V(s.x,s.y+this.cy+.05,s.z);this.q=new THREE.Quaternion().setFromEuler(E.set(-(s.slopeP||0),s.yaw,-(s.bankR||0),'YXZ'));
  const k=.7+.6*hard,f=V(Math.sin(s.yaw),0,Math.cos(s.yaw)),l=V(f.z,0,-f.x),side=push.dot(l),sg=Math.sign(side)||(Math.random()<.5?1:-1);this.v=vel.clone().addScaledVector(push,(2.5+4*hard));this.v.y=(5.2+2.8*hard)*(.9+Math.random()*.25);this.v.addScaledVector(l,sg*(1-Math.min(1,Math.abs(side)*1.5))*3.6);this.p.y+=.12;
  // a blow from the side rolls the car over, one from behind pitches it up and spins it
  const S=Math.min(1,Math.abs(side)*1.5),roll=-sg*(5.2+2.6*S)*k,pitch=(1-S)*2.4*k,yaw=sg*(1+1.6*(1-S))*k;this.w=V().addScaledVector(f,roll).addScaledVector(l,pitch);this.w.y+=yaw;
  const R=this.R;this.I=V((R.y*R.y+R.z*R.z)/3,(R.x*R.x+R.z*R.z)/3,(R.x*R.x+R.y*R.y)/3);this.t=0;this.acc=0;this.rest=0;this.hit=hit;this.loc()}
 loc(){const T=this.T,k=T._q;T._q=this.b||(this.b={});const q=T.locate(this.p.x,this.p.z,this.hint);T._q=k;this.hint=q.i;this.g=q.y;this.s=q.s;this.d=q.d;return q}
 step(dt){this.t+=dt;if(this.rest>.5)return;this.acc+=Math.min(dt,.1);while(this.acc>=H){this.acc-=H;this.sub()}}
 sub(){const{p,v,w,R,I}=this,q=this.loc();v.y-=9.81*H;v.multiplyScalar(1-.05*H);w.multiplyScalar(1-.35*H);
  // barriers on both sides throw it back
  const m=Math.min(R.z,1.5),o=q.d>q.wl-m?q.d-q.wl+m:q.d<-q.wr+m?q.d+q.wr-m:0;if(o&&p.y<this.g+3.2){const s=Math.sign(o),nx=q.tz*s,nz=-q.tx*s;p.x-=q.tz*o;p.z+=q.tx*o;const vn=v.x*nx+v.z*nz;if(vn>0){v.x-=nx*vn*1.35;v.z-=nz*vn*1.35;v.multiplyScalar(.9);w.y+=s*vn*.10;if(vn>1.5)this.hit?.(vn,p.x+nx*m,p.y,p.z+nz*m)}}
  let deep=0,cnt=0,big=0;n.set(-q.slope*q.tx+q.bank*q.tz,1,-q.slope*q.tz-q.bank*q.tx).normalize();
  for(let i=0;i<8;i++){r.set(i&1?R.x:-R.x,i&2?R.y:-R.y,i&4?R.z:-R.z).applyQuaternion(this.q);c.copy(p).add(r);const gy=this.g-(r.x*n.x+r.z*n.z)/n.y,pen=gy-c.y;if(pen<=0)continue;deep=Math.max(deep,pen);cnt++;vp.copy(w).cross(r).add(v);const vn=vp.dot(n);if(vn>=0)continue;
   const im=u=>{a.copy(r).cross(u);iq.copy(this.q).invert();a.applyQuaternion(iq);return 1+a.x*a.x/I.x+a.y*a.y/I.y+a.z*a.z/I.z};
   const jn=-vn*(1+(vn<-1.2?.28:0))/im(n)*.62;t.copy(vp).addScaledVector(n,-vn);const vt=t.length();j.copy(n).multiplyScalar(jn);if(vt>.01){t.multiplyScalar(1/vt);j.addScaledVector(t,-Math.min(.5*jn,vt/im(t)*.5))}
   v.add(j);a.copy(r).cross(j).applyQuaternion(iq.copy(this.q).invert());a.x/=I.x;a.y/=I.y;a.z/=I.z;w.add(a.applyQuaternion(this.q));if(-vn>big){big=-vn;this.cx=c.x;this.cz=c.z}}
  if(deep)p.y+=deep*.35;if(big>2.2&&this.t-(this.lh||-1)>.09){this.lh=this.t;this.hit?.(big,this.cx,this.g,this.cz)}
  if(cnt){const s=v.length();v.multiplyScalar(Math.max(0,1-(1.6+3*H)*H/Math.max(.2,s)*3));w.multiplyScalar(1-1.6*H)}this.air=!cnt;this.sl=cnt?Math.hypot(v.x,v.z):0;
  if(w.lengthSq()>150)w.multiplyScalar(.96);p.addScaledVector(v,H);dq.set(w.x*H/2,w.y*H/2,w.z*H/2,0).multiply(this.q);this.q.set(this.q.x+dq.x,this.q.y+dq.y,this.q.z+dq.z,this.q.w+dq.w).normalize();
  if(cnt>2&&v.lengthSq()<.15&&w.lengthSq()<.12)this.rest+=H;else this.rest=0}
 // puts a vehicle's model where the wreck is; its root sits on the ground under the middle of the car
 pose(o){o.root.quaternion.copy(this.q);o.root.position.set(0,-this.cy,0).applyQuaternion(this.q).add(this.p);o.body.rotation.set(0,0,0);o.body.position.y=0;for(const k of['shadow','pool','glow'])if(o[k])o[k].material.opacity=0;for(const f of o.flares)f.visible=false}
}
// Loose bits of bodywork
export class Debris{
 constructor(scene,n){const g=new THREE.BoxGeometry(1,1,1);{const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)>0&&p.getY(i)>0)p.setX(i,.1);g.computeVertexNormals()}this.n=n;this.m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:.5,metalness:.1}),n);this.m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(.1),3);this.m.frustumCulled=false;this.m.castShadow=false;this.m.visible=false;scene.add(this.m);this.b=Array.from({length:n},()=>({l:0,p:V(),v:V(),e:V(),w:V(),s:V()}));this.i=0;this.M=new THREE.Matrix4()}
 burst(p,v,col,k,g){for(let i=0;i<k;i++){const b=this.b[this.i=(this.i+1)%this.n];b.l=3.2+Math.random()*1.6;b.g=g;b.p.copy(p).add(vp.set((Math.random()-.5)*1.5,(Math.random()-.3)*.6,(Math.random()-.5)*1.5));b.v.copy(v).multiplyScalar(.55+Math.random()*.55).add(vp.set((Math.random()-.5)*9,1.5+Math.random()*6,(Math.random()-.5)*9));b.e.set(Math.random()*6,Math.random()*6,Math.random()*6);b.w.set((Math.random()-.5)*22,(Math.random()-.5)*22,(Math.random()-.5)*22);const z=.06+Math.random()*Math.random()*.34;b.s.set(z*(1+Math.random()*1.5),.018+Math.random()*.03,z);const c=this.m.instanceColor.array,o=this.i*3,d=Math.random()<.55;c[o]=d?col.r:.03;c[o+1]=d?col.g:.032;c[o+2]=d?col.b:.036}this.m.instanceColor.needsUpdate=true;this.m.visible=true}
 update(dt){if(!this.m.visible||!dt)return;let on=0;for(let i=0;i<this.n;i++){const b=this.b[i];if(b.l>0){b.l-=dt;on++;b.v.y-=9.81*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<b.g+.02){b.p.y=b.g+.02;b.v.y*=-.35;b.v.x*=.6;b.v.z*=.6;b.w.multiplyScalar(.5);if(Math.abs(b.v.y)<.5)b.e.x=b.e.z=0}b.e.addScaledVector(b.w,dt)}const k=clamp(b.l*3,0,1);this.M.makeRotationFromEuler(E.set(b.e.x,b.e.y,b.e.z)).scale(c.copy(b.s).multiplyScalar(k||1e-5)).setPosition(b.p);this.m.setMatrixAt(i,this.M)}this.m.instanceMatrix.needsUpdate=true;if(!on)this.m.visible=false}
 clear(){for(const b of this.b)b.l=0;this.m.visible=false}
 dispose(){this.m.removeFromParent();this.m.geometry.dispose();this.m.material.dispose();this.m.dispose()}
}
