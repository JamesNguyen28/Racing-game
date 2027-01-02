import*as THREE from'three';
// ---- procedural noise, baked once into a 256x256 lattice. One filtered fetch replaces four hashes.
const NZ=256,nz=new Uint8Array(NZ*NZ);{let s=1337;for(let i=0;i<nz.length;i++){s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;nz[i]=((t^(t>>>14))>>>0)>>>24}}
export const noiseTex=new THREE.DataTexture(nz,NZ,NZ,THREE.RedFormat,THREE.UnsignedByteType);noiseTex.wrapS=noiseTex.wrapT=THREE.RepeatWrapping;noiseTex.magFilter=noiseTex.minFilter=THREE.LinearFilter;noiseTex.unpackAlignment=1;noiseTex.needsUpdate=true;
const white=new THREE.DataTexture(new Uint8Array([255,255,0,0]),1,1);white.needsUpdate=true;
// uniforms every world shader reads
export const GU={tNz:{value:noiseTex},uWater:{value:0},uSnow:{value:0},uGale:{value:0},uDry:{value:0},uLamp:{value:0},uT:{value:0},uRain:{value:0},uNight:{value:0},uSun:{value:1},uSunDir:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color()},tRefl:{value:null},uRefl:{value:0},uRM:{value:new THREE.Matrix4()},
 tBk:{value:white},uBk:{value:new THREE.Vector4(0,0,1e-6,1e-6)},uShC:{value:new THREE.Vector3(0,0,1)}};
export const N2=`uniform highp sampler2D tNz;
float sqX(float x){return x*x;}
float hX(vec2 p){p=fract(p*vec2(.3183,.3678)+.1);p*=17.;return fract(p.x*p.y*(p.x+p.y));}
float nX(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tNz,(i+f+.5)/256.,0.).r;}\n`;
// Baked light: r sun reaching the ground, g open sky, b street-lamp light, a ground height
export const BK=`uniform highp sampler2D tBk;uniform vec4 uBk;uniform vec3 uShC;
vec4 bkAt(vec3 p){return textureLod(tBk,(p.xz-uBk.xy)*uBk.zw,0.);}
float bkUp(vec4 b,vec3 p,float h){return clamp((p.y-b.a)/h,0.,1.);}
float bkFar(vec3 p){return smoothstep(.8,1.,length(p.xz-uShC.xy)/uShC.z);}\n`;
export const BK_APPLY=`{float hg=bkUp(bkv,vWP,15.),sk=mix(bkv.g,1.,hg);reflectedLight.indirectDiffuse*=sk;reflectedLight.indirectSpecular*=mix(1.,sk,.75);float sv=mix(1.,mix(bkv.r,1.,hg),bkFar(vWP));reflectedLight.directDiffuse*=sv;reflectedLight.directSpecular*=sv;}\n`;
// round-robin scratch objects for per-frame maths, so the hot path allocates nothing
const pool=(f,n)=>{const a=Array.from({length:n},f);let i=0;return()=>a[i=(i+1)%n]};
export const tmpV=pool(()=>new THREE.Vector3(),32),tmpC=pool(()=>new THREE.Color(),16);
// nitro colours by stage: 1 blue, 2 cyan, 3 amber, 4 (perfect) violet. Flames, light on the road, speed effects and the bar in style.css all follow these
export const TONE=[[.10,.42,1],[.10,.42,1],[.02,.90,1],[1,.58,.07],[.66,.24,1]];
