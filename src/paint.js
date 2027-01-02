import*as THREE from'three';
import{damp,smooth}from'./util.js';
// Gloss lacquer and rain on bodywork. Drops live in the car's own space, so they stay put on the panels: beads that swell and vanish, and runs that
// trickle down the flanks when the car is slow and stream towards the tail when it is fast.
export const W={uWet:{value:0},uWT:{value:0},uWF:{value:new THREE.Vector2()},uWK:{value:0},uCI:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix3()}};
const HEAD=`uniform float uWet,uWT,uWK;uniform vec2 uWF;uniform mat3 uCW;varying vec3 vCP;
vec3 wh3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
// beads: xy slope, z cover
vec3 bead(vec2 q,float c,float px,float den){vec2 g=q/c,id=floor(g),f=fract(g)-.5;vec3 r=wh3(id+c*977.);float l=fract(r.z*7.3+uWT*(.03+.05*r.x)),R=mix(.13,.34,r.y*r.y)*smoothstep(0.,.35,l)*smoothstep(1.,.93,l)*step(r.x,den);if(R<.02)return vec3(0.);vec2 o=(fract(r.yz*13.7)-.5)*(1.-2.*R)*.9,d=(f-o)/R;float e=length(d),m=(1.-smoothstep(.72,1.,e))*(1.-smoothstep(.28,.7,px/c));return vec3(d*e*m,m);}
// runs: q.x across, q.y downstream
vec3 run(vec2 q,float w,float len,float ph,float px,float den){float i=floor(q.x/w);vec3 r=wh3(vec2(i,w*311.));float y=q.y/len-ph*(.55+.9*r.x)+r.y*17.,j=floor(y),t=fract(y);vec3 s=wh3(vec2(i+71.,j));float on=step(s.x,den);float x=(fract(q.x/w)-.5-(s.y-.5)*.5-.10*sin(q.y*41.+r.z*6.3)),wd=mix(.035,.20,smoothstep(.1,.86,t))*smoothstep(.97,.88,t);if(wd<.01)return vec3(0.);float d=x/wd,br=.45+.55*smoothstep(.2,.6,sin(q.y*210.+s.z*9.)*.5+.5+t*.6),m=(1.-smoothstep(.6,1.,abs(d)))*on*br*(1.-smoothstep(.2,.6,px/w));return vec3(d*m,(t>.84?(t-.9)*9.:0.)*m,m);}
vec4 wetAt(vec3 p,vec3 n,float px){vec3 a=abs(n);float den=.30+.62*uWet;vec2 q;vec3 s;if(a.y>.62){q=p.xz;s=run(vec2(p.x,-p.z),.055,.50,uWF.y,px,den*.75*uWK);}else if(a.x>a.z){q=p.zy;vec3 u=run(vec2(p.z,-p.y),.05,.34,uWF.x,px,den*.6*(1.-uWK)),v=run(vec2(p.y,-p.z),.05,.50,uWF.y,px,den*.75*uWK);s=vec3(u.x-v.y,-u.y+v.x,max(u.z,v.z));}else{q=p.xy;s=run(vec2(p.x,-p.y),.05,.34,uWF.x,px,den*.6);s.y=-s.y;}if(a.y>.62)s.y=-s.y;
 vec3 b=bead(q,.052,px,den*.8)+bead(q+3.1,.027,px,den)*.9+bead(q+7.7,.014,px,den)*.8;vec2 g=mix(b.xy,s.xy*1.1,step(.05,s.z));float m=min(1.,max(b.z,s.z));return a.y>.62?vec4(g.x,0.,g.y,m):a.x>a.z?vec4(0.,g.y,g.x,m):vec4(g.x,g.y,0.,m);}
`;
// Low and Medium graphics: one wide layer of drops and one of runs, sized for a small, coarse picture and a fraction of the work
const LITE=HEAD.replace('smoothstep(.28,.7,px/c)','smoothstep(.45,1.1,px/c)').replace('smoothstep(.2,.6,px/w)','smoothstep(.4,1.,px/w)').replace(/vec4 wetAt[\s\S]*$/,`vec4 wetAt(vec3 p,vec3 n,float px){vec3 a=abs(n);float den=.34+.6*uWet,up=step(.62,a.y),sd=step(a.z,a.x);vec2 q=up>.5?p.xz:sd>.5?p.zy:p.xy;vec3 s=up>.5?run(vec2(p.x,-p.z),.085,.62,uWF.y,px,den*.8*uWK):run(vec2(q.x,-p.y),.08,.42,uWF.x,px,den*.65);s.y=-s.y;
 vec3 b=bead(q,.10,px,den);vec2 g=mix(b.xy,s.xy*1.1,step(.05,s.z));float m=min(1.,max(b.z,s.z));return up>.5?vec4(g.x,0.,g.y,m):sd>.5?vec4(0.,g.y,g.x,m):vec4(g.x,g.y,0.,m);}
`);
function patch(m,{lacquer,wet,lite}){if(m._wl)return m;m._wl=1;const f=m.onBeforeCompile,ck=m.customProgramCacheKey;m.onBeforeCompile=(s,r)=>{f?.call(m,s,r);
  // if the lighting ever comes out invalid, show the plain colour, never a black panel
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','if(any(equal(floatBitsToUint(outgoingLight)&uvec3(0x7f800000u),uvec3(0x7f800000u))))outgoingLight=diffuseColor.rgb*.5;\n#include <opaque_fragment>');
  if(lacquer)s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',THREE.ShaderChunk.lights_physical_fragment.replace('material.clearcoatF0 = vec3( 0.04 );','material.clearcoatF0 = vec3( 0.12 );'));
  if(wet){Object.assign(s.uniforms,W);s.vertexShader='uniform mat4 uCI;varying vec3 vCP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvCP=(uCI*modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=(lite?LITE:HEAD)+s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
   {float px=max(length(dFdx(vCP)),length(dFdy(vCP)));if(uWet>.01&&px<.05){mat3 cv=mat3(viewMatrix)*uCW;vec3 cn=normalize(nonPerturbedNormal*cv);vec4 wt=wetAt(vCP,cn,px);vec3 dn=cv*wt.xyz;normal=normalize(normal+dn*.85);
    #ifdef USE_CLEARCOAT
    clearcoatNormal=normalize(clearcoatNormal+dn*.95);
    #endif
    float rim=dot(wt.xyz,wt.xyz);roughnessFactor=mix(roughnessFactor,.06,wt.w);diffuseColor.rgb=diffuseColor.rgb*(1.-.45*wt.w*smoothstep(.15,.7,rim))+wt.w*vec3(.030,.033,.037)*(1.-rim);${lite?'{float up=(uCW*wt.xyz).y+.35*wt.x;diffuseColor.rgb+=wt.w*(vec3(.05,.055,.062)+vec3(.52,.56,.62)*smoothstep(.12,.75,up));diffuseColor.rgb*=1.-.4*wt.w*smoothstep(.2,.8,-up);}':''}${m.transparent?'diffuseColor.a=max(diffuseColor.a,wt.w*.62);':''}}}`)}};
 m.customProgramCacheKey=()=>'wl'+(lacquer?1:0)+(wet?(m.transparent?2:1)+(lite?'l':''):0)+(ck?ck.call(m):'');m.needsUpdate=true;return m}
// Gives a freshly built vehicle its lacquer and rain. Panels inside the cabin stay dry, so a material shared with the interior is split in two.
export function lacquer(o,rain,lite){const inn=m=>{for(let p=m;p&&p!==o.root;p=p.parent)if(p.name==='Interior'||p===o.cockpit||p===o.driver)return true;return false},dry=new Set(),L=[];o.root.traverse(m=>{if(!m.isMesh||m.material.isShaderMaterial||m.material.isMeshBasicMaterial)return;if(inn(m))dry.add(m.material);else L.push(m)});
 const P=new Set([o.paint]),twin=new Map(),ok=m=>P.has(m.material)||o.live?.includes(m.material)||/Carbon|Gloss|Glass|Lens|Accent|Suit|Visor|Trim/.test(m.userData.part||'')||o.glass?.includes(m);
 for(const m of L){const a=m.material,phys=a.isMeshPhysicalMaterial&&a.clearcoat>.5;if(!ok(m)){if(phys)patch(a,{lacquer:true});continue}let t=twin.get(a);if(!t){t=a;if(rain&&dry.has(a)){t=a.clone();t.onBeforeCompile=a.onBeforeCompile;t.customProgramCacheKey=a.customProgramCacheKey;if(o.live?.includes(a))o.live.push(t)}patch(t,{lacquer:phys,wet:rain,lite});twin.set(a,t)}m.material=t}}
// once a frame: how wet the car is and which way the water runs
export function soak(me,car,C,dt,cover,menu){const r=cover?0:C.cur.rain,v=menu?0:car.speed||0,t=r>.03?Math.min(1,.45+r*.75):0;W.uWet.value=damp(W.uWet.value,t,t>W.uWet.value?.9:.05+v*.004,dt);if(menu)W.uWet.value=t;W.uWT.value=(W.uWT.value+dt)%2000;W.uWK.value=damp(W.uWK.value,smooth(7,26,v),2,dt);W.uWF.value.x+=dt*.16;W.uWF.value.y+=dt*(.1+Math.min(v,70)*.034);me.body.updateWorldMatrix(true,false);W.uCI.value.copy(me.body.matrixWorld).invert();W.uCW.value.setFromMatrix4(me.body.matrixWorld)}
