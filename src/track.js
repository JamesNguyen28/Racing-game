import{clamp,lerp,smooth}from'./util.js';
// Per-circuit character. runoff = metres from road edge to barrier on straights / extra outside corners.
export const TRACKS={
 monaco:{id:'monaco',title:'Monaco',sub:'Circuit de Monaco',place:'Monte Carlo',kind:'City',lat:43.73,city:true,runoff:.9,extra:1.2,laps:3,temps:[[14,24,18,10],7],desc:'3.3 km between the barriers. Climb to Casino, dive through the hairpin, flat through the tunnel.'},
 hanoi:{id:'hanoi',title:'Hà Nội',sub:'Hanoi Street Circuit',place:'Mỹ Đình, Nam Từ Liêm',kind:'City',lat:21.02,city:true,runoff:1.6,extra:3.5,laps:3,temps:[[24,32,26,17],7],desc:'5.6 km around Mỹ Đình. A 1.5 km flat-out blast into a hairpin, then fast esses home.'},
 lemans:{id:'lemans',title:'Le Mans',sub:'Circuit de la Sarthe',place:'Le Mans',kind:'Circuit',lat:47.94,city:false,runoff:7,extra:17,laps:1,temps:[[12,22,14,5],9],desc:'13.6 km of closed public road and permanent track. Top speed matters more here than anywhere.'},
 pass:{id:'pass',for:'drift',title:'Đèo Mây',sub:'Đèo Mây, the Cloud Pass',place:'Northern highlands',kind:'Mountain',lat:22.8,city:false,mt:true,night:21.5,runoff:1.1,extra:2.2,laps:3,temps:[[14,21,15,8],8],desc:'4.3 km of invented mountain road, made for drifting. Climb to the summit, then link six hairpins down through the lanterns.'},
 spa:{id:'spa',title:'Spa',sub:'Circuit de Spa-Francorchamps',place:'Stavelot, Ardennes',kind:'Circuit',lat:50.44,city:false,runoff:9,extra:19,laps:2,temps:[[10,19,11,2],8],desc:'7 km and 105 m of climb through the Ardennes forest. It can rain on half the lap.'},
 bay:{id:'bay',for:'arcade',look:'lemans',ext:'coast',title:'Vịnh Ngọc',sub:'Vịnh Ngọc, Jade Bay',place:'South coast',kind:'Coast',lat:12.2,city:false,warm:true,cell:11,runoff:3.5,extra:6,laps:3,temps:[[27,31,28,24],5],desc:'A wide seaside road of long, open bends under the palms. Hold one slide from entry to exit.'},
 neon:{id:'neon',for:'arcade',look:'hanoi',ext:'neon',title:'Sài Gòn Neon',sub:'Sài Gòn Neon',place:'District One',kind:'City',lat:10.8,city:true,warm:true,night:20.5,runoff:2.6,extra:5,laps:3,temps:[[29,30,28,27],6],desc:'City blocks after dark. Wide square corners and short straights, with a boost out of every junction.'},
 port:{id:'port',for:'drift',look:'hanoi',ext:'port',title:'Cảng Sóng',sub:'Cảng Sóng Container Port',place:'River docks',kind:'Port',lat:10.7,city:true,warm:true,cell:16,night:19.5,runoff:3.4,extra:5.5,laps:4,temps:[[29,30,28,27],6],desc:'Concrete docks between the container stacks. Every corner leads straight into the next, left and right.'},
 maple:{id:'maple',for:'drift',look:'pass',title:'Rừng Phong',sub:'Rừng Phong, the Maple Road',place:'Northern highlands',kind:'Mountain',lat:22.4,city:false,mt:true,season:'autumn',runoff:1.5,extra:2.8,laps:3,temps:[[15,22,16,9],8],desc:'A mountain road of medium bends in a steady rhythm. Swing from one slide to the next, up to the temple and down.'},
 bowl:{id:'bowl',for:'grip',look:'lemans',ext:'bowl',title:'Cyclone Bowl',sub:'Cyclone Bowl',place:'Speedway',kind:'Stadium',lat:35,city:false,bank:.10,cell:16,runoff:3,extra:7,laps:4,temps:[[16,28,18,8],9],desc:'Flat out round two banked ends, then a tight infield coil where Pivot earns its keep.'},
 alp:{id:'alp',for:'grip',look:'spa',ext:'alps',title:'Edelhorn',sub:'Edelhorn Alpine Ring',place:'High Alps',kind:'Alpine',lat:46.5,city:false,cell:15,runoff:3,extra:6,laps:3,temps:[[6,16,8,-3],8],desc:'Fast zigzags up an alpine valley to a tight hairpin under the peaks. Change direction without lifting.'},
 valdora:{id:'valdora',for:'sim',look:'lemans',title:'Valdora',sub:'Autodromo di Valdora',place:'Valdora hills',kind:'Circuit',lat:43.9,city:false,runoff:9,extra:20,laps:3,temps:[[14,27,17,7],9],desc:'A classic grand prix circuit: a long straight, heavy braking, fast sweepers and wide run-off.'},
 wald:{id:'wald',for:'sim',look:'spa',title:'Nordwald',sub:'Nordwald Ring',place:'Northern forest',kind:'Circuit',lat:50.3,city:false,runoff:4,extra:7,laps:1,temps:[[9,18,10,1],8],desc:'8 km of narrow forest road over hills and crests, with 27 corners and little room for error.'}};
// the four originals suit every mode: the arcade modes get a wider road where the surroundings leave room, Simulation keeps the real width
export const GROUPS=[['','General','Built for all four handling modes'],['arcade','Arcade'],['drift','Drift'],['grip','Grip'],['sim','Simulation']];
export const widen=(def,hand)=>def.for?0:({sim:0,drift:2.8}[hand]??1.7);
const R=(i,n)=>((i%n)+n)%n;
export class Track{
 constructor(data,def,wide=0){
  this.def=def;this.data=data;this.wide=wide;const n=this.n=data.n;
  const F=()=>new Float32Array(n);this.x=F();this.y=F();this.z=F();this.hw=F();this.tx=F();this.tz=F();this.k=F();this.kv=F();this.slope=F();this.bank=F();this.wl=F();this.wr=F();this.line=F();this.lk=F();this.vt=F();
  for(let i=0;i<n;i++){this.x[i]=data.p[i*3]/100;this.z[i]=data.p[i*3+1]/100;this.y[i]=data.p[i*3+2]/100;this.hw[i]=data.w[i]/10}
  let L=0;for(let i=0;i<n;i++){const j=(i+1)%n;L+=Math.hypot(this.x[j]-this.x[i],this.z[j]-this.z[i])}
  this.len=L;this.ds=L/n;const ds=this.ds;
  for(let i=0;i<n;i++){const a=R(i-1,n),b=R(i+1,n);let tx=this.x[b]-this.x[a],tz=this.z[b]-this.z[a];const l=Math.hypot(tx,tz);this.tx[i]=tx/l;this.tz[i]=tz/l;this.slope[i]=(this.y[b]-this.y[a])/l}
  for(let i=0;i<n;i++){const a=R(i-1,n),b=R(i+1,n);// + = left. heading psi=atan2(tx,tz) grows to the left
   this.k[i]=Math.asin(clamp(this.tx[b]*this.tz[a]-this.tz[b]*this.tx[a],-1,1))/(2*ds);this.kv[i]=(this.slope[b]-this.slope[a])/(2*ds)}
  this.k=this.blur(this.k,2);this.kv=this.blur(this.kv,3);
  const bk=this.blur(this.k,5);for(let i=0;i<n;i++){const m=def.bank||.055;this.bank[i]=clamp(bk[i]*(def.bank?18:def.city?2.2:def.mt?3.2:4.5),-m,m)}
  this.buildHash();this.walls();this.racingLine();
  const c=data.corners;this.corners=c.map(([m,nm])=>({s:m*L,name:nm}));this.sectors=[L/3,2*L/3];
  this.bends();
  if(data.tunnel)this.tunnel=data.tunnel.map(v=>v*L);
 }
 blur(a,r,p=2){const n=this.n;for(let q=0;q<p;q++){const b=new Float32Array(n);let s=0;for(let i=-r;i<=r;i++)s+=a[R(i,n)];for(let i=0;i<n;i++){b[i]=s/(2*r+1);s+=a[R(i+r+1,n)]-a[R(i-r,n)]}a=b}return a}
 buildHash(){const c=this.cell=40,h=this.hash=new Map();for(let i=0;i<this.n;i++){const k=Math.floor(this.x[i]/c)*10007+Math.floor(this.z[i]/c);(h.get(k)||h.set(k,[]).get(k)).push(i)}}
 near(x,z,r,f){const c=this.cell,m=Math.ceil(r/c),a=Math.floor(x/c),b=Math.floor(z/c);for(let i=-m;i<=m;i++)for(let j=-m;j<=m;j++){const l=this.hash.get((a+i)*10007+b+j);if(l)for(const q of l){const d=Math.hypot(this.x[q]-x,this.z[q]-z);if(d<=r)f(q,d)}}}
 dist(x,z,r=200){let b=r,k=-1;this.near(x,z,r,(q,d)=>{if(d<b){b=d;k=q}});return[b,k]}
 walls(){
  const n=this.n,def=this.def,ds=this.ds,capL=new Float32Array(n).fill(60),capR=new Float32Array(n).fill(60);
  for(let i=0;i<n;i++){// never let two parts of the lap share run-off
   this.near(this.x[i],this.z[i],90,(q,d)=>{let g=Math.abs(q-i);g=Math.min(g,n-g);if(g*ds<Math.max(60,d*2.2))return;const lat=(this.x[q]-this.x[i])*this.tz[i]-(this.z[q]-this.z[i])*this.tx[i];const m=d/2-(def.city?.3:1.5);if(lat>0)capL[i]=Math.min(capL[i],m);else capR[i]=Math.min(capR[i],m)});
   const k=this.k[i];if(k>.002)capL[i]=Math.min(capL[i],.78/k);if(k<-.002)capR[i]=Math.min(capR[i],-.78/k)}
  const solid=this.data.b.concat(this.data.st);
  for(const p of solid)for(let e=0;e<p.length;e+=2){const f=(e+2)%p.length,ax=p[e]/10,az=p[e+1]/10,bx=p[f]/10,bz=p[f+1]/10,m=Math.ceil(Math.hypot(bx-ax,bz-az)/3);for(let q=0;q<m;q++){const x=lerp(ax,bx,q/m),z=lerp(az,bz,q/m),[d,i]=this.dist(x,z,60);if(i<0)continue;const lat=(x-this.x[i])*this.tz[i]-(z-this.z[i])*this.tx[i],c=lat>0?capL:capR,v=Math.max(d-(def.city?1.2:2.5),this.hw[i]+.7);for(let j=-2;j<=2;j++){const w=R(i+j,n);c[w]=Math.min(c[w],v)}}}
  if(this.wide){const h=new Float32Array(n);for(let i=0;i<n;i++)h[i]=Math.max(this.hw[i],Math.min(this.hw[i]+this.wide,Math.min(capL[i],capR[i])-.9));const m=h.map((_,i)=>{let v=1e9;for(let j=-4;j<=4;j++)v=Math.min(v,h[R(i+j,n)]);return v}),s=this.blur(m,4,2);for(let i=0;i<n;i++)this.hw[i]=Math.max(this.hw[i],Math.min(s[i],h[i]))}
  const kb=this.blur(this.k,6);let wl=new Float32Array(n),wr=new Float32Array(n);
  for(let i=0;i<n;i++){let o=0,c=0;for(let j=-14;j<=22;j++){const k=kb[R(i+j,n)];if(Math.abs(k)>Math.abs(o))o=k}
   const e=smooth(.0025,.012,Math.abs(o))*def.extra,b=this.hw[i]+def.runoff;wl[i]=b+(o<0?e:e*.25);wr[i]=b+(o>0?e:e*.25)}
  const fin=(w,cap)=>{let m=new Float32Array(n);for(let i=0;i<n;i++){let v=1e9;for(let j=-3;j<=3;j++)v=Math.min(v,Math.min(w[R(i+j,n)],cap[R(i+j,n)]));m[i]=v}m=this.blur(m,2,1);for(let i=0;i<n;i++)m[i]=Math.max(m[i],this.hw[i]+.45);return m};
  this.wl=fin(wl,capL);this.wr=fin(wr,capR);
 }
 // K1999: iteratively relax lateral offsets so that curvature varies as smoothly as the road allows.
 racingLine(){
  const n=this.n,{x,z,tx,tz,hw}=this,o=new Float32Array(n),px=Float64Array.from(x),pz=Float64Array.from(z);
  const set=(i,v)=>{const m=hw[i]-1.15;v=clamp(v,-m,m);o[i]=v;px[i]=x[i]+tz[i]*v;pz[i]=z[i]-tx[i]*v};
  const cur=(a,b,c)=>{const x1=px[b]-px[a],y1=pz[b]-pz[a],x2=px[c]-px[b],y2=pz[c]-pz[b],x3=px[c]-px[a],y3=pz[c]-pz[a],d=Math.hypot(x1,y1)*Math.hypot(x2,y2)*Math.hypot(x3,y3);return d<1e-6?0:2*(y1*x2-x1*y2)/d};
  for(let st=64;st>=1;st=st>>1){const it=Math.round(28*Math.sqrt(st))+20;
   for(let q=0;q<it;q++){for(let i=0;i<n;i+=st){const p=R(i-st,n-(n%st||st)+(n%st?0:st)),pp=i-st<0?i-st+Math.floor((n-1)/st)*st+st:i-st,a=pp>=n?pp-st:pp,b=i+st>=n?0:i+st,b2=b+st>=n?0:b+st,a2=a-st<0?Math.floor((n-1)/st)*st:a-st;
     const c0=cur(a2,a,i),c1=cur(i,b,b2),la=Math.hypot(px[i]-px[a],pz[i]-pz[a]),lb=Math.hypot(px[b]-px[i],pz[b]-pz[i]),tgt=(lb*c0+la*c1)/(la+lb);
     const old=o[i],dx=px[b]-px[a],dz=pz[b]-pz[a],den=dz*tz[i]+dx*tx[i];// lane crossing the chord a-b
     if(Math.abs(den)<1e-6)continue;const v=(dz*(px[a]-x[i])-dx*(pz[a]-z[i]))/den;const m=hw[i]-1.15,e=.05;
     px[i]=x[i]+tz[i]*(v+e);pz[i]=z[i]-tx[i]*(v+e);const cc=cur(a,i,b),nv=Math.abs(cc)>1e-9?v+e/cc*tgt:v;set(i,isFinite(nv)?clamp(nv,v-2*hw[i],v+2*hw[i]):old)}}
   if(st>1)for(let i=0;i<n;i+=st)for(let j=1;j<st&&i+j<n;j++)set(i+j,lerp(o[i],o[i+st>=n?0:i+st],j/st))}
  this.line=this.blur(o,1,2);
  for(let i=0;i<n;i++){px[i]=x[i]+tz[i]*this.line[i];pz[i]=z[i]-tx[i]*this.line[i]}
  const k=new Float32Array(n);for(let i=0;i<n;i++)k[i]=cur(R(i-2,n),i,R(i+2,n));this.lk=this.blur(k,1,2);
 }
 // contiguous stretches of real cornering, and for every point the next one to come
 bends(){const{n,ds,lk}=this,B=this.bend=[];let c=null;for(let i=0;i<n;i++){const k=lk[i];if(Math.abs(k)>.0042){const sg=Math.sign(k);if(c&&c.side===sg&&i-c.i1<30/ds)c.i1=i;else B.push(c={side:sg,i0:i,i1:i,im:i,k:0});if(Math.abs(k)>c.k){c.k=Math.abs(k);c.im=i}}}
  this.nb=new Int16Array(n).fill(-1);if(!B.length)return;let j=0;for(let i=0;i<n;i++){while(j<B.length&&B[j].i1<i)j++;this.nb[i]=j<B.length?j:0}}
 // how far from (x,z) a camera can back off along (dx,dz) before it meets a barrier
 clear(x,z,dx,dz,max,hint){const q=this._c||(this._c={}),n=this.n;for(let t=.6;t<=max;t+=.4){const px=x+dx*t,pz=z+dz*t;let bi=hint,bd=1e9;for(let j=-6;j<=6;j++){const i=R(hint+j,n),d=(this.x[i]-px)**2+(this.z[i]-pz)**2;if(d<bd){bd=d;bi=i}}const d=(px-this.x[bi])*this.tz[bi]-(pz-this.z[bi])*this.tx[bi];if(d>this.wl[bi]-.25||d<-this.wr[bi]+.25)return Math.max(0,t-.4)}return max}
 // grip-limited speed around the racing line; g(v) returns lateral, accel, brake capability in m/s2
 profile(cap,out=this.vt){
  const n=this.n,ds=this.ds,v=out;for(let i=0;i<n;i++){let s=95;const k=Math.max(Math.abs(this.lk[i]),1e-5);for(let q=0;q<5;q++){const a=Math.max(1,cap.lat(s)*clamp(1+this.kv[i]*s*s/9.81,.55,1.5));s=lerp(s,Math.min(cap.top,Math.sqrt(a/k)),.7)}v[i]=s}
  for(let p=0;p<2;p++){for(let i=n-1;i>=0;i--){const b=v[(i+1)%n],u=Math.min(1,b*b*Math.abs(this.lk[i])/cap.lat(b)),a=cap.brk(b)*Math.sqrt(Math.max(.05,1-u*u))+9.81*this.slope[i];v[i]=Math.min(v[i],Math.sqrt(b*b+2*Math.max(a,1)*ds))}
   for(let i=0;i<n;i++){const b=v[R(i-1,n)],a=cap.acc(b)-9.81*this.slope[i];v[i]=Math.min(v[i],Math.sqrt(b*b+2*Math.max(a,.2)*ds))}}
  return v}
 locate(x,z,hint){
  const n=this.n;let bi=hint,bd=1e9;
  if(hint==null||hint<0){for(let i=0;i<n;i++){const d=(this.x[i]-x)**2+(this.z[i]-z)**2;if(d<bd){bd=d;bi=i}}}
  else for(let j=-8;j<=8;j++){const i=R(hint+j,n),d=(this.x[i]-x)**2+(this.z[i]-z)**2;if(d<bd){bd=d;bi=i}}
  const a=(x-this.x[bi])*this.tx[bi]+(z-this.z[bi])*this.tz[bi];const i=a<0?R(bi-1,n):bi,j=(i+1)%n;
  const ex=this.x[j]-this.x[i],ez=this.z[j]-this.z[i],L=ex*ex+ez*ez,t=clamp(((x-this.x[i])*ex+(z-this.z[i])*ez)/L,0,1);
  return this.at((i+t)*this.ds,x,z,bi)}
 at(s,x,z,bi){
  const n=this.n,f=R(s/this.ds,n),i=Math.floor(f)%n,j=(i+1)%n,t=f-Math.floor(f),q=this._q||(this._q={});const o=x===undefined?{}:q;
  let tx=lerp(this.tx[i],this.tx[j],t),tz=lerp(this.tz[i],this.tz[j],t);const l=Math.hypot(tx,tz);tx/=l;tz/=l;
  o.i=bi??i;o.s=f*this.ds;o.cx=lerp(this.x[i],this.x[j],t);o.cz=lerp(this.z[i],this.z[j],t);o.tx=tx;o.tz=tz;o.k=lerp(this.k[i],this.k[j],t);o.kv=lerp(this.kv[i],this.kv[j],t);o.slope=lerp(this.slope[i],this.slope[j],t);o.bank=lerp(this.bank[i],this.bank[j],t);o.hw=lerp(this.hw[i],this.hw[j],t);o.wl=lerp(this.wl[i],this.wl[j],t);o.wr=lerp(this.wr[i],this.wr[j],t);o.line=lerp(this.line[i],this.line[j],t);o.vt=lerp(this.vt[i],this.vt[j],t);
  const y0=lerp(this.y[i],this.y[j],t);o.cy=y0;o.d=x===undefined?0:(x-o.cx)*tz-(z-o.cz)*tx;o.y=y0+this.lift(o.d,o.hw,o.bank);return o}
 lift(d,hw,bank){const a=Math.abs(d);return-(a<=hw?d:Math.sign(d)*hw)*bank-(a>hw?(a-hw)*.02:0)}
 pos(s,d){const o=this.at(s);return{x:o.cx+o.tz*d,z:o.cz-o.tx*d,y:o.cy+this.lift(d,o.hw,o.bank),yaw:Math.atan2(o.tx,o.tz),o}}
}
