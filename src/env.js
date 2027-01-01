import*as THREE from'three';
import{clamp,lerp,smooth,damp}from'./util.js';import{GU,tmpC}from'./shared.js';import{Clouds,SKY}from'./clouds.js';
const C=h=>new THREE.Color(h),grey1=new THREE.Color(),amb=new THREE.Color(),nite=new THREE.Color('#1a1613');
// Soft shadows. High: percentage-closer soft shadows - find the blocker, then widen a 12-tap rotated disc with its distance. Medium: a fixed 5-tap disc.
const PCF0=THREE.ShaderChunk.shadowmap_pars_fragment;
export function softShadows(tier){const a=PCF0.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=PCF0.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',a);const N=tier>2?16:12;
 THREE.ShaderChunk.shadowmap_pars_fragment=PCF0.slice(0,a).replace('shadowCoord.z += shadowBias;',`shadowCoord.z += shadowBias;
  // tilt the comparison to follow the surface, so a wide filter never shades the surface it sits on
  vec3 sdx=dFdx(shadowCoord.xyz),sdy=dFdy(shadowCoord.xyz);float sdt=sdx.x*sdy.y-sdx.y*sdy.x;vec2 sgr=abs(sdt)<1e-14?vec2(0.):vec2(sdy.y*sdx.z-sdx.y*sdy.z,sdx.x*sdy.z-sdy.x*sdx.z)/sdt;sgr=clamp(sgr,-.6,.6);float srk=1./(1.+7.*length(sgr));`)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28319;
  ${tier>1?`float bs=0.,bc=0.;for(int i=0;i<6;i++){float f=float(i),q=an+f*2.39996;vec2 o=vec2(cos(q),sin(q))*sqrt((f+.2)/6.)*.8*srk*shadowRadius;float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+o));if(z<shadowCoord.z+dot(sgr,o)){bs+=z;bc+=1.;}}
  if(bc<.5)shadow=1.;else{float pen=clamp((shadowCoord.z-bs/bc)*419.*.05,.035,max(.05,1.3*srk))*shadowRadius;shadow=0.;for(int i=0;i<${N};i++){float f=float(i),q=an+f*2.39996;vec2 o=vec2(cos(q),sin(q))*sqrt((f+.5)/${N}.)*pen;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+o,shadowCoord.z+dot(sgr,o));}shadow/=${N}.;}`
  :`shadow=0.;for(int i=0;i<5;i++){float f=float(i),q=an+f*2.39996;vec2 o=vec2(cos(q),sin(q))*sqrt((f+.5)/5.)*.11*max(srk,.3)*shadowRadius;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+o,shadowCoord.z+dot(sgr,o));}shadow*=.2;`}
 `+PCF0.slice(b)}
//        sun elevation deg, zenith, horizon, sunlight, sun intensity
const KEY=[[-18,C('#03050b'),C('#0a0f1c'),C('#8fa8d8'),.16],[-9,C('#0a1330'),C('#1f2639'),C('#8fa8d8'),.14],[-4,C('#1d3154'),C('#7f6459'),C('#ff9a5a'),.05],[1,C('#2a4f8c'),C('#f0a06a'),C('#ff9248'),.9],[8,C('#2f69ae'),C('#e8c290'),C('#ffb870'),3.6],[22,C('#2263b0'),C('#b3cbdc'),C('#ffe9c8'),4.9],[60,C('#1a57a8'),C('#9dc0de'),C('#fff4e2'),5.4]];
export class Env{
 constructor(renderer,scene,def,q){
  this.r=renderer;this.scene=scene;this.def=def;this.q=q;this.t=0;this.pm=new THREE.PMREMGenerator(renderer);
  const u=this.u={uSun:{value:new THREE.Vector3(0,1,0)},uZen:{value:C('#fff')},uHor:{value:C('#fff')},uSunC:{value:C('#fff')},uFog:{value:C('#fff')},uCloud:{value:.2},uDark:{value:0},uNight:{value:0},uT:{value:0},uDisc:{value:1},uGround:{value:C('#555')},uEnv:{value:0},uFlash:{value:0},uHaze:{value:0},tNz:GU.tNz};if(q.clouds){this.cl=new Clouds(renderer,q.clouds,q.csteps,u);Object.assign(u,this.cl.out)}
  const mat=new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`varying vec3 vD;uniform vec3 uSun,uZen,uHor,uSunC,uFog,uGround;uniform float uCloud,uDark,uNight,uT,uDisc,uEnv,uFlash,uHaze;uniform highp sampler2D tNz;${q.clouds?SKY:''}
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tNz,(i+f+.5)/256.,0.).r;}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p*1.04+vec2(7.3,3.1);a*=.5;}return s;}
  void main(){vec3 d=normalize(vD);float y=max(d.y,0.);float sd=max(dot(d,uSun),0.);
   vec3 c=mix(uHor,uZen,pow(y,.46));
   c+=uSunC*(pow(sd,7.)*.16+pow(sd,60.)*.35)*uDisc*(1.-uCloud*.8);
   if(uNight>.01){vec2 g=floor(d.xz/(d.y+.35)*330.);float s=step(.9982,h(g));c+=s*h(g+3.)*uNight*(1.-uCloud)*smoothstep(.02,.3,y)*.8;}
   c+=uSunC*smoothstep(.99965,.99985,sd)*60.*uDisc*(1.-uCloud*.96);
   ${q.clouds?`vec2 p=d.xz/(y+.13);float w=uT*.006;float ci=smoothstep(.45,.85,fb(vec2(p.x*.5+p.y*.18,p.y*1.7)+w*.5+4.))*.30*(1.-uCloud)*smoothstep(.05,.3,d.y);c=mix(c,uHor*.55+uSunC*.5*(1.-uNight*.92),ci);vec4 k=clouds(d);c=c*k.a+k.rgb;float den=1.-k.a;`:`vec2 p=d.xz/(y+.13);float w=uT*.006;float a=fb(p*.85+w),b=fb(p*2.3-w*1.6+a);float m=a*.68+b*.36;
   float cov=mix(.63,.14,uCloud);float den=smoothstep(cov,cov+.2+.12*uCloud,m)*smoothstep(-.01,.11,d.y);
   float l=fb((p-uSun.xz*.35)*.85+w)*.68+b*.36;float lit=clamp(.66+(m-l)*3.4-smoothstep(cov,cov+.55,m)*.35,0.,1.);float ci=smoothstep(.45,.85,fb(vec2(p.x*.5+p.y*.18,p.y*1.7)+w*.5+4.))*.34*(1.-uCloud)*smoothstep(.05,.3,d.y);
   float lum=dot(uHor,vec3(.33))*.72+dot(uZen,vec3(.33))*.4;vec3 dk=mix(vec3(lum)*vec3(.72,.78,.86),vec3(lum)*vec3(.4,.44,.5),uDark),lt=mix(uHor*.5+uSunC*.78*(1.-uNight*.92),vec3(lum)*1.12,smoothstep(.55,1.,uCloud));
   vec3 cl=mix(dk,lt,lit*(1.-.45*uDark));cl+=uSunC*pow(sd,14.)*.4*uDisc*(1.-den)*(1.-uCloud);c=mix(c,uHor*.55+uSunC*.5*(1.-uNight*.92),ci);c=mix(c,cl,den*.96);`}
   c+=vec3(.75,.85,1.)*uFlash*(.35+den*.9);
   c=mix(c,uFog,smoothstep(.16+uHaze*.9,-.01,d.y)*(.72+.28*uHaze));c=mix(c,uFog,uHaze*.85);
   if(uEnv>.5){float g=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(g)*vec3(1.04,1.,.95),.5);c=mix(c,uGround,smoothstep(.01,-.06,d.y));}else c=mix(c,uFog,smoothstep(.004,-.012,d.y));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(50,40,24),mat);this.sky.frustumCulled=false;this.sky.renderOrder=-1000;scene.add(this.sky);
  this.envScene=new THREE.Scene();mat.uniforms={};const m2=mat.clone();mat.uniforms=u;m2.uniforms={...u,uEnv:{value:1}};this.envScene.add(new THREE.Mesh(this.sky.geometry,m2));
  // reflected surroundings: a skyline band in the city, and lamp strips at night
  this.band=new THREE.MeshBasicMaterial({color:0x444444});this.lampM=new THREE.MeshBasicMaterial({color:0});
  if(def.city)for(let i=0;i<14;i++){const a=i/14*6.283,h=6+((i*7)%5)*3,b=new THREE.Mesh(new THREE.BoxGeometry(13,h,2),this.band);b.position.set(Math.cos(a)*34,h/2-1,Math.sin(a)*34);b.lookAt(0,h/2,0);this.envScene.add(b)}
  for(let i=0;i<10;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.4,.5,4),this.lampM);b.position.set(i%2?9:-9,9,(i-5)*7);this.envScene.add(b)}
  this.sun=new THREE.DirectionalLight(0xffffff,3);scene.add(this.sun,this.sun.target);this.hemi=new THREE.HemisphereLight(0xffffff,0x777777,.25);scene.add(this.hemi);
  if(q.shadow){this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(q.shadow,q.shadow);const R=this.R=q.shadow>=4096?78:q.shadow>=2048?64:44;Object.assign(s.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:420});s.bias=-.0005;s.normalBias=.05;s.radius=1/(2*R)}
  scene.fog=new THREE.FogExp2(0xffffff,.0004);this.rain();this.lastKey='';this.lastT=-9}
 rain(){const N=this.q.rain,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const o=new Float32Array(N*4);for(let i=0;i<N*4;i++)o[i]=Math.random();g.setAttribute('aO',new THREE.InstancedBufferAttribute(o,4));g.instanceCount=N;
  this.ru={uT:{value:0},uV:{value:new THREE.Vector3()},uP:{value:new THREE.Vector3()},uA:{value:0},uSnow:{value:0},uC:{value:C('#fff')},uFall:{value:0},uO:{value:new THREE.Vector3()},uG:{value:0}};
  this.drops=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.ru,transparent:true,depthWrite:false,vertexShader:`attribute vec4 aO;uniform float uT,uSnow,uFall;uniform vec3 uV,uP,uO;uniform float uG;varying vec2 vQ;varying float vF;void main(){vec3 B=vec3(26.,16.,26.);vec3 p=aO.xyz*B;p.y-=uFall*(.8+.4*aO.w);if(uSnow>.5){p.x+=sin(uT*.9+aO.w*40.)*.5;p.z+=cos(uT*.7+aO.w*60.)*.5;p+=uO*(.75+.5*aO.w);p.y+=sin(uT*2.1+aO.w*70.)*.45*uG;}
   p=mod(p-uP,B)-B*.5;vec3 vel=uSnow>.5?vec3(0.):(vec3(1.2,-15.,.4)-uV);vec3 w=p+uP;vec4 a=viewMatrix*vec4(w,1.);vQ=position.xy;
   if(uSnow>.5){vec3 tr=(viewMatrix*vec4((vec3(18.,-2.,7.6)*uG-uV*(1.-.25*uG))*(.012+.01*uG),0.)).xyz;a.xy+=vec2(position.x,position.y*2.-1.)*(.018+.02*aO.w)*(1.+.5*uG);a.xyz+=tr*(position.y-.5);}
   else{vec4 b=viewMatrix*vec4(w+vel*.021,1.);vec2 dir=normalize(b.xy/-b.z-a.xy/-a.z+1e-5);vec4 m=mix(a,b,position.y);m.xy+=vec2(-dir.y,dir.x)*position.x*.006*max(1.,-m.z*.24);a=m;}
   vF=smoothstep(.4,2.,length(p))*smoothstep(13.,8.,length(p.xz));gl_Position=projectionMatrix*a;}`,fragmentShader:`uniform float uA,uSnow;uniform vec3 uC;varying vec2 vQ;varying float vF;void main(){float e=uSnow>.5?smoothstep(1.,.3,length(vec2(vQ.x,vQ.y*2.-1.))):(1.-abs(vQ.x))*.62;gl_FragColor=vec4(uC,e*uA*vF);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));this.drops.frustumCulled=false;this.drops.renderOrder=50;this.scene.add(this.drops)}
 update(dt,cond,cam,focus,vel,force){
  this.t+=dt;const u=this.u,c=cond.cur,s=cond.sun(),el=s.el*57.3;let i=1;while(i<KEY.length-1&&KEY[i][0]<el)i++;const a=KEY[i-1],b=KEY[i],t=clamp((el-a[0])/(b[0]-a[0]),0,1);
  const zen=u.uZen.value.copy(a[1]).lerp(b[1],t),hor=u.uHor.value.copy(a[2]).lerp(b[2],t),sc=u.uSunC.value.copy(a[3]).lerp(b[3],t);let I=lerp(a[4],b[4],t);const night=this.night=smooth(2,-7,el),day=1-night;
  const over=smooth(.45,1,c.cloud),dark=clamp(c.rain*.75+c.storm*.35+c.gale*.42,0,1);const lum=(hor.r+hor.g+hor.b)/3;const grey=lum*lerp(.92,.42,dark);const G=grey1.setRGB(grey*.94,grey*.98,grey*1.04);hor.lerp(G,over*.92);zen.lerp(tmpC().copy(G).multiplyScalar(.8),over*.9);
  if(this.def.city&&night>0){hor.r+=.05*night;hor.g+=.036*night;hor.b+=.03*night}
  const moon=el<-3;u.uSun.value.set(s.x,s.y,s.z).normalize();const L=this.L=(this.L||new THREE.Vector3()).copy(u.uSun.value);if(moon)L.set(-.4,.72,.5).normalize();else if(L.y<.06){L.y=.06;L.normalize()}
  this.sun.color.copy(sc);const fogDim=1-.8*c.fog;this.sun.intensity=I*(1-.93*over)*fogDim*(1-.2*c.cloud)+cond.flash*3;u.uDisc.value=(el<-1.5?0:1)*(1-c.fog*.9);
  u.uCloud.value=c.cloud;u.uDark.value=dark;u.uNight.value=night;u.uT.value=this.t+cond.clock*400;u.uFlash.value=cond.flash;u.uHaze.value=smooth(.12,1,c.fog)*.95+c.snow*.25;
  const fog=u.uFog.value.copy(hor);if(!over)fog.lerp(zen,.12);fog.multiplyScalar(lerp(1,.94,c.fog));if(cond.flash>.01)fog.addScalar(cond.flash*.12);this.scene.fog.color.copy(fog);
  this.scene.fog.density=.00026+.00018*c.cloud+.0005*smooth(14,1,el)*day*(1-c.cloud)+c.rain*.0009+c.storm*.0007+Math.pow(c.fog,2)*(this.q.post?.0068:.0095)+c.snow*.0042+c.gale*(.0045+.0035*cond.gust);
  u.uGround.value.copy(hor).multiplyScalar(.34+cond.snowD*.4);this.band.color.copy(hor).multiplyScalar(.42).lerp(nite,night*.6);const lit=this.lamps=this.def.city||this.def.pits?smooth(4,-3,el)+dark*.25*this.def.city:smooth(2,-5,el)*.0;this.lampM.color.setRGB(9*lit,7.4*lit,5.2*lit);
  this.hemi.intensity=.3*day+.45*night;this.hemi.color.copy(hor).lerp(amb.setRGB(lum,lum*.97,lum*.92),.6).addScalar(.06);this.hemi.groundColor.copy(this.hemi.color).multiplyScalar(.5);
  if(focus){const ff=this.R?this.R*.62:0,fy=focus.yaw||0;focus={x:focus.x+Math.sin(fy)*ff,y:focus.y,z:focus.z+Math.cos(fy)*ff};const step=this.R?this.R*2/this.q.shadow:1;const D=L;const cx=Math.round(focus.x/step/8)*step*8,cz=Math.round(focus.z/step/8)*step*8;this.sun.target.position.set(cx,focus.y,cz);GU.uShC.value.set(cx,cz,this.R||.01);this.sun.position.set(cx+D.x*200,focus.y+D.y*200,cz+D.z*200)}
  this.sky.position.copy(cam.position);
  const r=this.ru,am=Math.max(c.rain,c.snow);this.drops.visible=am>.03&&!this.covered;if(this.drops.visible){const sn=c.snow>c.rain;r.uSnow.value=sn?1:0;r.uT.value=this.t;r.uFall.value=(r.uFall.value+dt*(sn?1.5+2*c.gale:15))%16e3;r.uG.value=c.gale;const gw=c.gale*cond.gust*dt*17;r.uO.value.x+=gw*.92;r.uO.value.z+=gw*.39;r.uA.value=Math.min(1,am*1.5)*(sn?.95:.8);r.uC.value.copy(hor).multiplyScalar(sn?1.3+.55*c.gale:1.55).addScalar(sn?.06+.14*night:.1+.2*night);r.uP.value.copy(cam.position);r.uV.value.copy(vel);this.drops.geometry.instanceCount=Math.floor(this.q.rain*Math.min(1,.25+am*.8))}
  if(this.cl){const sd=(this.cs||(this.cs=new THREE.Color())).copy(sc).multiplyScalar(lerp(1,.045,night)*(1-.72*over)*smooth(-7,4,el)+.03*night),am=(this.ca||(this.ca=new THREE.Color())).copy(zen).lerp(hor,.55).multiplyScalar(lerp(.92,.6,dark)),lw=(this.cw||(this.cw=new THREE.Color())).copy(hor).multiplyScalar(lerp(.52,.34,dark));if(this.lamps)lw.r+=.012*night,lw.g+=.009*night,lw.b+=.006*night;this.cl.update(lerp(.36,.95,c.cloud),sd,am,lw,this.t+cond.clock*400,force||!this.cinit);this.cinit=1}
  const key=[el.toFixed(0),c.cloud.toFixed(1),dark.toFixed(1),c.fog.toFixed(1),cond.snowD.toFixed(1)].join();
  if(force||(key!==this.lastKey&&this.t-this.lastT>1.2)){this.lastKey=key;this.lastT=this.t;const old=this.rt;const tm=this.r.toneMapping;this.r.toneMapping=THREE.NoToneMapping;this.rt=this.pm.fromScene(this.envScene,0,.1,120);this.r.toneMapping=tm;this.scene.environment=this.rt.texture;old?.dispose()}
  this.scene.environmentIntensity=lerp(1.12,.95,dark)*(this.def.city?1.28:1)}
}
