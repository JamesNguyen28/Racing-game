// What speed feels like: streaks and edge light drawn over the picture while the nitro pushes, a ring of light when it fires, and the reverse of it all when you brake.
// Two small meshes placed straight in screen space, so it costs next to nothing and works at every graphics level.
import*as THREE from'three';import{damp,clamp,smooth}from'./util.js';
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const TONE=[[.20,.55,1],[.16,.55,1],[.25,.85,1],[1,.80,.38],[.80,.36,1]];
export class Rush{
 constructor(scene,n=96,lum=1){const u=this.u={uK:{value:lum},uT:{value:0},uB:{value:0},uD:{value:0},uC:{value:new THREE.Color()},uA:{value:1.7},uR:{value:9},uN:{value:1},uL:{value:1},uE:{value:0}};
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3));g.setIndex([0,1,2,0,2,3]);const o=new Float32Array(n*4);for(let i=0;i<n;i++){o[i*4]=(i+Math.random())/n*6.2832;o[i*4+1]=Math.random();o[i*4+2]=Math.random();o[i*4+3]=Math.random()}g.setAttribute('aO',new THREE.InstancedBufferAttribute(o,4));g.instanceCount=n;this.n=n;
  const mk=(vs,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs+TM+'}',transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide});// alpha stays as it was: it is the mask that keeps cars sharp in the blur
  // streaks run from the vanishing point outwards; under braking they turn round and shrink
  this.a=new THREE.Mesh(g,mk(`attribute vec4 aO;uniform float uT,uB,uD,uA,uL;varying vec2 vQ;varying float vA,vH;void main(){float sp=mix(1.1,2.2,aO.y)*(1.+.35*uL),on=max(uB,uD),t=fract(aO.z+(uB>=uD?1.:-.55)*uT*sp);float r0=mix(.46,1.9,t),len=(.10+.42*aO.w)*(.35+t)*(uB>=uD?1.:.4);vec2 d=vec2(cos(aO.x),sin(aO.x));float r=r0+position.x*len;vec2 p=d*r+vec2(-d.y,d.x)*position.y*(.0016+.0034*aO.y)*(.5+r);p.x/=uA*.72;p.y+=.06;vQ=position.xy;vH=aO.w;vA=on*smoothstep(0.,.22,t)*smoothstep(1.,.7,t)*step(aO.y,.25+on*.75);gl_Position=vec4(p,0.,1.);}`,
   `uniform vec3 uC;uniform float uB,uD,uK;varying vec2 vQ;varying float vA,vH;void main(){float e=(1.-vQ.y*vQ.y)*smoothstep(0.,.55,vQ.x)*smoothstep(1.,.85,vQ.x);vec3 c=uB>=uD?mix(uC,vec3(1.),.35+.4*vH):vec3(1.,.42,.22);gl_FragColor=vec4(c*e*vA*.85*mix(uK,1.,.4),1.);`));
  const q=new THREE.PlaneGeometry(2,2);
  this.b=new THREE.Mesh(q,mk('varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',`uniform vec3 uC;uniform float uB,uD,uR,uN,uA,uT,uL,uE,uK;varying vec2 v;void main(){vec2 p=v*vec2(.86,1.);float r=length(p),e=smoothstep(.72,1.5,r);float a=atan(v.y,v.x);float w=.72+.28*sin(a*9.+uT*7.)*sin(a*5.-uT*4.3);vec3 c=uC*e*uB*w*(.34+.10*uL);c+=vec3(1.,.10,.04)*smoothstep(.80,1.55,r)*uD*.42;float q=length(v*vec2(uA*.62,1.)+vec2(0.,.12)),R=uR*2.6,k=exp(-pow((q-R)/(.035+uR*.08),2.))*exp(-uR*6.)*step(uR,1.2);c+=mix(uC,vec3(1.),.45)*k*uN*.55;c+=uC*exp(-uR*9.)*uN*.20*step(uR,1.);c+=vec3(.5,.62,.75)*e*uE*.25;gl_FragColor=vec4(c*uK,1.);`));
  for(const m of[this.a,this.b]){m.frustumCulled=false;m.renderOrder=90;m.visible=false;scene.add(m)}this.s=0;this.d=0;this.r=9;this.e=0}
 fire(l,c){this.r=0;this.u.uN.value=[1,.75,1,1.35,1.5][l];this.col(l,c)}
 col(l,c){const t=c&&l<4?c:TONE[l]||TONE[1];this.u.uC.value.setRGB(t[0],t[1],t[2])}
 cut(){this.e=1}
 // boost 0..1.2, lv stage, brake 0..1
 update(dt,boost,lv,brake,v,asp,k,c){const u=this.u,sp=smooth(12,38,v);this.s=damp(this.s,Math.min(1,boost)*sp,boost>this.s?10:4.5,dt);this.d=damp(this.d,brake*sp*(1-Math.min(1,this.s*1.5)),brake>this.d?9:6,dt);this.r+=dt*1.7;this.e=Math.max(0,this.e-dt*2.6);if(lv)this.col(lv,c);u.uT.value=(u.uT.value+dt)%600;u.uB.value=this.s*k;u.uD.value=this.d*.75*k;u.uR.value=this.r;u.uL.value=lv===4?3:lv||1;u.uA.value=asp;u.uE.value=this.e*k*sp;this.a.visible=Math.max(u.uB.value,u.uD.value)>.02;this.b.visible=this.a.visible||this.r<1||this.e>.02;this.a.geometry.instanceCount=Math.round(this.n*(.45+.18*(u.uL.value)))}
 hide(){this.a.visible=this.b.visible=false;this.s=this.d=this.e=0;this.r=9}
}
