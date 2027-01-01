import*as THREE from'three';
// Volumetric clouds. A tiling 3-D noise (billowy Perlin-Worley shape in r, fine Worley detail in g) is made once on the graphics chip. Rays are then marched
// through a curved cloud layer, with light marched toward the sun at every sample, into a fisheye map of the whole sky. Only a strip of the map is redrawn each
// frame and finished maps cross-fade, so the cost is small and the main view, mirrors, paint reflections and ambient light all share the same clouds.
const quad=new THREE.PlaneGeometry(2,2),VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Clouds{
 constructor(r,size,steps,u){this.r=r;this.N=size;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.row=0;this.f=1;
  const n=64,nt=this.nt=new THREE.WebGL3DRenderTarget(n,n,n,{depthBuffer:false});nt.texture.wrapS=nt.texture.wrapT=nt.texture.wrapR=THREE.RepeatWrapping;nt.texture.minFilter=nt.texture.magFilter=THREE.LinearFilter;
  const nm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{z:{value:0}},vertexShader:VS,fragmentShader:`varying vec2 v;uniform float z;
   vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
   float wo(vec3 p,float f){p*=f;vec3 i=floor(p),q=p-i;float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int k=-1;k<2;k++){vec3 o=vec3(x,y,k);vec3 w=o+h3(mod(i+o,f)+f*7.)-q;d=min(d,dot(w,w));}return 1.-sqrt(d);}
   float gr(vec3 p,float f){p*=f;vec3 i=floor(p),q=p-i,s=q*q*q*(q*(q*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 g=h3(mod(i+o,f)+f*3.)*2.-1.;vec3 w=mix(1.-s,s,o);r+=dot(g,q-o)*w.x*w.y*w.z;}return r;}
   void main(){vec3 p=vec3(v,z);float pe=0.,a=1.,f=4.;for(int i=0;i<4;i++){pe+=gr(p,f)*a;a*=.5;f*=2.;}pe=clamp(pe*.55+.5,0.,1.);float w=wo(p,4.)*.625+wo(p,8.)*.25+wo(p,16.)*.125;float b=clamp((pe-(w-1.))/(1.-(w-1.)),0.,1.);b=clamp((b-.42)/.5,0.,1.);gl_FragColor=vec4(b,wo(p,8.)*.6+wo(p,16.)*.3+wo(p,32.)*.1,w,1.);}`});
  const m=new THREE.Mesh(quad,nm);m.frustumCulled=false;this.sc.add(m);const old=r.getRenderTarget();for(let i=0;i<n;i++){nm.uniforms.z.value=(i+.5)/n;r.setRenderTarget(nt,i);r.render(this.sc,this.cam)}r.setRenderTarget(old);nm.dispose();
  const T=()=>new THREE.WebGLRenderTarget(size,size,{type:THREE.HalfFloatType,depthBuffer:false});this.rt=[T(),T(),T()];
  this.m=m;m.material=this.mt=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tN:{value:nt.texture},uSun:u.uSun,uSunC:{value:new THREE.Color()},uAmb:{value:new THREE.Color()},uLow:{value:new THREE.Color()},uCov:{value:.3},uDark:u.uDark,uW:{value:new THREE.Vector3()},uF:{value:0}},vertexShader:VS,fragmentShader:`precision highp sampler3D;varying vec2 v;uniform sampler3D tN;uniform vec3 uSun,uSunC,uAmb,uLow,uW;uniform float uCov,uDark,uF;
   const float R=620e3,B=1500.,H=2600.;
   float den(vec3 p,float h,bool fine){vec3 q=p+uW;float wm=texture(tN,vec3(q.xz*2.1e-5,.37)).r*.62+texture(tN,vec3(q.xz*6.1e-5,.71)).r*.38;float cov=clamp(uCov*1.28-.14+(wm-.5)*1.15,0.,1.);
    float top=mix(.30,1.,smoothstep(.15,.9,cov));float g=smoothstep(0.,.09,h)*smoothstep(top,top*.38,h);float b=texture(tN,q*vec3(1.35e-4,2.3e-4,1.35e-4)).r;float d=(b*g-(1.-cov))/max(cov,.05);if(d<=0.)return 0.;
    if(fine){float w=texture(tN,q*vec3(6.3e-4,8.e-4,6.3e-4)).g;d-=mix(1.-w,w,smoothstep(0.,.35,h))*.34*(1.-smoothstep(.1,.9,d));}return clamp(d,0.,1.)*mix(.55,1.25,h);}
   float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k));}
   void main(){vec2 q=v*2.-1.;float r2=dot(q,q);if(r2>1.08){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 d=normalize(vec3(2.*q.x,max(.0,1.-r2),2.*q.y));d=normalize(vec3(d.x,max(d.y,.004),d.z));
    float b=R*d.y,t0=-b+sqrt(b*b+2.*R*B+B*B),t1=-b+sqrt(b*b+2.*R*(B+H)+(B+H)*(B+H));t1=min(t1,t0+15e3);float n=float(${steps}),st=(t1-t0)/n,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+uF*.618));
    float T=1.,c=dot(d,uSun),ph=mix(hg(c,.62),hg(c,-.18),.45)*.55+.22;vec3 L=vec3(0.);float ss=H*.085;float seen=0.,dist=0.;
    for(float i=0.;i<n;i++){float t=t0+(i+j)*st;vec3 p=d*t;float h=(sqrt(p.x*p.x+p.z*p.z+(p.y+R)*(p.y+R))-R-B)/H;float x=den(p,h,true);if(x>.002){
      float o=0.;for(int k=1;k<6;k++){float a=ss*float(k)*(.6+.35*float(k));vec3 s=p+uSun*a;float hh=h+uSun.y*a/H;if(hh>1.)break;o+=den(s,hh,k<3)*ss*(.9+.7*float(k));}
      float e=x*.0052*(1.+uDark*.8),od=o*.0046;float be=max(exp(-od),exp(-od*.22)*.38)*(1.-.55*exp(-x*7.));vec3 S=uSunC*be*ph*2.1+mix(uLow,uAmb,clamp(h*1.25+.1,0.,1.))*(.55+.45*h)*(1.-.5*uDark);
      float a=exp(-e*st);L+=S*(1.-a)*T;seen+=(1.-a)*T;dist+=(1.-a)*T*t;T*=a;if(T<.015)break;}}
    float far=seen>.001?exp(-dist/seen*2.7e-5):1.;gl_FragColor=vec4(L*far,1.-(1.-T)*far);}`});
  this.out={tA:{value:this.rt[0].texture},tB:{value:this.rt[1].texture},uX:{value:1}};this.slices=size>900?20:28}
 strip(a,b){const r=this.r,o=r.getRenderTarget(),t=this.rt[2],ac=r.autoClear,tm=r.toneMapping;r.toneMapping=THREE.NoToneMapping;r.autoClear=false;t.scissorTest=true;t.scissor.set(0,a,this.N,b-a);r.setRenderTarget(t);r.render(this.sc,this.cam);r.setRenderTarget(o);r.autoClear=ac;r.toneMapping=tm}
 done(){const t=this.rt;[t[0],t[1],t[2]]=[t[1],t[2],t[0]];this.out.tA.value=t[0].texture;this.out.tB.value=t[1].texture;this.out.uX.value=0;this.row=0;this.mt.uniforms.uF.value=(this.mt.uniforms.uF.value+1)%32}
 update(cov,sun,amb,low,clock,all){const u=this.mt.uniforms;if(this.row===0||all){u.uCov.value=cov;u.uSunC.value.copy(sun);u.uAmb.value.copy(amb);u.uLow.value.copy(low);u.uW.value.set(clock*9,0,clock*4)}
  if(all){this.row=0;const k=8;for(let p=0;p<2;p++){for(let i=0;i<k;i++)this.strip(Math.floor(i*this.N/k),Math.floor((i+1)*this.N/k));this.done()}this.out.uX.value=1;return}
  const s=this.slices,a=this.row;this.strip(Math.floor(a*this.N/s),Math.floor((a+1)*this.N/s));this.out.uX.value=(a+1)/s;if(++this.row>=s)this.done()}
 dispose(){this.nt.dispose();for(const t of this.rt)t.dispose();this.mt.dispose()}
}
export const SKY=`uniform sampler2D tA,tB;uniform float uX;vec4 clouds(vec3 d){vec2 q=d.xz/(1.+max(d.y,0.))*.5+.5;return mix(texture2D(tA,q),texture2D(tB,q),uX);}`;
