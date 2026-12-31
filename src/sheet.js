import*as THREE from'three';
import{canvas,facadeCanvas,crowdCanvas}from'./textures.js';
// Trim sheet: every building, ledge, wall, rail and stand shares one 512x4096 set of colour, normal and roughness maps.
// Rows tile sideways. 0-5 are facades (512 px, four floors each); 6 plaster, 7 metal, 8 crowd (256 px).
export const ROW={riviera:0,terrace:1,glass:2,tube:3,farm:4,pit:5,plaster:6,metal:7,crowd:8};
let S;export function sheet(){if(S)return S;const W=512,H=4096,C=new Uint8Array(W*H*4),N=new Uint8Array(W*H*4),hg=new Float32Array(W*H);let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const row=(k,h)=>k<6?k*512:3072+(k-6)*256;
 const fill=(k,h,col,gls,rough,metal)=>{const y0=row(k);for(let y=0;y<h;y++)for(let x=0;x<W;x++){const s=(y*W+x)*4,i=((y0+h-1-y)*W+x),g=gls?gls[s]/255:0,l=(col[s]*.3+col[s+1]*.59+col[s+2]*.11)/255;C[i*4]=col[s];C[i*4+1]=col[s+1];C[i*4+2]=col[s+2];C[i*4+3]=g*255;hg[i]=g>.5?.05:.35+l*.6+(rnd()-.5)*.03;N[i*4+2]=255*(g>.5?.06:rough(l));N[i*4+3]=255*(g>.5?1:.55+.45*l)}};
 for(const k of['riviera','terrace','glass','tube','farm','pit']){const{c,g}=facadeCanvas(k);fill(ROW[k],512,c.getContext('2d').getImageData(0,0,512,512).data,g.getContext('2d').getImageData(0,0,512,512).data,l=>.7+.22*(1-l)+.06*rnd())}
 {const[c,x]=canvas(512,256);x.fillStyle='#ebebeb';x.fillRect(0,0,512,256);for(let i=0;i<5200;i++){const v=175+rnd()*80|0;x.fillStyle=`rgba(${v},${v},${v},.12)`;const a=2+rnd()*26,b=1+rnd()*5;x.fillRect(rnd()*540-14,rnd()*256,a,b)}for(let i=0;i<18;i++){x.strokeStyle='rgba(70,66,60,.05)';x.lineWidth=3+rnd()*12;x.beginPath();const X=rnd()*512;x.moveTo(X,0);x.lineTo(X+(rnd()-.5)*8,60+rnd()*196);x.stroke()}x.fillStyle='rgba(0,0,0,.2)';x.fillRect(0,254,512,2);x.fillRect(255,0,2,256);fill(6,256,x.getImageData(0,0,512,256).data,null,l=>.74+.2*(1-l)+.05*rnd())}
 {const[c,x]=canvas(512,256);x.fillStyle='#dcdfe1';x.fillRect(0,0,512,256);for(let i=0;i<900;i++){x.fillStyle=`rgba(${rnd()<.5?90:255},${rnd()<.5?95:255},100,.07)`;x.fillRect(rnd()*512,rnd()*256,20+rnd()*120,1+rnd()*2)}for(let i=0;i<60;i++){x.fillStyle=`rgba(110,72,44,${.05+rnd()*.16})`;x.beginPath();x.ellipse(rnd()*512,rnd()*256,2+rnd()*16,2+rnd()*7,0,0,7);x.fill()}fill(7,256,x.getImageData(0,0,512,256).data,null,l=>.26+.6*(1-l)+.05*rnd())}
 fill(8,256,crowdCanvas().getContext('2d').getImageData(0,0,512,256).data,null,()=>.95);
 // normals from the height field, wrapped inside each row
 for(let k=0;k<9;k++){const y0=row(k),h=k<6?512:256,a=k===2?2.2:k<6?3.4:k===8?2.4:1.5;for(let y=0;y<h;y++)for(let x=0;x<W;x++){const q=(u,v)=>hg[(y0+(v+h)%h)*W+(u+W)%W],dx=(q(x-1,y)-q(x+1,y))*a,dy=(q(x,y-1)-q(x,y+1))*a,l=Math.hypot(dx,dy,1),i=((y0+y)*W+x)*4;N[i]=(dx/l*.5+.5)*255;N[i+1]=(dy/l*.5+.5)*255}}
 const T=(d,srgb)=>{const t=new THREE.DataTexture(d,W,H);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;t.needsUpdate=true;return t};return S={c:T(C,true),n:T(N,false)}}
export const SHEET_FP=`uniform sampler2D tS,tSn;vec4 shN;float shR,shG;vec3 shW;
vec2 shUV(vec2 u,float r,vec2 dx,vec2 dy){float h=r<5.5?.125:.0625,o=r<5.5?r*.125:.75+(r-6.)*.0625;float f=fract(u.y),e=min(.45,max(abs(dx.y),abs(dy.y))*.75+.003);return vec2(u.x,o+clamp(f,e,1.-e)*h);}\n`;
export const SHEET_COL=`shR=floor(vColor.a*255.+.5);shW=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
 {vec2 u=vMapUv;if(shR>5.5&&shR<7.5){u=abs(shW.y)>.7?vWP.xz*.22:vec2(dot(vWP.xz,vec2(shW.z,-shW.x)),vWP.y)*.22;}vec2 dx=dFdx(u),dy=dFdy(u);float h=shR<5.5?.125:.0625;vec2 q=shUV(u,shR,dx,dy);dx.y*=h;dy.y*=h;vec4 c=textureGrad(tS,q,dx,dy);shN=textureGrad(tSn,q,dx,dy);shG=c.a;diffuseColor.rgb=c.rgb*mix(1.,shN.a,.45);
  if(shR<5.5){float gy=bkUp(bkv,vWP,1.)*(vWP.y-bkv.a),st=nX(vec2((vWP.x+vWP.z)*1.9,vWP.y*.16)),bl=nX(vWP.xz*.21+vWP.y*.13);diffuseColor.rgb*=mix(vec3(.74,.72,.69),vec3(1.05),smoothstep(.15,.75,st*.6+bl*.5));}
  diffuseColor.rgb*=1.-.2*smoothstep(.05,.6,uWater)*(1.-shG);if(shR<7.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.95)/max(vColor.rgb,vec3(.05)),uSnow*smoothstep(.55,.85,shW.y));}`;
