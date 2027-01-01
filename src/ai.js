import{CORE}from'./physics.js';import{clamp,lerp,damp,wrapAng}from'./util.js';
// Rivals follow the solved racing line with the same speed profile physics the player's car obeys, and race for space.
// Each has a temperament: how late they brake, how hard they defend, how often they get it wrong. Mistakes grow with pressure and rain.
const ERR=[.05,.032,.02,.011];
export class Rival{
 constructor(i,spec,track,skill,color,name){Object.assign(this,{i,spec,T:track,skill,color,name,s:0,d:0,v:0,dv:0,off:0,offT:0,x:0,z:0,y:0,yaw:0,lap:0,prog:0,roll:0,pitch:0,lean:0,steer:0,brake:0,rot:0,push:0,times:[],best:Infinity,lapT:0,think:Math.random(),vd:0,slide:0,cn:-1,late:0,err:'',cost:0,defd:false,guard:0,errs:0,nos:1,nosK:0,boost:0,useN:0,aggr:.25+.75*Math.random(),care:.6+.8*Math.random()})}
 grid(s,d){this.s=((s%this.T.len)+this.T.len)%this.T.len;this.d=d;this.v=0;this.prog=s;this.lap=0;this.off=d-this.T.at(this.s).line;this.place(0)}
 // one decision per corner, taken on the approach
 plan(behind,race){this.useN=Math.random()<.3+this.aggr*.45?1:0;this.late=(Math.random()-.4+this.aggr*.35)*7;this.err='';this.cost=0;const press=behind<this.v*.8?1:0,p=ERR[race.diff??1]*this.care*(1+press*1.1+(race.wet||0)*1.2);if(Math.random()<p&&race.live){const u=Math.random();this.errs++;if(u<.5){this.err='lock';this.late=13+Math.random()*13}else if(u<.82)this.err='wide';else{this.err='early';this.late=-22}}}
 update(dt,all,race,vt){
  const T=this.T,q=T.at(this.s),L=T.len,n=T.n,i0=Math.floor(this.s/T.ds)%n,w=this.spec.wid,len=this.spec.len,B=T.bend[T.nb[i0]];this.think-=dt;
  let gapA=1e9,gapB=1e9,car=null,back=null,lo=-1e9,hi=1e9,nose=0;
  for(const o of all){if(o===this)continue;let g=o.s-this.s;if(g>L/2)g-=L;if(g<-L/2)g+=L;const od=o.d-this.d;
   if(g>0&&g<gapA&&g<60&&Math.abs(od)<w+.5){gapA=g;car=o}if(g<0&&-g<gapB){gapB=-g;back=o}
   if(Math.abs(g)<len+.5){// side by side: leave a car's width
    if(od<0)lo=Math.max(lo,o.d+w+.4);else hi=Math.min(hi,o.d-w-.4);if(g>len*.45&&Math.abs(od)<w+1)nose=o.v;if(Math.abs(od)<w+.35)this.push+=Math.sign(this.d-o.d||(this.i%2?1:-1))*dt*5}}
  // where the next corner is
  let dc=1e9,inC=false;if(B){let g=B.i0-i0;if(B.i1<i0)g+=n;dc=g*T.ds;inC=dc<=0;if(this.cn!==B.i0&&(inC||dc<this.v*2.4+15)){this.cn=B.i0;this.plan(gapB,race);this.defd=false}else if(this.cn!==B.i0&&dc>this.v*2.4+15&&this.late){this.late=0;this.err='';this.cost=0}}
  const entry=B&&this.cn===B.i0&&i0<=B.im&&dc<1e8,lm=entry?this.late:0;
  const at=s=>vt[((Math.floor(s/T.ds)%n)+n)%n];let vmax=Math.min(at(this.s-lm),at(this.s-lm+this.v*.12)+1);
  if(this.err==='lock'&&entry&&vmax<this.v-1.5)this.slide=1;else this.slide=Math.max(0,this.slide-dt*2.5);
  // carrying too much speed past the turn-in costs line and exit
  const over=inC?this.v-vt[i0]*this.skill:0;if(over>1.2)this.cost=Math.min(.09,this.cost+over*dt*.022);if(this.err==='wide'&&inC&&i0>B.im)this.cost=.045;
  const form=1+Math.sin(this.prog*.0011+this.i*2.1)*.006;vmax*=this.skill*form*(1-this.cost)*(inC?1-Math.min(.05,Math.max(0,Math.abs(this.off)-.8)*.012):1);if(!inC)this.cost=Math.max(0,this.cost-dt*.03);
  const r=q.hw-w/2-.25,side=B?B.side:0;
  if(this.think<0){this.think=.22+Math.random()*.25;this.guard=0;
   if(car&&gapA<8+this.v*.55&&this.v>car.v-2.5){// attack: prefer the inside of the next corner, and only commit while there is still room to get alongside
    const l=car.d+w+.75,rr=car.d-w-.75,okL=l<r,okR=rr>-r,can=dc>this.v*.7||gapA<len+1;let sd=0;if(can){if(okL&&okR)sd=dc<this.v*5&&side&&Math.random()<.5+this.aggr*.4?side:Math.abs(l-q.line)<Math.abs(rr-q.line)?1:-1;else sd=okL?1:okR?-1:0}
    if(sd){this.offT=(sd>0?l:rr)-q.line;if(sd===side&&entry&&this.err==='')this.late=Math.max(this.late,2+this.aggr*6)}else this.offT=car.d-q.line}
   else if(back&&!car&&side&&gapB<5+this.v*.32&&back.v>this.v-2&&dc>this.v*.8&&dc<this.v*4.5&&!inC&&race.live){// defend: one move to the inside per corner, never on to a car already alongside
    if(!this.defd&&gapB>len+.8){this.defd=Math.random()<.25+this.aggr*.65?1:2}if(this.defd===1){this.guard=1;this.offT=side*(r-.6)-q.line}}
   else if(!car||gapA>25)this.offT=(this.i%3-1)*.25}
  if(this.defd===1&&!inC&&!car&&side&&dc<this.v*4.5)this.offT=side*(r-.6)-q.line;
  this.off=damp(this.off,this.offT,1.1,dt);this.push=clamp(this.push,-2.4,2.4);this.off+=this.push*dt*2.2;this.push*=1-dt*2.5;
  if(car){const cl=this.v-car.v,safe=len*.98+Math.max(0,cl)*.55+1;if(gapA<safe)vmax=Math.min(vmax,car.v-(safe-gapA)*.9);}
  if(nose&&inC)vmax=Math.min(vmax,nose*.985);
  // nitro down the straights: to pull a pass, to escape one, or just because
  {const can=race.nitro&&race.live&&this.prog>300&&!inC&&dc>this.v*3&&this.brake===0&&(this.boost?this.nos>0:this.nos>.35)&&(this.useN||car&&gapA<35||back&&gapB<14);this.boost=can?1:0;this.nos=clamp(this.nos+(can?-dt/4.5:dt/40),0,1);this.nosK=damp(this.nosK,this.boost,9,dt)}
  if(this.nosK>.1&&!car)vmax*=1+.05*this.nosK;
  const cap=race.cap;let a;if(vmax>this.v)a=Math.min(cap.acc(this.v)*(car&&gapA<30?1.06:1)*(1+.32*this.nosK),(vmax-this.v)*5);else a=Math.max(-cap.brk(this.v)*(this.slide>.5?.86:1.05),(vmax-this.v)*7);if(!race.live)a=-this.v*4;
  this.v=Math.max(0,this.v+a*dt+this.dv);this.dv=0;this.brake=a<-3?1:0;this.ax=a;
  const run=inC?-side*(Math.max(0,over)*.35+this.cost*38):0,ex=this.err&&inC?Math.min(1.6,(side>0?q.wr:q.wl)-q.hw-.4):0,rl=r+.15;let tgt=clamp(q.line+this.off,-rl,rl)+run;if(lo>hi)tgt=(lo+hi)/2;else tgt=clamp(tgt,lo,hi);tgt=clamp(tgt,-rl-(side>0?ex:0),rl+(side<0?ex:0));
  const od=this.d,max=Math.min(3.8,this.v*.12)*dt;this.d+=clamp((tgt-this.d)*Math.min(1,dt*3.2),-max,max)+this.vd*dt;this.vd*=1-Math.min(1,dt*3);this.d=clamp(this.d,-q.wr+w/2,q.wl-w/2);this.dd=dt>0?(this.d-od)/dt:0;
  const k=q.k,ds=this.v*dt/Math.max(.4,1-this.d*k);this.s+=ds;this.prog+=ds;this.lapT+=dt;if(this.s>=L){this.s-=L;this.lap++;if(this.lap>1){this.times.push(this.lapT);this.best=Math.min(this.best,this.lapT)}this.lapT=0}
  this.rot=(this.rot+this.v*(1-this.slide*.85)/this.spec.R*dt)%6.28319;this.place(dt)}
 place(dt){const p=this.T.pos(this.s,this.d),q=p.o;const yaw=p.yaw+Math.atan2(clamp(this.dd||0,-2.5,2.5),Math.max(this.v,12));this.yaw=dt?this.yaw+wrapAng(yaw-this.yaw)*Math.min(1,dt*10):yaw;this.x=p.x;this.y=p.y;this.z=p.z;const ay=this.v*this.v*this.T.lk[q.i];this.ay=ay;
  this.slopeP=Math.atan(q.slope);this.bankR=Math.atan(q.bank);this.pitch=damp(this.pitch,clamp(-(this.ax||0)*.002,-.025,.025),8,dt||1);this.roll=damp(this.roll,clamp(ay*.002,-.04,.04),8,dt||1);this.lean=damp(this.lean,clamp(Math.atan(ay/9.81),-1.05,1.05),5,dt||1);this.steer=damp(this.steer,clamp(this.T.lk[q.i]*this.spec.wb*1.4,-.4,.4),8,dt||1)}
}
// Drives a full-physics vehicle along the line: used for the attract mode, the cool-down lap and automated testing.
export function pilot(c,T,scale=.95){
 const v=Math.max(c.vx,.5),q=c.q,bike=c.spec.kind==='bike',la=4+v*(bike?.62:.3),p=T.at(q.s+la),lx=p.cx+p.tz*p.line-c.x,lz=p.cz-p.tx*p.line-c.z,co=c.as?.arc&&v>5?c.yaw+Math.atan2(c.vy,v):c.yaw,sy=Math.sin(co),cy=Math.cos(co),f=lx*sy+lz*cy,l=lx*cy-lz*sy,k=2*l/(f*f+l*l),mu=c.mu0||c.spec.mu;let st;
 if(bike&&!c.as?.arc)st=Math.atan(k*v*v/9.81*1.05)/Math.min(1.08,Math.atan(mu*.965));else if(c.as?.arc){const s=c.spec,cp=mu*(CORE[c.as.arc]||CORE[1]).cap*(c.as.arc===2?.92:1)*(9.81+.48*(s.clf+s.clr)*v*v/s.m),wb=Math.max(4.6,s.wb*1.55)*(c.as.arc===3?.8:1);c.ai=1;st=(k*v*v+clamp(k*v-c.r,-.5,.5)*v*.15)/(cp*Math.min(1,v*v/((wb+v*.07)*cp)))}else{const s=c.spec,cap=mu*(9.81+.6*(s.clf+s.clr)*v*v/s.m),lim=Math.min(s.steer,Math.atan(s.wb*cap/Math.max(v*v,30))+.085);st=(Math.atan(s.wb*k)+clamp(k*v-c.r,-.5,.5)*.22)/lim}
 const tv=Math.min(T.at(q.s+v*.1).vt,T.at(q.s+v*.35).vt+v*.12)*scale,e=tv-v;return{steer:clamp(st,-1,1),thr:clamp(e*.7,0,1),brk:clamp(-e*.4,0,1)}}
