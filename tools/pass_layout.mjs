// Invented mountain road "Đèo Mây": rounded polygon, smoothed, with heights along the lap and a terrain grid shaped around it.
// usage: node tools/pass_layout.mjs   -> src/data/pass.json
import{writeFileSync}from'fs';
// x, z, corner radius, name
const V=[[-60,0,0],[300,4,46,'Village'],[372,-96,52],[300,-196,40,'Tea House'],[404,-292,44],[330,-392,48,'Pines'],[372,-505,52,'Lookout'],[210,-560,70],[90,-500,60,'Summit'],[-40,-556,60],
 // switchbacks down the face: each pair of corners is one hairpin
 [-262,-520,21,'Hairpin One'],[-256,-470,21],[-110,-452,90],[70,-458,19,'Hairpin Two'],[64,-408,19],[-60,-372,90],[-150,-392,80],[-276,-370,22,'Hairpin Three'],[-272,-316,22],[-130,-296,80],[-20,-330,70],[96,-312,20,'Hairpin Four'],[92,-262,20],[-40,-222,90],[-160,-246,90],[-290,-222,23,'Hairpin Five'],[-284,-166,23],[-150,-150,80],[-30,-184,70],[88,-166,20,'Hairpin Six'],[82,-116,20],[-60,-84,80],[-180,-104,80],[-330,-70,38,'Last Drop'],[-300,2,38]];
const P=[],nm=[],m=V.length;
for(let i=0;i<m;i++){const[x,z,r,n]=V[i],a=V[(i+m-1)%m],b=V[(i+1)%m];if(!r){P.push([x,z]);continue}
 let ux=a[0]-x,uz=a[1]-z,vx=b[0]-x,vz=b[1]-z;const lu=Math.hypot(ux,uz),lv=Math.hypot(vx,vz);ux/=lu;uz/=lu;vx/=lv;vz/=lv;const th=Math.acos(Math.max(-1,Math.min(1,ux*vx+uz*vz))),t=Math.min(r/Math.tan(th/2),lu*.49,lv*.49),R=t*Math.tan(th/2);
 const bx=ux+vx,bz=uz+vz,bl=Math.hypot(bx,bz),d=R/Math.sin(th/2),cx=x+bx/bl*d,cz=z+bz/bl*d,a0=Math.atan2(z+uz*t-cz,x+ux*t-cx);let da=Math.atan2(z+vz*t-cz,x+vx*t-cx)-a0;da=Math.atan2(Math.sin(da),Math.cos(da));const k=Math.max(3,Math.ceil(Math.abs(da)*R/2));for(let q=0;q<=k;q++){P.push([cx+Math.cos(a0+da*q/k)*R,cz+Math.sin(a0+da*q/k)*R]);if(q===k>>1&&n)nm.push([n,P.length-1])}}
const resample=(P,ds)=>{const L=[0];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];L.push(L[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const T=L.at(-1),n=Math.round(T/ds),o=[];let j=0;for(let i=0;i<n;i++){const s=i/n*T;while(L[j+1]<s)j++;const f=(s-L[j])/(L[j+1]-L[j]||1),a=P[j],b=P[(j+1)%P.length];o.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}return[o,L,T]};
let[Q,L0,T0]=resample(P,2);const blur=(A,r,p)=>{const n=A.length;for(let q=0;q<p;q++)A=A.map((_,i)=>{const s=A[0].map(()=>0);for(let j=-r;j<=r;j++){const v=A[(i+j+n)%n];v.forEach((w,k)=>s[k]+=w)}return s.map(w=>w/(2*r+1))});return A};
Q=blur(Q,3,3);const[R,,T]=resample(Q,4),n=R.length,at=f=>f*n,ss=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const corners=nm.map(([k,i])=>[+(L0[i]/T0).toFixed(4),k]),f=k=>corners.find(c=>c[1]===k)[0];
// heights: level through the village, up to the summit, down the face
const top=f('Summit'),up0=.05,dn1=.975,H0=62,H1=172;let Y=R.map((_,i)=>{const t=i/n;return[t<up0||t>dn1?H0:t<top?H0+(H1-H0)*(t-up0)/(top-up0):H1-(H1-H0)*(t-top-.03>0?(t-top-.03)/(dn1-top-.03):0)]});Y=blur(Y,14,3).map(v=>v[0]);
const w=R.map((_,i)=>{const s=i/n;return s<.07||s>.965?62:55});
// terrain
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)},ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=ss(x-i),b=ss(y-j);return(hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b},fb=(x,y)=>{let s=0,a=.5;for(let o=0;o<4;o++){s+=a*ns(x,y);x*=2.1;y*=2.1;a*=.5}return s};
const c=20,x0=-1160,z0=-1420,nx=122,nz=122,h=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*c,z=z0+j*c;let W=0,S=0,D=1e9;for(let q=0;q<n;q+=2){const d=Math.hypot(R[q][0]-x,R[q][1]-z),k=1/(d*d*d+400);W+=k;S+=k*Y[q];D=Math.min(D,d)}
 const u=-(z+280)/560,rg=1-Math.abs(fb(x*.0032+7,z*.0032)*2-1);let b=118+u*118+(rg-.55)*150*ss((D-30)/260)+(fb(x*.012,z*.012)-.5)*26;b+=ss((-z-600)/500)*170*rg;b-=ss((z-30)/420)*110+ss((Math.abs(x-30)-420)/500)*60;const t=ss((D-14)/170);h.push(Math.round((S/W*(1-t)+b*t)*10))}
const d={name:'pass',len:+T.toFixed(1),n,p:R.flatMap(([x,z],i)=>[Math.round(x*100),Math.round(z*100),Math.round(Y[i]*100)]),w,corners,terrain:{x:x0,z:z0,c,nx,nz,h},b:[],st:[]};
let mr=1e9,mg=0,cl=1e9;for(let i=0;i<n;i++){const a=R[(i+n-1)%n],b=R[i],e=R[(i+1)%n];const A=Math.atan2(b[0]-a[0],b[1]-a[1]),B=Math.atan2(e[0]-b[0],e[1]-b[1]);const k=Math.abs(Math.atan2(Math.sin(B-A),Math.cos(B-A)))/4;mr=Math.min(mr,1/k);mg=Math.max(mg,Math.abs(Y[(i+1)%n]-Y[i])/4);for(let j=0;j<n;j++){let g=Math.abs(i-j);g=Math.min(g,n-g);if(g>25)cl=Math.min(cl,Math.hypot(R[i][0]-R[j][0],R[i][1]-R[j][1]))}}
console.log('len',T|0,'n',n,'min radius',mr.toFixed(1),'max grade',(mg*100).toFixed(1)+'%','closest rows',cl.toFixed(1),'low/high terrain',Math.min(...h)/10,Math.max(...h)/10,corners.length,'corners');
writeFileSync(new URL('../src/data/pass.json',import.meta.url),JSON.stringify(d));
const px=R.map(r=>r.map(v=>v.toFixed(0)).join(',')).join(' ');writeFileSync('/tmp/pass.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-400 -620 860 680" width="860" height="680"><rect x="-400" y="-620" width="860" height="680" fill="#fff"/><polygon points="${px}" fill="none" stroke="#222" stroke-width="11"/><circle cx="${R[0][0]}" cy="${R[0][1]}" r="9" fill="red"/></svg>`);
