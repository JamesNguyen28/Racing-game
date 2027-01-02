import{CORE,NOS,DRIFT}from'./physics.js';import{clamp,lerp,damp,wrapAng}from'./util.js';
// Rivals follow the solved racing line with the same speed profile physics the player's car obeys, and race for space.
// Each has a temperament: how late they brake, how hard they defend, how often they get it wrong. Mistakes grow with pressure and rain.
// They play by the player's rules: the same nitro tank, stages and burn rates, the same boosts for drifting or hard cornering, the same slipstream and strips.
// What difficulty changes is how well they use them, how close to the limit they drive and how hard they fight.
//  lap: target lap against a good driver's (tuned per track in main.js); pace: starting guess for the share of grip used. agg: aggression 0..1. err: chance of a mistake per corner. nos: highest nitro stage. perf: how often they hit the perfect window.
//  tech: share of corners taken for a boost. lv: best boost level. ease: how much a leader far ahead backs off
export const LV=[{pace:.845,lap:1.092,agg:.10,err:.045,nos:1,perf:0,tech:.30,lv:1,ease:.05},{pace:.872,lap:1.043,agg:.34,err:.026,nos:2,perf:.10,tech:.55,lv:2,ease:.03},{pace:.908,lap:1.008,agg:.64,err:.014,nos:3,perf:.35,tech:.80,lv:3,ease:0},{pace:.945,lap:.985,agg:.92,err:.007,nos:3,perf:.70,tech:.96,lv:3,ease:0}];
export class Rival{
 constructor(i,spec,track,skill,color,name){Object.assign(this,{i,spec,T:track,skill,color,name,s:0,d:0,v:0,dv:0,off:0,offT:0,x:0,z:0,y:0,yaw:0,lap:0,prog:0,roll:0,pitch:0,lean:0,steer:0,brake:0,rot:0,push:0,times:[],best:Infinity,lapT:0,think:Math.random(),vd:0,slide:0,cn:-1,late:0,err:'',cost:0,defd:false,guard:0,errs:0,nos:1,nosK:0,boost:0,useN:0,aggr:.5,tmp:Math.random(),care:.6+.8*Math.random(),nL:0,nT:0,nP:0,kick:0,dC:0,bst:0,bl:0,slip:0,sm:0,dr:0,padI:-1,padT:0})}
 grid(s,d){this.s=((s%this.T.len)+this.T.len)%this.T.len;this.d=d;this.v=0;this.prog=s;this.lap=0;this.off=d-this.T.at(this.s).line;this.place(0)}
 // one decision per corner, taken on the approach
 plan(behind,race){const Z=LV[race.diff??1];this.aggr=clamp(Z.agg+(this.tmp-.5)*.34,.02,1);this.dr=race.arc&&Math.random()<Z.tech?1:0;this.useN=Math.random()<.35+this.aggr*.6?1:0;this.late=(Math.random()-.4+this.aggr*.35)*7;this.err='';this.cost=0;const press=behind<this.v*.8?1:0,p=Z.err*this.care*(1+press*1.1+(race.wet||0)*1.2);if(Math.random()<p&&race.live){const u=Math.random();this.errs++;if(u<.5){this.err='lock';this.late=13+Math.random()*13}else if(u<.82)this.err='wide';else{this.err='early';this.late=-22}}}
 update(dt,all,race,vt){
  const T=this.T,q=T.at(this.s),L=T.len,n=T.n,i0=Math.floor(this.s/T.ds)%n,w=this.spec.wid,len=this.spec.len,B=T.bend[T.nb[i0]];this.think-=dt;
  const Z=LV[race.diff??1],ag=this.aggr,sg=.5-.36*ag;let gapA=1e9,gapB=1e9,ahead=1e9,car=null,back=null,lo=-1e9,hi=1e9,nose=0;
  for(const o of all){if(o===this)continue;let g=o.s-this.s;if(g>L/2)g-=L;if(g<-L/2)g+=L;const od=o.d-this.d;
   if(g>0&&g<ahead)ahead=g;if(g>0&&g<gapA&&g<60&&Math.abs(od)<w+.5){gapA=g;car=o}if(g<0&&-g<gapB){gapB=-g;back=o}
   if(Math.abs(g)<len+.5){// side by side: leave a car's width
    if(od<0)lo=Math.max(lo,o.d+w+sg);else hi=Math.min(hi,o.d-w-sg);if(g>len*.45&&Math.abs(od)<w+1)nose=o.v;if(Math.abs(od)<w+.35)this.push+=Math.sign(this.d-o.d||(this.i%2?1:-1))*dt*5}}
  // where the next corner is
  let dc=1e9,inC=false;if(B){let g=B.i0-i0;if(B.i1<i0)g+=n;dc=g*T.ds;inC=dc<=0;if(this.cn!==B.i0&&(inC||dc<this.v*2.4+15)){this.cn=B.i0;this.plan(gapB,race);this.defd=false}else if(this.cn!==B.i0&&dc>this.v*2.4+15&&this.late){this.late=0;this.err='';this.cost=0}}
  const entry=B&&this.cn===B.i0&&i0<=B.im&&dc<1e8,lm=entry?this.late:0;
  const at=s=>vt[((Math.floor(s/T.ds)%n)+n)%n];let vmax=Math.min(at(this.s-lm),at(this.s-lm+this.v*.12)+1);
  if(this.err==='lock'&&entry&&vmax<this.v-1.5)this.slide=1;else this.slide=Math.max(0,this.slide-dt*2.5);
  // carrying too much speed past the turn-in costs line and exit
  const over=inC?this.v-vt[i0]*this.skill:0;if(over>1.2)this.cost=Math.min(.09,this.cost+over*dt*.022);if(this.err==='wide'&&inC&&i0>B.im)this.cost=.045;
  const form=1+Math.sin(this.prog*.0011+this.i*2.1)*.006;const form2=form*(race.final?1+.008*ag:1)*(race.lead>0&&Z.ease?1-Z.ease*clamp((this.prog-race.lead-90)/260,0,1):1);vmax*=this.skill*form2*(1-this.cost)*(inC?1-Math.min(.05,Math.max(0,Math.abs(this.off)-.8)*.012):1);if(!inC)this.cost=Math.max(0,this.cost-dt*.03);
  const r=q.hw-w/2-.25,side=B?B.side:0;
  if(this.think<0){this.think=.22+Math.random()*.25;this.guard=0;
   if(car&&gapA<8+this.v*(.45+.4*ag)&&this.v>car.v-2.5-2*ag){// attack: prefer the inside of the next corner, and only commit while there is still room to get alongside
    const l=car.d+w+.75,rr=car.d-w-.75,okL=l<r,okR=rr>-r,can=dc>this.v*(.95-.65*ag)||gapA<len+1+2*ag;let sd=0;if(can){if(okL&&okR)sd=dc<this.v*5&&side&&Math.random()<.5+ag*.48?side:Math.abs(l-q.line)<Math.abs(rr-q.line)?1:-1;else sd=okL?1:okR?-1:0}
    if(sd){this.offT=(sd>0?l:rr)-q.line;if(sd===side&&entry&&this.err==='')this.late=Math.max(this.late,1+ag*9)}else this.offT=car.d-q.line}
   else if(back&&!car&&side&&gapB<5+this.v*.32&&back.v>this.v-2&&dc>this.v*.8&&dc<this.v*4.5&&!inC&&race.live){// defend: one move to the inside per corner, never on to a car already alongside
    if(!this.defd&&gapB>len+.8){this.defd=Math.random()<.08+ag*.86?1:2}if(this.defd===1){this.guard=1;this.offT=side*(r-.6)-q.line}}
   else if(!car||gapA>25)this.offT=(this.i%3-1)*.25
   // go out of the way for a nitro strip when the tank wants it and no corner is near
   this.padT=0;const P=race.pads;if(P&&race.nitro&&this.nos<.35+.4*ag&&!this.guard)for(let i=0;i<P.length;i++){let g=P[i].s-this.s;if(g<0)g+=L;if(g>4&&g<this.v*2.6&&(dc>g+this.v*.9||Math.abs(P[i].d-q.line)<2)&&Math.random()<.35+ag){this.offT=P[i].d-T.at(P[i].s).line;this.padT=1;break}}}
  if(this.defd===1&&!inC&&!car&&side&&dc<this.v*4.5)this.offT=side*(r-.6)-q.line;
  this.off=damp(this.off,this.offT,1.1+.9*ag,dt);this.push=clamp(this.push,-2.4,2.4);this.off+=this.push*dt*2.2;this.push*=1-dt*2.5;
  // on Hard and Expert a rival on nitro may go for your bumper instead of waiting for a gap
  const ram=race.ko&&race.ramOk&&car?.me&&this.nL&&ag>.45&&!inC&&dc>this.v*1.2&&gapA<26;if(ram&&!this.ram)race.onram?.(this);this.ram=ram;if(ram){this.offT=car.d-q.line;lo=-1e9;hi=1e9}
  if(car&&!ram){const cl=this.v-car.v,safe=len*.98+Math.max(0,cl)*(.62-.27*ag)+1.5-1.1*ag;if(gapA<safe)vmax=Math.min(vmax,car.v-(safe-gapA)*.9);}
  if(nose&&inC)vmax=Math.min(vmax,nose*(.975+.03*ag));
  // ---- boosts out of corners. Arcade and Drift: a held slide charges them. Grip: cornering load does. Same thresholds and lengths as the player's.
  const cap=race.cap,A=race.arc|0,load=inC?Math.min(1,this.v*this.v*Math.abs(q.k)/Math.max(1,cap.lat(this.v))):0;let want=0;
  if(A&&this.dr&&inC&&load>.5&&this.v>14&&!this.err){want=A===3?0:(A===2?.50:.34)*Math.min(1,load*1.15);this.dC+=dt*(A===3?.25+.9*load:.5+1.1*this.slip);this.dL=0;if(race.nitro&&A!==3&&!this.nL)this.nos=Math.min(1,this.nos+this.slip*this.v*dt/210)}
  else if(this.dC>0&&(this.dL=(this.dL||0)+dt)>.08){const l=Math.min(Z.lv,this.dC>=DRIFT[2]?3:this.dC>=DRIFT[1]?2:this.dC>=DRIFT[0]?1:0);if(l){this.bst=[0,.55,.95,1.5][l];this.bl=l;if(race.nitro)this.nos=Math.min(1,this.nos+[0,.05,.10,.16][l])}this.dC=0}
  this.slip=damp(this.slip,want,want>this.slip?5:7,dt);this.sm=A===3?0:this.slip*1.5;this.bst=Math.max(0,this.bst-dt);
  // ---- nitro: kept for a pass, an escape or a long straight; better drivers tap up through the stages and wait for the perfect window
  {const str=!inC&&dc>this.v*(2.6-.9*ag),fight=ahead<28+30*ag||gapB<10+16*ag,can=race.nitro&&race.live&&!this.brake&&!this.guard;
   this.nC=Math.max(0,(this.nC||0)-dt);if(!this.nL){if(!this.nC&&can&&str&&this.prog>120&&this.nos>(fight||race.final?.42-.08*ag:.70-.15*ag)&&(this.useN||fight)){this.nL=1;this.nT=0;this.pfc=Math.random()<Z.perf?this.nos*.5:-1;this.nU=1+(Math.random()*Z.nos|0)+(fight&&Math.random()<ag?1:0)}}
   else{this.nT+=dt;if(!can||inC&&load>.55||dc<this.v*.9||this.nos<=0){this.nL=0;this.nC=3.5}else if(this.nL===1&&this.pfc>0&&this.nos<=this.pfc)this.nL=4;else if(this.pfc<0&&this.nL<Math.min(Z.nos,this.nU)&&this.nT>.3*this.nL)this.nL++}
   this.nos=clamp(this.nos+(this.nL?-dt/NOS[this.nL][0]:this.v>8?dt/45*(1+(car&&gapA<48?1.6*(1-gapA/48):0)):0),0,1);
   if(race.pads&&race.nitro){this.pc=Math.max(0,(this.pc||0)-dt);if(!this.pc&&race.padAt(this.s,this.d)>=0){this.pc=6;this.nos=Math.min(1,this.nos+.34);if(A)this.bst=Math.max(this.bst,.45)}}
   const b=this.bst>0?.85:0,t=this.nL?NOS[this.nL][2]:b,x=this.nL?Math.max(b,NOS[this.nL][1]):b;this.nosK=damp(this.nosK,t,t>this.nosK?14:6,dt);this.nP=damp(this.nP,x,x>this.nP?14:6,dt)}
  // vt here is the limit set by corners and braking alone, so what happens on a straight is decided by push, drag, slipstream and boost
  let a;if(vmax>this.v)a=Math.min(cap.drive(this.v,this.nP)*(1-(1-this.skill)*.9)+(car&&gapA<40?(1-gapA/40)*1.5*Math.min(1,this.v/45):0)-(race.g?9.81*q.slope:0),(vmax-this.v)*7);else a=Math.max(-cap.brk(this.v)*(this.slide>.5?.86:1.05),(vmax-this.v)*7);if(!race.live)a=-this.v*4;
  this.v=Math.max(0,this.v+a*dt+this.dv);this.dv=0;this.brake=a<-3?1:0;this.ax=a;
  const run=inC?-side*(Math.max(0,over)*.35+this.cost*38):0,ex=this.err&&inC?Math.min(1.6,(side>0?q.wr:q.wl)-q.hw-.4):0,rl=r+.15;let tgt=clamp(q.line+this.off,-rl,rl)+run;if(lo>hi)tgt=(lo+hi)/2;else tgt=clamp(tgt,lo,hi);tgt=clamp(tgt,-rl-(side>0?ex:0),rl+(side<0?ex:0));
  const od=this.d,max=Math.min(3.8,this.v*.12)*dt;this.d+=clamp((tgt-this.d)*Math.min(1,dt*3.2),-max,max)+this.vd*dt;this.vd*=1-Math.min(1,dt*3);this.d=clamp(this.d,-q.wr+w/2,q.wl-w/2);this.dd=dt>0?(this.d-od)/dt:0;
  const k=q.k,ds=this.v*dt/Math.max(.4,1-this.d*k);this.s+=ds;this.prog+=ds;this.lapT+=dt;if(this.s>=L){this.s-=L;this.lap++;if(this.lap>1){this.times.push(this.lapT);this.best=Math.min(this.best,this.lapT)}this.lapT=0}
  this.rot=(this.rot+this.v*(1-this.slide*.85)/this.spec.R*dt)%6.28319;this.place(dt)}
 place(dt){const p=this.T.pos(this.s,this.d),q=p.o;const sl=(this.slip||0)*(this.T.bend[this.T.nb[q.i]]?.side||0),yaw=p.yaw+Math.atan2(clamp(this.dd||0,-2.5,2.5),Math.max(this.v,12))+sl*(this.spec.kind==='bike'?.4:1);this.yaw=dt?this.yaw+wrapAng(yaw-this.yaw)*Math.min(1,dt*10):yaw;this.x=p.x;this.y=p.y;this.z=p.z;const ay=this.v*this.v*this.T.lk[q.i];this.ay=ay;
  this.slopeP=Math.atan(q.slope);this.bankR=Math.atan(q.bank);this.pitch=damp(this.pitch,clamp(-(this.ax||0)*.002,-.025,.025),8,dt||1);this.roll=damp(this.roll,clamp(ay*.002,-.04,.04),8,dt||1);this.lean=damp(this.lean,clamp(Math.atan(ay/9.81),-1.05,1.05),5,dt||1);this.steer=damp(this.steer,clamp(this.T.lk[q.i]*this.spec.wb*1.4-sl*.8,-.5,.5),8,dt||1)}
}
// Drives a full-physics vehicle along the line: used for the attract mode, the cool-down lap and automated testing.
export function pilot(c,T,scale=.95){
 const v=Math.max(c.vx,.5),q=c.q,bike=c.spec.kind==='bike',la=4+v*(bike?.62:.3),p=T.at(q.s+la),lx=p.cx+p.tz*p.line-c.x,lz=p.cz-p.tx*p.line-c.z,co=c.as?.arc&&v>5?c.yaw+Math.atan2(c.vy,v):c.yaw,sy=Math.sin(co),cy=Math.cos(co),f=lx*sy+lz*cy,l=lx*cy-lz*sy,k=2*l/(f*f+l*l),mu=c.mu0||c.spec.mu;let st;
 if(bike&&!c.as?.arc)st=Math.atan(k*v*v/9.81*1.05)/Math.min(1.08,Math.atan(mu*.965));else if(c.as?.arc){const s=c.spec,cp=mu*(CORE[c.as.arc]||CORE[1]).cap*(c.as.arc===2?.92:1)*(9.81+.48*(s.clf+s.clr)*v*v/s.m),wb=Math.max(4.6,s.wb*1.55)*(c.as.arc===3?.8:1);c.ai=1;st=(k*v*v+clamp(k*v-c.r,-.5,.5)*v*.15)/(cp*Math.min(1,v*v/((wb+v*.07)*cp)))}else{const s=c.spec,cap=mu*(9.81+.6*(s.clf+s.clr)*v*v/s.m),lim=Math.min(s.steer,Math.atan(s.wb*cap/Math.max(v*v,30))+.085);st=(Math.atan(s.wb*k)+clamp(k*v-c.r,-.5,.5)*.22)/lim}
 const tv=Math.min(T.at(q.s+v*.1).vt,T.at(q.s+v*.35).vt+v*.12)*scale,e=tv-v;return{steer:clamp(st,-1,1),thr:clamp(e*.7,0,1),brk:clamp(-e*.4,0,1)}}
