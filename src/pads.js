import*as THREE from'three';
import{GU}from'./shared.js';import{clamp,smooth}from'./util.js';
// Nitro strips: three low glowing ridges across part of the road. Driving over one refills the nitro; it is spent for a few seconds afterwards.
const LEN=5.4,HALF=1.75,MAX=24;
// Where they go: just after a corner, so a clean exit is paid at once, and out on the straights, off the racing line, so you choose between the line and the nitro.
export function places(T){const L=T.len,out=[],B=T.bend,hw=s=>T.hw[Math.floor(((s%L)+L)%L/T.ds)%T.n],line=s=>T.line[Math.floor(((s%L)+L)%L/T.ds)%T.n];if(!B.length)return out;
 for(let i=0;i<B.length;i++){const b=B[i],e=b.i1*T.ds,nx=B[(i+1)%B.length];let gap=nx.i0*T.ds-e;if(gap<0)gap+=L;if(gap<62)continue;out.push({s:e+Math.min(45,gap*.3),k:0,w:gap+b.k*4e3,side:b.side});for(let q=e+330;q<e+gap-240;q+=620)out.push({s:q,k:1,w:400,side:out.length%2?1:-1})}
 const ok=out.map(p=>({...p,s:((p.s%L)+L)%L})).filter(p=>p.s>170&&p.s<L-190),keep=[],sp=Math.max(230,L/Math.min(18,Math.max(8,L/430))*.55);ok.sort((a,b)=>b.w-a.w);
 for(const p of ok){if(keep.length>=Math.min(18,Math.max(7,Math.round(L/430))))break;if(keep.some(q=>{const d=Math.abs(q.s-p.s);return Math.min(d,L-d)<sp}))continue;const m=hw(p.s)-HALF-.55,l=line(p.s);p.d=p.k?clamp((Math.abs(l)>1.2?-Math.sign(l):p.side)*m*.8,-m,m):clamp(l,-m,m);keep.push(p)}
 return keep.sort((a,b)=>a.s-b.s)}
export class Pads{
 constructor(scene,T){this.T=T;this.list=places(T);this.cd=new Float32Array(MAX);this.a=new Float32Array(MAX).fill(1);const P=[],U=[],K=[],I=[],C=[];
  // ridges: flat, up 5 cm, flat, down; and an upright veil of light that shows the strip from far away
  const H=t=>{const u=(t*3)%1;return .018+.05*smooth(.18,.34,u)*smooth(.82,.66,u)};
  this.list.forEach((p,q)=>{const N=36,M=6,b=P.length/3;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const t=i/N,x=(j/M*2-1)*HALF,o=T.pos(p.s+(t-.5)*LEN,p.d+x),e=j===0||j===M?.25:1;P.push(o.x,o.y+H(t)*e,o.z);U.push(j/M,t);K.push(q);C.push(0)}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=b+i*(M+1)+j,d=a+M+1;I.push(a,d,a+1,a+1,d,d+1)}
   for(const t of[.5]){const s=P.length/3;for(const[x,h]of[[-1,0],[1,0],[1,1],[-1,1]]){const o=T.pos(p.s+(t-.5)*LEN,p.d+x*HALF);P.push(o.x,o.y+h*2.5,o.z);U.push((x+1)/2,h);K.push(q);C.push(1)}I.push(s,s+1,s+2,s,s+2,s+3)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aK',new THREE.Float32BufferAttribute(K,1));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,1));g.setIndex(I);
  const u=this.u={uT:{value:0},uA:{value:this.a},uNight:GU.uNight,uWater:GU.uWater};
  const vs=`attribute float aK,aC;uniform float uA[${MAX}];varying vec2 vU;varying float vA,vC,vD;void main(){vU=uv;vC=aC;vA=uA[int(aK+.5)];vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
  const fs=b=>`uniform float uT,uNight;varying vec2 vU;varying float vA,vC,vD;void main(){${b?`if(vC<.5)discard;float e=1.-pow(abs(vU.x*2.-1.),4.);float a=pow(1.-vU.y,2.2)*e*(.34+.16*uNight)*vA*smoothstep(3.,14.,vD)*smoothstep(520.,180.,vD);vec3 c=mix(vec3(.10,.55,1.),vec3(.5,.9,1.),pow(1.-vU.y,6.));gl_FragColor=vec4(c*a*2.2,1.);`
   :`if(vC>.5)discard;float x=abs(vU.x*2.-1.),t=vU.y;float ch=fract(t*3.-x*.55-uT*1.5);float ar=smoothstep(.10,.16,ch)*smoothstep(.52,.46,ch)*smoothstep(.90,.84,x);float ed=smoothstep(.90,.93,x)*smoothstep(1.,.985,x);float rg=smoothstep(.18,.34,fract(t*3.))*smoothstep(.82,.66,fract(t*3.));float far=smoothstep(60.,160.,vD);
    vec3 base=vec3(.018,.024,.032)+.035*rg;float on=mix(.10,1.,vA),pu=.86+.14*sin(uT*5.);vec3 glow=vec3(.05,.42,1.)*(ar*1.9+ed*1.3)+vec3(.45,.85,1.)*ar*ar*.7;glow=mix(glow,vec3(.05,.42,1.)*1.1,far);gl_FragColor=vec4(base+glow*on*pu*mix(1.15,1.9,uNight),1.);`}
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`;
  const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs(0),polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),v=new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs(1),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  this.g=new THREE.Group();for(const[q,r]of[[m,1],[v,12]]){const o=new THREE.Mesh(g,q);o.frustumCulled=false;o.renderOrder=r;this.g.add(o)}scene.add(this.g)}
 reset(){this.cd.fill(0);this.a.fill(1)}
 update(dt){this.u.uT.value=(this.u.uT.value+dt)%1000;for(let i=0;i<this.list.length;i++){this.cd[i]=Math.max(0,this.cd[i]-dt);this.a[i]+=((this.cd[i]>0?0:1)-this.a[i])*Math.min(1,dt*(this.cd[i]>0?14:3))}}
 // the strip under a point of the road, or -1
 at(s,d,w){const L=this.T.len;for(let i=0;i<this.list.length;i++){const p=this.list[i];let e=Math.abs(p.s-s);e=Math.min(e,L-e);if(e<LEN/2+1.2&&Math.abs(d-p.d)<HALF+w)return i}return-1}
}
