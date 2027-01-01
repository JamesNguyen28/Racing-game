// Experimental graphics: bounce light, contact shadows, road reflections, temporal anti-aliasing and a camera lens, all worked out from the finished picture and its depth.
import*as THREE from'three';import{Pass,FullScreenQuad}from'three/addons/postprocessing/Pass.js';import{GU,N2,BK}from'./shared.js';import{damp}from'./util.js';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const rt=(n=1)=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false,count:n,generateMipmaps:false});
const quad=(u,fs,g3)=>new FullScreenQuad(new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false,toneMapped:false,...(g3?{glslVersion:THREE.GLSL3}:{})}));
// positions are kept relative to the camera, so a 5 km circuit loses no precision
const POS=`uniform sampler2D tD;uniform mat4 uIP,uVP,uPP,uCM;uniform vec3 uCP;varying vec2 v;
 vec3 at(vec2 p){float z=textureLod(tD,p,0.).r;vec4 w=uIP*vec4(vec3(p,z)*2.-1.,1.);return w.xyz/w.w;}
 vec3 ok(vec3 c){return vec3(c.r>=0.&&c.r<500.?c.r:0.,c.g>=0.&&c.g<500.?c.g:0.,c.b>=0.&&c.b<500.?c.b:0.);}\n`;
const LIGHT=`#include <packing>
 layout(location=0) out highp vec4 o0;layout(location=1) out highp vec4 o1;
 uniform sampler2D tC,tSM;uniform mat4 uSM;uniform vec3 uCam,uSunDir;uniform vec2 uPx;uniform float uHS,uF,uSun,uWater,uSnow;${N2}${BK}${POS}
 float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 nrm(vec2 p,vec3 c){vec3 l=c-at(p-vec2(uPx.x,0.)),r=at(p+vec2(uPx.x,0.))-c,d=c-at(p-vec2(0.,uPx.y)),u=at(p+vec2(0.,uPx.y))-c;vec3 n=normalize(cross(dot(l,l)<dot(r,r)?l:r,dot(d,d)<dot(u,u)?d:u));return dot(n,c)>0.?-n:n;}
 void main(){o0=vec4(0.,0.,0.,1.);o1=vec4(0.);if(textureLod(tD,v,0.).r>=.99999)return;
  vec3 c=at(v);float L=length(c);if(L>260.)return;vec3 n=nrm(v,c),V=c/L;float r0=ign(gl_FragCoord.xy+uF*5.588238),r1=fract(r0*7.13+uF*.754877+hX(gl_FragCoord.xy*.37));
  // light bounced off nearby surfaces
  float R=clamp(L*.22,1.,5.);vec3 g=vec3(0.),t1=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),t2=cross(n,t1);
  for(int i=0;i<10;i++){float a=(float(i)+r0)*2.399963+r1*6.2831,q=fract((float(i)+.5)/10.+r1*.1),s=sqrt(q);vec3 d=t1*cos(a)*s+t2*sin(a)*s+n*sqrt(1.-q);vec3 p=c+n*.04+d*R*(.12+.88*fract(float(i)*.618034+r0));vec4 h=uVP*vec4(p,1.);if(h.w<=0.)continue;vec2 e=h.xy/h.w*.5+.5;if(e.x<0.||e.y<0.||e.x>1.||e.y>1.||textureLod(tD,e,0.).r>=.99999)continue;vec3 x=at(e)-c;float D=length(x);if(D<.02)continue;g+=min(ok(textureLod(tC,e,0.).rgb),vec3(5.))*max(dot(n,x/D)-.06,0.)*smoothstep(R*1.6,R*.4,D);}
  float far=smoothstep(200.,90.,L);o0.rgb=g*.1*far;
  // short shadows where things touch, only in places the sun reaches
  float nl=dot(n,uSunDir);if(uSun>.05&&nl>.02&&L<70.){vec3 w=c+uCam;vec4 b=bkAt(w);float sv=mix(b.r,1.,clamp((w.y-b.a)/16.,0.,1.));if(uHS>.5){vec4 q=uSM*vec4(w+n*.05,1.);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)sv=step(q.z-.0008,unpackRGBAToDepth(texture2D(tSM,q.xy)));}
   if(sv>.05){float len=.16+L*.014,oc=0.;for(int i=0;i<9;i++){float k=(float(i)+r0)/9.;vec3 p=c+n*(.006+L*.0012)+uSunDir*len*k;vec4 h=uVP*vec4(p,1.);vec2 e=h.xy/h.w*.5+.5;float dz=length(p)-length(at(e));if(dz>.004+L*.0012&&dz<.1+L*.01){oc=1.-k*k;break;}}o0.a=1.-oc*.62*sv*min(1.,uSun)*smoothstep(70.,40.,L);}}
  // the road mirrors lights and cars at shallow angles, even when dry
  if(n.y>.86&&L<150.){float f=pow(1.-max(-dot(V,n),0.),5.)*mix(.42,.1,uSnow)*(1.-smoothstep(.08,.4,uWater));if(f>.004){vec2 j=vec2(r0,r1)-.5;vec3 d=normalize(reflect(V,normalize(n+vec3(j.x*.012,0.,j.y*.012)))+vec3(0.,(r1-.3)*.07,0.));float t=.12+.12*r0,pt=0.;for(int i=0;i<22;i++){vec3 p=c+n*.02+d*t;vec4 h=uVP*vec4(p,1.);if(h.w<=0.)break;vec2 e=h.xy/h.w*.5+.5;if(e.x<0.||e.y<0.||e.x>1.||e.y>1.)break;float z=textureLod(tD,e,0.).r,dz=length(p)-length(at(e));if(z<.99999&&dz>.01&&dz<.25+(t-pt)*1.4){vec2 m=min(e,1.-e);f*=smoothstep(0.,.08,min(m.x,m.y))*smoothstep(150.,90.,L)*exp(-t*.035);o1=vec4(min(ok(textureLod(tC,e,0.).rgb),vec3(9.))*f,f);break;}pt=t;t*=1.28;}}}}`;
// each frame adds one noisy sample; the running average, moved along with the camera, is clean
const ACC=`layout(location=0) out highp vec4 o0;layout(location=1) out highp vec4 o1;uniform sampler2D t0,t1,h0,h1,tM;uniform float uHas;${POS}
 void main(){vec4 a=textureLod(t0,v,0.),b=textureLod(t1,v,0.);o0=a;o1=b;if(uHas<.5)return;vec2 p=v;vec3 P0=at(v);bool me=distance(P0,uCP)<3.6;if(textureLod(tM,v,0.).a>.5||me){vec4 q=(textureLod(tM,v,0.).a>.5?uPP:uCM)*vec4(P0,1.);if(q.w<=0.)return;p=q.xy/q.w*.5+.5;}if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return;
  vec2 x=1./vec2(textureSize(t0,0));vec4 m=vec4(0.),s=m,k=m,l=m;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 e=v+vec2(i,j)*x*1.5;vec4 c=textureLod(t0,e,0.),d=textureLod(t1,e,0.);m+=c;s+=c*c;k+=d;l+=d*d;}m/=9.;k/=9.;s=sqrt(max(s/9.-m*m,0.))*1.6+.01;l=sqrt(max(l/9.-k*k,0.))*1.6+.004;
  float w=mix(.07,.2,clamp(length((p-v)/x)*.02,0.,1.));o0=mix(clamp(textureLod(h0,p,0.),m-s,m+s),a,w);o1=mix(clamp(textureLod(h1,p,0.),k-l,k+l),b,w);}`;
const MIX=`uniform sampler2D tC,t0,t1;${POS}
 void main(){vec3 c=ok(texture2D(tC,v).rgb);float z=texture2D(tD,v).r;if(z>=.99999){gl_FragColor=vec4(c,1.);return;}float L=length(at(v));vec2 x=1./vec2(textureSize(t0,0));vec4 a=vec4(0.),b=a;float w=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 p=v+vec2(i,j)*x;float k=exp(-abs(length(at(p))-L)*26./(1.+L*.5))*(i==0&&j==0?1.6:1.)+1e-4;a+=texture2D(t0,p)*k;b+=texture2D(t1,p)*k;w+=k;}a/=w;b/=w;
  // the surface's own colour is estimated from how bright it already is
  vec3 al=c/(c+.42);gl_FragColor=vec4(c*a.a*(1.-b.a)+a.rgb*al*2.1+b.rgb,1.);}`;
const TAA=`uniform sampler2D tC,tH,tM;uniform float uHas;${POS}
 float lu(vec3 c){return dot(c,vec3(.25,.5,.25));}vec3 tn(vec3 c){return c/(1.+lu(c));}vec3 un(vec3 c){return c/max(1.-lu(c),.002);}
 vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r*.5-c.b*.5,-c.r*.25+c.g*.5-c.b*.25);}vec3 rg(vec3 y){float t=y.x-y.z;return vec3(t+y.y,y.x+y.z,t-y.y);}
 vec3 hist(vec2 p,vec2 x){vec2 s=p/x,f0=floor(s-.5)+.5,f=s-f0,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;vec2 a=(f0-1.)*x,b=(f0+w2/w)*x,c=(f0+2.)*x;vec4 r=vec4(texture2D(tH,vec2(b.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture2D(tH,vec2(a.x,b.y)).rgb,1.)*w0.x*w.y+vec4(texture2D(tH,b).rgb,1.)*w.x*w.y+vec4(texture2D(tH,vec2(c.x,b.y)).rgb,1.)*w3.x*w.y+vec4(texture2D(tH,vec2(b.x,c.y)).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
 void main(){vec2 x=1./vec2(textureSize(tC,0));vec3 c=tn(ok(texture2D(tC,v).rgb));if(uHas<.5){gl_FragColor=vec4(un(c),1.);return;}
  vec3 m=vec3(0.),s=m;float zb=1.;vec2 pb=v;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 p=v+vec2(i,j)*x;vec3 y=yc(tn(ok(texture2D(tC,p).rgb)));m+=y;s+=y*y;float z=texture2D(tD,p).r;if(z<zb){zb=z;pb=p;}}m/=9.;s=sqrt(max(s/9.-m*m,0.));
  vec2 p=v;vec3 P0=at(pb);bool st=texture2D(tM,pb).a>.5;if(st||distance(P0,uCP)<3.6){vec4 w=(st?uPP:uCM)*vec4(P0,1.);vec4 n=uVP*vec4(at(pb),1.);p=v+(w.xy/w.w-(n.xy/n.w))*.5;}
  if(p.x<0.||p.y<0.||p.x>1.||p.y>1.){gl_FragColor=vec4(un(c),1.);return;}
  vec3 h=yc(tn(ok(hist(p,x)))),d=h-m,e=abs(d/max(s*1.15,vec3(.0012)));float q=max(e.x,max(e.y,e.z));if(q>1.)h=m+d/q;float sp=length((p-v)/x);gl_FragColor=vec4(un(mix(max(rg(h),0.),c,mix(.1,.24,clamp(sp*.03,0.,1.)))),1.);}`;
// one pixel remembers how bright the scene has been: r quickly, g slowly
const EYE=`uniform sampler2D tC,tE;uniform vec2 uK;uniform float uHas;void main(){float s=0.,w=0.;for(int i=0;i<12;i++)for(int j=0;j<10;j++){vec2 p=(vec2(i,j)+.5)/vec2(12.,10.);float k=exp(-dot(p-.5,p-.5)*4.);vec3 c=textureLod(tC,p,0.).rgb;float l=dot(c,vec3(.2126,.7152,.0722));if(l>=0.&&l<500.){s+=log2(l+.004)*k;w+=k;}}s/=max(w,.001);vec2 o=texelFetch(tE,ivec2(0),0).rg;gl_FragColor=vec4(uHas>.5?mix(o,vec2(s),uK):vec2(s),0.,1.);}`;
const LENS=`uniform sampler2D tC,tE;uniform vec3 uS,uSC;uniform float uAsp,uFl,uDof,uFoc,uT,uFar;${POS}
 float coc(vec2 p){float z=textureLod(tD,p,0.).r;float L=z>=.99999?uFar:length(at(p));return clamp((1.-(uFoc+2.8)/max(L,uFoc+2.8))*1.15,0.,1.)*uDof;}
 vec3 px(vec2 p){return ok(texture2D(tC,p).rgb);}
 void main(){vec2 x=1./vec2(textureSize(tC,0)),q=v-.5;float r2=dot(q,q);vec3 c=px(v);
  if(uDof>.001){float k=abs(coc(v));vec3 s=c;float w=1.;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;for(int i=1;i<44;i++){float r=sqrt(float(i)/44.);a+=2.399963;vec2 p=v+vec2(cos(a),sin(a)*uAsp)*r*.0125*uDof;float e=abs(coc(p));float m=smoothstep(r-.12,r+.02,min(e,coc(p)>coc(v)+.05?k:1.)/uDof);vec3 t=min(px(p),vec3(12.));m*=1.+.35*dot(t,vec3(.33));s+=t*m;w+=m;}c=s/w;}
  else{// edges the averaging softened come back, without halos
   vec3 a=px(v+vec2(x.x,0.)),b=px(v-vec2(x.x,0.)),d=px(v+vec2(0.,x.y)),e=px(v-vec2(0.,x.y));vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));c=clamp(c+(c-(a+b+d+e)*.25)*1.15,lo*.86,hi*1.12);vec2 o=q*r2*.0075;c.r=mix(c.r,px(v-o).r,.8);c.b=mix(c.b,px(v+o).b,.8);}
  vec2 E=texelFetch(tE,ivec2(0),0).rg;c*=clamp(exp2((E.g-E.r)*.32),.72,1.4);
  if(uFl>.003){float o=0.;for(int i=0;i<8;i++){float a=float(i)*.785;vec2 p=uS.xy+vec2(cos(a)/uAsp,sin(a))*.009;if(p.x>0.&&p.y>0.&&p.x<1.&&p.y<1.)o+=step(.99999,textureLod(tD,p,0.).r)*.125;}if(o>.01){vec2 A=vec2(uAsp,1.),d=(v-uS.xy)*A;float l=length(d),an=atan(d.y,d.x);vec3 f=vec3(1.,.9,.75)*exp(-l*9.)*(.55+.45*pow(abs(cos(an*3.+.4)),14.))*.8;f+=vec3(.45,.65,1.)*exp(-abs(d.y)*120.)*exp(-abs(d.x)*3.2)*.22;vec2 g=.5-uS.xy;for(int i=0;i<5;i++){float k=.55+float(i)*.37,R=.02+.028*fract(float(i)*.618+.2);vec2 h=(v-(uS.xy+g*k*1.35))*A;f+=mix(vec3(.3,.9,.6),vec3(1.,.45,.25),fract(float(i)*.37))*smoothstep(R,R*.82,length(h))*(.35+.65*smoothstep(R*.4,R,length(h)))*.045;}c+=f*uSC*uFl*o;}}
  float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5453);c*=1.+(n-.5)*.035;gl_FragColor=vec4(c,1.);}`;
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
export class Xp extends Pass{
 constructor(cam,beauty){super();this.needsSwap=true;this.cam=cam;this.B=beauty;this.f=0;this.has=false;const m=()=>new THREE.Matrix4();this.IP=m();this.VP=m();this.PP=m();this.last=m();this.lp=new THREE.Vector3();this.t=m();const M={uIP:{value:this.IP},uVP:{value:this.VP},uPP:{value:this.PP},tD:{value:null}},t=()=>({value:null}),n=k=>({value:k});this.CM=m();this.CP=new THREE.Vector3();this.cl=m();this.sh={...M,uCM:{value:this.CM},uCP:{value:this.CP},tC:t(),tM:{value:beauty.texture},uHas:n(0)};const S=this.sh;
  this.raw=rt(2);this.A=[rt(2),rt(2)];this.H=[rt(),rt()];this.E=[rt(),rt()];for(const e of this.E){e.setSize(1,1);e.texture.minFilter=e.texture.magFilter=THREE.NearestFilter}
  this.L=quad({...S,tSM:t(),uSM:{value:m()},uCam:{value:new THREE.Vector3()},uPx:{value:new THREE.Vector2()},uHS:n(0),uF:n(0),uSun:n(0),uWater:GU.uWater,uSnow:GU.uSnow,uSunDir:{value:new THREE.Vector3()},tNz:GU.tNz,tBk:GU.tBk,uBk:GU.uBk,uShC:GU.uShC},LIGHT,1);
  this.C=quad({...S,t0:t(),t1:t(),h0:t(),h1:t()},ACC,1);this.X=quad({...S,t0:t(),t1:t()},MIX);this.T=quad({...S,tH:t()},TAA);this.Y=quad({tC:t(),tE:t(),uK:{value:new THREE.Vector2()},uHas:S.uHas},EYE);this.Z=quad({...S,tE:t(),tC:t(),uS:{value:new THREE.Vector3()},uSC:{value:new THREE.Color()},uAsp:n(1),uFl:n(0),uDof:n(0),uFoc:n(8),uT:n(0),uFar:n(900)},LENS);this.dof=0}
 setSize(w,h){const a=Math.max(2,w>>1),b=Math.max(2,h>>1);this.raw.setSize(a,b);for(const r of this.A)r.setSize(a,b);for(const r of this.H)r.setSize(w,h);this.w=w;this.h=h;this.has=false}
 // shift the picture by a fraction of a pixel each frame; the average of eight shifts is the smooth edge
 begin(o,dt){const c=this.cam,e=c.projectionMatrix.elements;this.o=o;this.dt=dt;if(o.cut)this.has=false;this.sv=[e[8],e[9]];const R=this.t.copy(c.matrixWorldInverse);R.elements[12]=R.elements[13]=R.elements[14]=0;const clean=this.now=(this.now||new THREE.Matrix4()).multiplyMatrices(c.projectionMatrix,R);
  const d=c.position;this.PP.copy(this.last).multiply(new THREE.Matrix4().makeTranslation(d.x-this.lp.x,d.y-this.lp.y,d.z-this.lp.z));this.f=(this.f+1)%64;const k=this.f%8+1;e[8]+=(hal(k,2)-.5)*2/this.w;e[9]+=(hal(k,3)-.5)*2/this.h;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();this.VP.multiplyMatrices(c.projectionMatrix,R);this.IP.copy(this.VP).invert();this.keep=clean;if(o.car){const C=o.car;C.updateWorldMatrix(true,false);const now=C.matrixWorld;this.CP.setFromMatrixPosition(now).sub(d);if(!this.hc||o.cut)this.cl.copy(now);this.hc=true;
   // camera-relative now -> world now -> car -> world before -> screen before
   const T=new THREE.Matrix4();this.CM.copy(this.last).multiply(T.makeTranslation(-this.lp.x,-this.lp.y,-this.lp.z)).multiply(this.cl).multiply(T.copy(now).invert()).multiply(T.makeTranslation(d.x,d.y,d.z));this.cl.copy(now)}}
 end(){const c=this.cam,e=c.projectionMatrix.elements;e[8]=this.sv[0];e[9]=this.sv[1];c.projectionMatrixInverse.copy(c.projectionMatrix).invert();this.last.copy(this.keep);this.lp.copy(c.position);this.has=true}
 run(r,q,to){r.setRenderTarget(to);q.render(r)}
 render(r,wb,rb){const o=this.o,S=this.sh,s=this.has?1:0,i=this.f&1,j=i^1;S.tD.value=this.B.depthTexture;S.tM.value=this.B.texture;S.uHas.value=s;S.tC.value=rb.texture;
  const L=this.L.material.uniforms,sh=o.fog.light.shadow,m=o.fog.light.castShadow&&sh.map;L.uHS.value=m?1:0;if(m){L.tSM.value=m.texture;L.uSM.value.copy(sh.matrix)}L.uCam.value.copy(this.cam.position);L.uPx.value.set(1/this.w,1/this.h);L.uF.value=this.f;L.uSun.value=o.sunI;L.uSunDir.value.copy(o.light);this.run(r,this.L,this.raw);
  const C=this.C.material.uniforms,A=this.A;C.t0.value=this.raw.textures[0];C.t1.value=this.raw.textures[1];C.h0.value=A[j].textures[0];C.h1.value=A[j].textures[1];this.run(r,this.C,A[i]);
  const X=this.X.material.uniforms;X.t0.value=A[i].textures[0];X.t1.value=A[i].textures[1];this.run(r,this.X,wb);
  S.tC.value=wb.texture;const H=this.H;this.T.material.uniforms.tH.value=H[j].texture;this.run(r,this.T,H[i]);
  const Y=this.Y.material.uniforms,dt=this.dt||0;Y.tC.value=H[i].texture;Y.tE.value=this.E[j].texture;Y.uK.value.set(1-Math.exp(-dt*2.2),1-Math.exp(-dt*.09));this.run(r,this.Y,this.E[i]);
  const Z=this.Z.material.uniforms;Z.tC.value=H[i].texture;Z.tE.value=this.E[i].texture;Z.uAsp.value=this.w/this.h;Z.uS.value.copy(o.sunP);Z.uSC.value.copy(o.sunC);Z.uFl.value=o.flare;this.dof=o.cut?o.dof:damp(this.dof,o.dof,3,dt||.05);Z.uDof.value=this.dof<.02?0:this.dof;Z.uFoc.value=o.focus;Z.uT.value+=dt;this.run(r,this.Z,this.renderToScreen?null:wb)}
 dispose(){for(const t of[this.raw,...this.A,...this.H,...this.E])t.dispose();for(const q of[this.L,this.C,this.X,this.T,this.Y,this.Z]){q.material.dispose();q.dispose()}}
}
