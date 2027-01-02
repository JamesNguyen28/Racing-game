// What speed feels like: streaks and edge light drawn over the picture while the nitro pushes, and the reverse when you brake. Each stage is stronger than the last:
// 1 a few thin streaks and a blue edge, 2 more and longer ones, 3 a dense rush with rays in the edge light, 4 (perfect) the most, two-toned and flickering.
// Two small meshes placed straight in screen space, so it costs next to nothing and works at every graphics level.
import*as THREE from'three';import{damp,clamp,smooth}from'./util.js';
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
import{TONE}from'./shared.js';export{TONE};
export class Rush{
 constructor(scene,n=96,lum=1){n=Math.round(n*1.5);const u=this.u={uK:{value:lum},uT:{value:0},uB:{value:0},uD:{value:0},uC:{value:new THREE.Color()},uA:{value:1.7},uP:{value:0},uL:{value:1},uE:{value:0}};
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3));g.setIndex([0,1,2,0,2,3]);const o=new Float32Array(n*4);for(let i=0;i<n;i++){o[i*4]=(i+Math.random())/n*6.2832;o[i*4+1]=Math.random();o[i*4+2]=Math.random();o[i*4+3]=Math.random()}g.setAttribute('aO',new THREE.InstancedBufferAttribute(o,4));g.instanceCount=n;this.n=n;
  const mk=(vs,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs+TM+'}',transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide});// alpha stays as it was: it is the mask that keeps cars sharp in the blur
  // streaks run from the vanishing point outwards; under braking they turn round and shrink
  this.a=new THREE.Mesh(g,mk(`attribute vec4 aO;uniform float uT,uB,uD,uA,uL,uP;varying vec2 vQ;varying float vA,vH;void main(){float sp=mix(1.1,2.2,aO.y)*(1.15+.2*uL),on=max(uB,uD),t=fract(aO.z+(uB>=uD?1.:-.55)*uT*sp);float g=uB>=uD?uL-1.:0.,r0=mix(.50-.03*g,1.9,t),len=(.10+.42*aO.w)*(.35+t)*(uB>=uD?1.+.24*g+.7*uP:.4);vec2 d=vec2(cos(aO.x),sin(aO.x));float r=r0+position.x*len;vec2 p=d*r+vec2(-d.y,d.x)*position.y*(.0016+.0034*aO.y)*(1.+.22*g)*(.5+r);p.x/=uA*.72;p.y+=.06;vQ=position.xy;vH=aO.w;vA=on*smoothstep(0.,.22,t)*smoothstep(1.,.7,t)*step(aO.y,.25+on*.75);gl_Position=vec4(p,0.,1.);}`,
   `uniform vec3 uC;uniform float uB,uD,uK,uL,uT;varying vec2 vQ;varying float vA,vH;void main(){float e=(1.-vQ.y*vQ.y)*smoothstep(0.,.55,vQ.x)*smoothstep(1.,.85,vQ.x);vec3 c=uB>=uD?mix(uC,vec3(1.),uL>3.5?step(.5,vH)*.85:.35+.4*vH)*(uL>3.5?.8+.35*sin(uT*46.+vH*40.):1.):vec3(1.,.42,.22);gl_FragColor=vec4(c*e*vA*.85*mix(uK,1.,.4),1.);`));
  const q=new THREE.PlaneGeometry(2,2);
  this.b=new THREE.Mesh(q,mk('varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',`uniform vec3 uC;uniform float uB,uD,uA,uT,uL,uE,uK,uP;varying vec2 v;void main(){vec2 p=v*vec2(.86,1.);float r=length(p),g=uL-1.,e=smoothstep(.72-.05*g,1.5-.05*g,r);float a=atan(v.y,v.x);float w=.72+.28*sin(a*9.+uT*7.)*sin(a*5.-uT*4.3);float ray=pow(.5+.5*sin(a*23.+uT*2.1),3.)*pow(.5+.5*sin(a*14.-uT*3.3),2.);vec3 c=uC*uB*(e*w*(.34+.10*uL+.25*uP)+e*ray*.9*smoothstep(1.8,3.,uL));c+=vec3(1.)*e*e*uB*.16*smoothstep(3.,4.,uL)*(.7+.3*sin(uT*31.));c+=vec3(1.,.10,.04)*smoothstep(.80,1.55,r)*uD*.42;c+=vec3(.5,.62,.75)*e*uE*.25;gl_FragColor=vec4(c*uK,1.);`));
  for(const m of[this.a,this.b]){m.frustumCulled=false;m.renderOrder=90;m.visible=false;scene.add(m)}this.s=0;this.d=0;this.e=0;this.p=0}
 // a new stage: the streaks leap forward for a moment
 fire(l){this.p=1;this.col(l)}
 col(l){const t=TONE[l]||TONE[1];this.u.uC.value.setRGB(t[0],t[1],t[2])}
 cut(){this.e=1}
 // boost 0..1.2, lv stage, brake 0..1
 update(dt,boost,lv,brake,v,asp,k){const u=this.u,sp=smooth(12,38,v);this.s=damp(this.s,Math.min(1,boost)*sp,boost>this.s?10:4.5,dt);this.d=damp(this.d,brake*sp*(1-Math.min(1,this.s*1.5)),brake>this.d?9:6,dt);this.p=Math.max(0,this.p-dt*2.6);this.e=Math.max(0,this.e-dt*2.6);if(lv)this.col(lv);u.uT.value=(u.uT.value+dt)%600;u.uB.value=this.s*k;u.uD.value=this.d*.75*k;u.uP.value=this.p*this.p;if(lv)u.uL.value=damp(u.uL.value,lv,9,dt);u.uA.value=asp;u.uE.value=this.e*k*sp;this.a.visible=Math.max(u.uB.value,u.uD.value)>.02;this.b.visible=this.a.visible||this.e>.02;this.a.geometry.instanceCount=Math.round(this.n*clamp(.23+.19*u.uL.value,0,1))}
 hide(){this.a.visible=this.b.visible=false;this.s=this.d=this.e=this.p=0;this.u.uL.value=1}
}
