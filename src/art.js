// The Wetline backdrop: the chosen circuit laid out on dark ground under a low sun, with its own skyline. Drawn in code, so every track has its own picture.
import{rng}from'./util.js';
const LAND={monaco:'city',hanoi:'city',neon:'city',port:'city',pass:'peaks',alp:'peaks',bay:'sea'};
export function paint(cv,d,id,w,h,dpr=1){if(!w||!h)return;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);const c=cv.getContext('2d');c.scale(dpr,dpr);let s=7;for(const k of id)s=s*31+k.charCodeAt(0)|0;const r=rng(Math.abs(s)+1),hz=h*.56,sx=w*.73,sy=hz-h*.085,sr=h*.115;
 let g=c.createLinearGradient(0,0,0,hz);for(const[p,k]of[[0,'#160f1c'],[.34,'#33162b'],[.62,'#6e2430'],[.82,'#c04a27'],[.95,'#f08d3c'],[1,'#ffc271']])g.addColorStop(p,k);c.fillStyle=g;c.fillRect(0,0,w,hz+1);
 g=c.createRadialGradient(sx,sy,sr*.6,sx,sy,h*.75);g.addColorStop(0,'rgba(255,196,110,.75)');g.addColorStop(.25,'rgba(255,140,60,.30)');g.addColorStop(1,'rgba(255,110,50,0)');c.fillStyle=g;c.fillRect(0,0,w,hz);
 g=c.createLinearGradient(0,sy-sr,0,sy+sr);g.addColorStop(0,'#fff0c9');g.addColorStop(1,'#ffb054');c.fillStyle=g;c.beginPath();c.arc(sx,sy,sr,0,7);c.fill();
 for(let i=0;i<9;i++){const y=hz*(.30+r()*.58),L=w*(.10+r()*.26),x=w*(.25+r()*.85)-L/2;c.fillStyle=`rgba(${y>hz*.7?'120,38,40':'62,22,44'},${.20+r()*.28})`;c.beginPath();c.ellipse(x+L/2,y,L/2,h*(.003+r()*.006),0,0,7);c.fill()}
 // two far ridges, then the skyline that belongs to the place
 const kind=LAND[id]||'forest',ridge=(a,f,col,jag)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,hz+2);const p=r()*9;for(let x=0;x<=w;x+=3){const t=x/w*f+p;let y=Math.sin(t)*.5+Math.sin(t*2.3+1)*.3+Math.sin(t*5.1)*.12;if(jag)y+=Math.abs(Math.sin(t*3.7))*.9-.3;c.lineTo(x,hz-a*(.62+y*.55))}c.lineTo(w,hz+2);c.fill()};
 const k=h/900;if(kind==='peaks'){ridge(h*.17,7,'#7b2c33',1);ridge(h*.095,11,'#4a1c2e',1)}else if(kind!=='sea'){ridge(h*.06,6,'#8a3331');ridge(h*.034,9,'#552031')}else ridge(h*.03,5,'#7b2c33');
 const ink='#1c1019';c.fillStyle=ink;const mast=x=>{const H=(78+r()*26)*k;c.fillRect(x-1.6*k,hz-H,3.2*k,H);c.fillRect(x-15*k,hz-H-9*k,30*k,11*k)},stand=x=>{const L=190*k,H=46*k;c.beginPath();c.moveTo(x,hz+2);c.lineTo(x,hz-8*k);c.lineTo(x+L*.86,hz-H);c.lineTo(x+L*.86,hz-H*1.75);c.lineTo(x+L*.24,hz-H*1.52);c.lineTo(x+L*.24,hz-H*1.62);c.lineTo(x+L,hz-H*1.95);c.lineTo(x+L,hz+2);c.fill()};
 if(kind==='city')for(let x=-20*k;x<w;){const W=(24+r()*50)*k,H=(26+r()*r()*190)*k*(Math.abs(x-sx)<sr*1.5?.45:1);c.fillStyle=ink;c.fillRect(x,hz-H,W+1,H+2);if(r()<.3)c.fillRect(x+W*.45,hz-H-24*k,2.4*k,24*k);c.fillStyle='rgba(255,190,110,.55)';for(let n=0;n<W*H/900/k/k;n++)c.fillRect(x+W*(.12+.72*r()),hz-H*(.08+.84*r()),3*k,2.2*k);x+=W+(r()<.3?r()*18*k:0)}
 else for(let x=-10*k;x<w;x+=(kind==='sea'?30+r()*130:9+r()*17)*k){const near=Math.abs(x-sx)<sr*1.4,H=(20+r()*48)*k*(near?.5:1)*(kind==='sea'?.6:1),W=H*.36;if(kind!=='sea'&&r()<.72)for(let j=0;j<4;j++){const y=hz-H*j*.25;c.beginPath();c.moveTo(x-W*(1-j*.2),y+2);c.lineTo(x,y-H*.42);c.lineTo(x+W*(1-j*.2),y+2);c.fill()}else{c.beginPath();c.ellipse(x,hz-H*.42,H*.42,H*.44,0,0,7);c.fill()}}
 c.fillStyle=ink;stand(w*.47);mast(w*.45);mast(w*.60);mast(w*.90);mast(w*.985);
 // ground, and the sun lying on the damp road
 g=c.createLinearGradient(0,hz,0,h);g.addColorStop(0,'#3a1a25');g.addColorStop(.16,'#24121f');g.addColorStop(1,'#120c15');c.fillStyle=g;c.fillRect(0,hz,w,h-hz);
 if(kind==='sea'){g=c.createLinearGradient(0,hz,0,hz+h*.06);g.addColorStop(0,'#c9562c');g.addColorStop(1,'rgba(60,24,40,0)');c.fillStyle=g;c.fillRect(0,hz,w,h*.06)}
 c.save();c.globalCompositeOperation='lighter';for(let i=0;i<46;i++){const t=i/46,y=hz+(h-hz)*t*t*.95,W=sr*(.5+r()*1.2)*(1+t*.9);c.fillStyle=`rgba(255,${140-60*t|0},60,${.16*(1-t)})`;c.beginPath();c.ellipse(sx+(r()-.5)*sr*.5,y,W,(1+5*t)*k,0,0,7);c.fill()}c.restore();
 // the circuit in perspective
 const p=d.p,n=d.n;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n;i++){x0=Math.min(x0,p[i*3]);x1=Math.max(x1,p[i*3]);y0=Math.min(y0,p[i*3+1]);y1=Math.max(y1,p[i*3+1]);z0=Math.min(z0,p[i*3+2]);z1=Math.max(z1,p[i*3+2])}
 const swap=y1-y0>x1-x0,sp=Math.max(x1-x0,y1-y0)/2,P=i=>{i=(i+n)%n;let x=(p[i*3]-(x0+x1)/2)/sp,y=(p[i*3+1]-(y0+y1)/2)/sp;if(swap)[x,y]=[y,-x];const D=1.9-y*.95,lift=(p[i*3+2]-z0)/Math.max(24,z1-z0)*.055;return[w*.68+x*w*.37/D*1.42,hz+(h*.44*(1.0-lift*2))/D,D]},st=Math.max(1,Math.floor(n/520)),Q=[];for(let i=0;i<n;i+=st)Q.push(P(i));
 const run=(wd,col,bl)=>{c.lineCap='round';c.strokeStyle=col;c.shadowColor=bl||'transparent';c.shadowBlur=bl?16*k:0;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];c.lineWidth=wd*k/a[2];c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}c.shadowBlur=0};
 run(34,'#0b070d');run(27,'#33202c');run(5.5,'#ff8a35','rgba(255,120,40,.9)');run(2,'#ffe2ae');
 const a=Q[0];c.fillStyle='#f3f1ea';c.save();c.translate(a[0],a[1]);c.fillRect(-2.4*k,-46*k/a[2],4.8*k/a[2],46*k/a[2]);c.fillStyle='#dd2b1c';c.beginPath();c.moveTo(0,-46*k/a[2]);c.lineTo(30*k/a[2],-37*k/a[2]);c.lineTo(0,-28*k/a[2]);c.fill();c.restore();
 // words sit on the left and along the bottom
 g=c.createLinearGradient(0,0,w*.72,0);g.addColorStop(0,'rgba(20,13,22,.93)');g.addColorStop(.55,'rgba(24,14,24,.80)');g.addColorStop(1,'rgba(24,14,24,0)');c.fillStyle=g;c.fillRect(0,0,w,h);g=c.createLinearGradient(0,h*.8,0,h);g.addColorStop(0,'rgba(18,12,21,0)');g.addColorStop(1,'rgba(18,12,21,.8)');c.fillStyle=g;c.fillRect(0,h*.8,w,h*.2);
 // the lap as an SVG path, for the car lights that drive it
 return'M'+Q.filter((_,i)=>i%2===0).map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+'Z'}
