import*as THREE from'three';
import{GU}from'./shared.js';import{clamp,smooth}from'./util.js';
// Corner arrows: glowing boards along the outside wall of every real corner. Amber for a medium corner, kerb red for a tight one.
// Light runs along them the way the road goes. The next corner is the brightest, and it flashes faster while you are too quick for it.
const WID=4.6,HGT=2.3,LOW=1.26;
export class Arrows{
 constructor(scene,T,world){this.T=T;this.ph=0;this.hot=0;this.next=-1;const P=[],U=[],K=[],I=[];this.n=0;const L=T.len,tun=T.tunnel,at=s=>Math.floor(((s%L)+L)%L/T.ds)%T.n;
  T.bend.forEach((b,q)=>{if(b.k<.0056)return;const sd=-b.side,W=sd>0?T.wl:T.wr,hard=smooth(.011,.026,b.k);
   // the anchor points stand a fixed distance apart along the wall itself, which is longer than the road
   const pt=s=>{const i=at(s),d=sd*(W[i]-.03),o=T.pos(s,d);return[o.x,world.yAt(i,d),o.z,i]};
   const s0=b.i0*T.ds-4,s1=b.i1*T.ds+4,A=[];let a=pt(s0),run=0;A.push([...a,s0]);const all=[];for(let s=s0+.5;s<=s1;s+=.5){const c=pt(s);run+=Math.hypot(c[0]-a[0],c[2]-a[2]);a=c;all.push([c,s,run])}
   const gap=Math.max(WID*.84,run/44);let nx=gap;for(const[c,s,r]of all)if(r>=nx){A.push([...c,s]);nx+=gap}
   A.forEach((p,j)=>{const S=p[4];if(tun&&S>tun[0]-6&&S<tun[1]+6)return;const e=pt(S+.8),f=pt(S-.8);let tx=e[0]-f[0],tz=e[2]-f[2],ty=e[1]-f[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;ty/=l;const m=P.length/3;
    for(const[u,v]of[[0,0],[1,0],[1,1],[0,1]]){const k=(u-.5)*WID;P.push(p[0]+tx*k,p[1]+ty*k+LOW+v*HGT,p[2]+tz*k);U.push(u,v);K.push(q,j,hard)}
    // the front faces the road
    sd<0?I.push(m,m+2,m+1,m,m+3,m+2):I.push(m,m+1,m+2,m,m+2,m+3);this.n++})});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aK',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);
  const u=this.u={uP:{value:0},uNext:{value:-1},uHot:{value:0},uNight:GU.uNight,uF:{value:0},uFC:{value:new THREE.Color()}};
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,vertexShader:`attribute vec3 aK;varying vec2 vU;varying vec3 vK;varying float vD;void main(){vU=uv;vK=aK;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform float uP,uNext,uHot,uNight,uF;uniform vec3 uFC;varying vec2 vU;varying vec3 vK;varying float vD;
   void main(){float w=${WID.toFixed(1)},h=${HGT.toFixed(2)},y=abs(vU.y*2.-1.),t=vU.x*w-(1.-y)*1.25,W=w-1.25,px=max(fwidth(t),.001),py=max(fwidth(vU.y*h),.001);
    if(t<0.||t>W)discard;
    float ed=min(min(t,W-t)*.74,(1.-y)*h*.5),rim=1.-smoothstep(.07,.07+px,ed);
    float near=abs(vK.x-uNext)<.5?1.:0.,x=t/W;
    // the big arrow inside, and the light that runs from board to board
    float q=t-W*.50,ar=smoothstep(-px,px,q)*(1.-smoothstep(.66-px,.66+px,q))*(1.-smoothstep(.70,.70+2.*py,y));
    float wv=fract((vK.y+x)*.25-uP),sw=smoothstep(.55,.97,wv)*(1.-smoothstep(.97,1.,wv));
    vec3 deep=mix(vec3(.085,.022,.030),vec3(.13,.010,.012),vK.z),mid=mix(vec3(1.,.20,.012),vec3(.86,.022,.012),vK.z),hi=mix(vec3(1.,.52,.10),vec3(1.,.66,.40),vK.z);
    vec3 c=mix(deep,mid,smoothstep(0.,1.,x)*.62);c+=mid*sw*(.35+.35*near);c=mix(c,hi*(.72+.55*sw+.15*near),max(ar,rim*.85));
    c=mix(c,vec3(1.,.78,.50)*1.15,uHot*near*.75*smoothstep(.35,.65,.5+.5*sin(uP*6.283))*ar);
    if(!gl_FrontFacing)c=vec3(.030,.018,.028)+rim*mid*.10;
    else c*=mix(1.10,1.35,uNight)*(.80+.25*near);
    c=mix(c,uFC,1.-exp(-uF*uF*vD*vD));gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));this.m.frustumCulled=false;scene.add(this.m);this.fog=scene.fog}
 update(dt,car){const T=this.T,u=this.u,n=T.n,i=Math.floor(car.q.s/T.ds)%n;let b=T.nb[i],k=0;while(k++<T.bend.length&&T.bend[b]&&T.bend[b].k<.0056)b=(b+1)%T.bend.length;this.next=b;const B=T.bend[b];
  // too quick: the braking needed to make the corner from here
  let hot=0;if(B){let d=B.im*T.ds-car.q.s;if(d<-T.len/2)d+=T.len;if(d>0&&d<260){const v=car.speed,t=T.vt[B.im];hot=clamp(((v*v-t*t)/(2*Math.max(6,d))-6)/7,0,1)}}
  this.hot+=(hot-this.hot)*Math.min(1,dt*6);this.ph=(this.ph+dt*(.85+1.5*this.hot))%1000;u.uP.value=this.ph;u.uNext.value=b;u.uHot.value=this.hot;if(this.fog){u.uF.value=this.fog.density*.7;u.uFC.value.copy(this.fog.color)}}
}
