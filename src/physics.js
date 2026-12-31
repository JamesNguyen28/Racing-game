import{clamp,lerp,damp,smooth,table,wrapAng}from'./util.js';
import{COMPOUNDS}from'./conditions.js';
const G=9.81,PEAK=1.7320508;// tan(60 deg): force curve sin(1.5*atan(PEAK*r)) tops out at normalised slip r=1
const curve=r=>Math.sin(1.5*Math.atan(PEAK*r));
export const tempGrip=(T,c)=>{const e=Math.abs(T-c.opt)/c.win;return e<.6?1:Math.max(.72,1-.13*(e-.6)**1.5)};
const newTyre=(T)=>({Ts:T,Tc:T,wear:0,w:0,Fz:3000,slip:0,sr:0,sa:0,sat:0,grip:1,Fx:0,Fy:0,surf:0});
class Vehicle{
 constructor(spec,track,cond,assist){this.spec=spec;this.T=track;this.C=cond;this.as=assist;this.setTyre('medium');this.nos=1;this.nosOn=0;this.nosK=0;this.damage=0;this.odo=0;this.warm=0;this.reset(0,0)}
 setTyre(id){this.tyre=id;this.cp=COMPOUNDS[id];const t=lerp(this.C.air,this.cp.opt,.72);this.w=[0,1,2,3].map(()=>newTyre(t))}
 surfaceAt(q,d){const a=Math.abs(d);if(a<q.hw+(this.T.def.city||this.T.def.mt?.4:1.15))return a>q.hw-.1?1:0;// 0 road,1 kerb,2 grass,3 gravel
  if(this.T.def.city||this.T.def.mt)return 1;const out=-Math.sign(q.k)===Math.sign(d);return out&&Math.abs(q.k)>.0045&&a>q.hw+4?3:2}
 // shared: friction at a contact patch
 mu(t,q,d,v){const s=this.surfaceAt(q,d),c=this.C;let g=this.cp.mu*tempGrip(t.Ts*.55+t.Tc*.45,this.cp)*(1-.24*smooth(.35,1,t.wear));
  const w=c.waterAt(q.s,d,q.line);t.water=this.inTunnel(q.s)?0:w;
  if(s===0)g*=this.inTunnel(q.s)?1:c.grip(this.cp,q.s,d,q.line,q.hw,v);else if(s===1)g*=(this.inTunnel(q.s)?1:c.grip(this.cp,q.s,d,q.line,q.hw,v))*(w>.15?.82:.97);
  else{const m=Math.min(1,c.water*.8);g=s===2?lerp(.46,.24,m):lerp(.5,.42,m);if(c.snowD>.05)g=Math.min(g,.22)}
  t.surf=s;t.grip=g;return this.spec.mu*g}
 inTunnel(s){const t=this.T.tunnel;return!!t&&s>t[0]&&s<t[1]}
 heat(t,power,v,dt,load){const c=this.C,wet=Math.min(1.6,t.water||0),k=this.spec.kind==='bike'?2.2:1;
  const amb=lerp(c.air,c.track,.45),cool=(.018+.0011*v)*(1+wet*.75)*(t.surf===2?1.4:1)*(c.snowD>.2?1.25:1);
  t.Ts+=dt*((power*k*this.hk+load*v*.0105*k)/this.hc-(t.Ts-amb)*cool-(t.Ts-t.Tc)*.3);t.Tc+=dt*((t.Ts-t.Tc)*.045-(t.Tc-amb)*.0012);t.Ts=clamp(t.Ts,-20,240);
  const over=Math.max(0,t.Ts-this.cp.opt-this.cp.win)*.03,dry=(this.tyre==='wet'||this.tyre==='inter'||this.tyre==='snow')&&wet<.12&&c.snowD<.1?2.2:1;t.wear=Math.min(1,t.wear+dt*this.as.wear*this.cp.wear*dry*(power*k*1.1e-8*(1+over)+v*2e-7))}
 // Nitro: a full bottle lasts 4.5 s. It refills slowly on the move, faster in another car's slipstream.
 nitro(dt,inp,v){const on=this.as.nitro&&inp.nos&&inp.thr>.25&&this.gear>0&&!inp.hold&&!this.crashed&&(this.nosOn?this.nos>0:this.nos>.08);this.nosOn=on?1:0;this.nos=clamp(this.nos+(on?-dt/4.5:v>8?dt/40*(1+1.6*(this.draft||0)):0),0,1);this.nosK=damp(this.nosK,this.nosOn,on?10:7,dt);return this.nosK}
 torqueAt(r){const s=this.spec;return r>s.max?0:table(s.torque,r)}
 autoshift(dt,drvV){const s=this.spec;this.shiftT=Math.max(0,this.shiftT-dt);this.shiftCd=Math.max(0,(this.shiftCd||0)-dt);if(!this.as.auto||this.shiftT>0)return;
  const g=this.gear;if(g>0&&this.rpm>s.max*.965&&g<s.gears.length&&this.shiftCd<=0&&this.vx>4)this.shift(1);
  else if(g>1){const r=drvV/s.R*s.gears[g-2]*s.fd*9.549;if(r<s.max*(this.thr>.6?.68:.8)&&this.shiftCd<=0)this.shift(-1)}}
 shift(d){const n=this.spec.gears.length,g=clamp(this.gear+d,this.gear===0&&d<0?-1:(this.vx<2?-1:1),n);if(g===this.gear||this.shiftT>0)return;this.gear=g===0?(d>0?1:-1):g;this.shiftT=this.spec.shift??.05;this.shiftCd=d>0?.28:.16;this.onshift?.(d)}
}
export const ARC=1.16;// arcade tyres hold this much more than the simulated ones
export class Car extends Vehicle{
 constructor(...a){super(...a)}
 reset(s,d,v=0){const p=this.T.pos(s,d);this.hc=1;Object.assign(this,{x:p.x,z:p.z,y:p.y,yaw:p.yaw,vx:v,vy:0,r:0,delta:0,thr:0,brk:0,gear:1,rpm:this.spec.idle,shiftT:0,ax:0,ay:0,pitch:0,roll:0,hint:p.o.i,crashed:0,hit:0,bump:0,slopeP:0,bankR:0,spin:0});this.hk=.00026;this.hc=1;
  this.q=this.T.locate(this.x,this.z,this.hint);if(v>5)while(this.gear<this.spec.gears.length&&v/this.spec.R*this.spec.gears[this.gear-1]*this.spec.fd*9.549>this.spec.max*.85)this.gear++;for(const w of this.w||[])w.w=v/this.spec.R;this.rot=[0,0,0,0];this.dA=this.dR=this.drift=this.dT=this.dX=this.sst=0}
 step(dt,inp){if(this.as.arc)return this.arcade(dt,inp);
  const s=this.spec,T=this.T,C=this.C,as=this.as,m=s.m,W=this.w;const v=Math.hypot(this.vx,this.vy);
  const q=this.q=T.locate(this.x,this.z,this.hint);this.hint=q.i;
  // --- driver inputs
  const a=s.cgf*s.wb,b=s.wb-a;// a: cg->front axle
  const muNow=this.mu0||s.mu,latCap=muNow*(G+.6*(s.clf+s.clr)*v*v/m);const ideal=Math.atan(s.wb*latCap/Math.max(v*v,30))+.085;
  const lim=as.steer?Math.min(s.steer,ideal*(1+.35*(1-as.steer))):s.steer;let tgt=inp.steer*lim;
  if(as.steer&&v>6){const beta=Math.atan2(this.vy,Math.abs(this.vx));tgt=clamp(tgt+beta*.55*as.steer*(Math.abs(beta)>.05?1:.4),-s.steer,s.steer)}
  this.delta+=clamp(tgt-this.delta,-dt*(as.steer?2.6:5),dt*(as.steer?2.6:5));
  let thr=inp.thr,brk=inp.brk;if(this.gear===-1)[thr,brk]=[brk,thr];
  if(as.auto){if(this.gear>0&&brk>.1&&this.vx<.6&&inp.thr<.1){this.stopT=(this.stopT||0)+dt;if(this.stopT>.35)this.gear=-1}else if(this.gear===-1&&inp.thr>.1&&this.vx>-1.2){this.gear=1}else if(brk<.1)this.stopT=0}
  this.thr=thr;this.brk=brk;
  // --- loads
  const comp=clamp(1+q.kv*this.vx*this.vx/G,.25,2.2);this.comp=comp;const rho=1.2,dyn=.5*rho*v*v,dmg=1-.35*this.damage;
  const Lf=dyn*s.clf*dmg*(1-.25*(this.draft||0)),Lr=dyn*s.clr*dmg,mg=m*G*comp;const dLong=m*this.ax*s.cgh/s.wb,dLat=m*this.ay*s.cgh/s.track;
  const Ff=mg*b/s.wb+Lf-dLong,Fr=mg*a/s.wb+Lr+dLong,rf=.56;
  const kb=this.bump;W[0].Fz=Math.max(60,Ff/2-dLat*rf);W[1].Fz=Math.max(60,Ff/2+dLat*rf);W[2].Fz=Math.max(60,Fr/2-dLat*(1-rf));W[3].Fz=Math.max(60,Fr/2+dLat*(1-rf));// 0 FL 1 FR 2 RL 3 RR ; +ay = left accel loads right
  // --- drivetrain
  const wr=(W[2].w+W[3].w)/2;this.autoshift(dt,Math.max(wr*s.R*.35+Math.max(0,this.vx)*.65,0));
  const gr=this.gear===-1?-3.2*s.fd:s.gears[this.gear-1]*s.fd;let er=Math.abs(wr*gr)*9.549;const launch=this.gear<=1&&this.gear!==0&&er<s.max*.5;
  const want=launch?Math.max(er,lerp(s.idle,s.max*.5,thr)):Math.max(er,s.idle*.8);this.rpm=damp(this.rpm,want+(this.shiftT>0?-400:0),launch?9:28,dt);
  const nk=this.nitro(dt,inp,v);let Te=0;if(this.shiftT<=0&&!inp.hold){Te=this.torqueAt(this.rpm)*thr*(1-.25*this.damage)*(1+.6*nk);if(er>s.max)Te=-60;else if(thr<.05&&er>s.idle*1.2)Te=-.16*table(s.torque,s.max*.6)*er/s.max}
  if(inp.hold)this.rpm=damp(this.rpm,lerp(s.idle,s.max*.62,inp.thr)+Math.sin(performance.now()*.03)*150*inp.thr,6,dt);
  let Tw=Te*gr*.92;// traction control
  this.tcOn=0;if(as.tc&&Te>0){const sl=Math.max(W[2].sr,W[3].sr)*Math.sign(gr);const l=lerp(1.9,1.0,as.tc);if(sl>l){const cut=clamp(1-(sl-l)*2.2,.04,1);Tw*=cut;this.tcOn=1}const beta=Math.abs(Math.atan2(this.vy,Math.max(3,Math.abs(this.vx))));if(as.esc&&beta>.1)Tw*=clamp(1-(beta-.1)*3.5*as.esc,.15,1)}
  const tf=Tw>0?s.awd*smooth(20,40,v)+(s.awd?.04:0):0,lock=(W[2].w-W[3].w)*(thr>.1?90:45);
  const drv=[Tw*tf/2,Tw*tf/2,Tw*(1-tf)/2-lock,Tw*(1-tf)/2+lock];
  const Bmax=m*G*s.mu*s.R*1.32*s.brake;const hb=inp.hb?1:0;
  const cd=Math.cos(this.delta),sd=Math.sin(this.delta);let FX=0,FY=0,MZ=0,muS=0;this.absOn=0;this.slipMax=0;this.off=0;
  const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw);this.kerb=0;
  for(let i=0;i<4;i++){
   const w=W[i],f=i<2,lx=f?a:-b,ly=(i%2?-1:1)*s.track/2;// body frame: x fwd, y left
   const wx=this.x+sy*lx+cy*ly,wz=this.z+cy*lx-sy*ly;const d=(wx-q.cx)*q.tz-(wz-q.cz)*q.tx;const mu=this.mu(w,q,d,v)*(f?1:s.rg||1);muS+=mu*w.Fz;
   if(w.surf>1)this.off++;if(w.surf===1&&!T.def.city&&!T.def.mt||w.surf===1&&Math.abs(d)<q.hw+.5)this.kerb++;
   let ux=this.vx-this.r*ly,uy=this.vy+this.r*lx;if(f){const t=ux*cd+uy*sd;uy=-ux*sd+uy*cd;ux=t}
   const av=Math.abs(ux),loadS=1-.05*(w.Fz/(m*G/4)-1);// load sensitivity
   const pk=.095*(w.surf>1?2.2:C.snowD>.2?1.9:1),pa=.125*(w.surf>1?1.8:C.snowD>.2?1.7:1);const den=Math.max(av,2.6);
   const D=mu*w.Fz*clamp(loadS,.55,1.15);const lat=Math.atan2(uy,Math.max(av,1.6))/pa;
   let brT=Bmax*brk*(f?s.bb:1-s.bb)/2*(1-.2*this.damage);if(hb&&!f)brT+=Bmax*.4;
   const J=1.35,sr0=(w.w*s.R-ux)/den/pk;if(as.abs&&brk>0&&sr0*Math.sign(ux||1)<-1.05&&v>3){const x=clamp(1-(Math.abs(sr0)-1.05)*3,.05,1);brT*=x;this.absOn=1}
   // implicit wheel-speed update keeps the stiff slip loop stable at this step size
   const rho0=Math.hypot(sr0,lat),g0=rho0>1e-4?D*curve(rho0)/rho0:D*1.5*PEAK,dF=g0*s.R/den/pk;
   let wn=(w.w+dt/J*(drv[i]-s.R*(g0*(-ux/den/pk))))/(1+dt/J*s.R*dF);const bd=dt/(J+dt*s.R*dF)*brT;wn=Math.abs(wn)<=bd?0:wn-Math.sign(wn)*bd;if(brT>0&&bd>0&&wn===0&&av>4&&as.abs)wn=ux/s.R*.86;w.w=wn;
   const sr=(wn*s.R-ux)/den/pk,rh=Math.hypot(sr,lat),k=rh>1e-4?D*curve(rh)/rh:0;let fx=k*sr,fy=-k*lat;if(v<1.2){const z=v/1.2;fy=fy*z-this.vy*m*2*(1-z);if(thr<.05||inp.hold)fx=fx*z-ux*m*2*(1-z)}
   if(w.surf>1){const drag=(w.surf===3?.3:.05)*w.Fz*Math.min(1,av/3);fx-=Math.sign(ux)*drag}
   w.sr=sr;w.sa=lat;w.sat=rh;w.slip=Math.max(0,rh-1);w.Fx=fx;w.Fy=fy;this.slipMax=Math.max(this.slipMax,rh*(av>4||Math.abs(wn*s.R)>6?1:0));
   this.heat(w,(Math.abs(fx*(wn*s.R-ux))+Math.abs(fy*uy)),v,dt,w.Fz*.001);
   const X=f?fx*cd-fy*sd:fx,Y=f?fx*sd+fy*cd:fy;FX+=X;FY+=Y;MZ+=lx*Y-ly*X;this.rot[i]=(this.rot[i]+wn*dt)%(Math.PI*2);
  }
  this.mu0=muS/(W[0].Fz+W[1].Fz+W[2].Fz+W[3].Fz);
  const drag=dyn*s.cda*(1-.32*(this.draft||0))+.013*m*G;FX-=Math.sign(this.vx)*Math.min(drag,Math.abs(this.vx)*m*2)+0;
  // gravity on gradient and banking
  const hx=sy*q.tx+cy*q.tz,hl=cy*q.tx-sy*q.tz;FX-=m*G*(q.slope*hx);FY-=m*G*(q.slope*hl);FY+=m*G*q.bank*hx*.9;
  if(C.cur.storm>.3)FY+=C.cur.storm*Math.sin(performance.now()*.0011)*Math.sin(performance.now()*.00037)*260*Math.min(1,v/40);
  if(as.esc&&v>8&&!hb){const rt=clamp(this.vx*this.delta/(s.wb*(1+v*v*.0003)),-latCap/v,latCap/v),over=Math.abs(this.r)>Math.abs(rt)||this.r*rt<0;MZ+=(over?1:.25)*clamp((rt-this.r)*s.Iz*3.2*as.esc,-s.Iz*3.5,s.Iz*3.5)*Math.min(1,this.mu0)}
  if(inp.hold&&v<3){FX=-this.vx*m*8;FY=-this.vy*m*8}
  const ax=FX/m,ay=FY/m;this.vx+=(ax+this.vy*this.r)*dt;this.vy+=(ay-this.vx*this.r)*dt;this.r+=MZ/s.Iz*dt;if(v<1.5)this.r*=1-dt*6;
  this.ax=damp(this.ax,ax,14,dt);this.ay=damp(this.ay,ay,14,dt);this.yaw=wrapAng(this.yaw+this.r*dt);
  this.x+=(sy*this.vx+cy*this.vy)*dt;this.z+=(cy*this.vx-sy*this.vy)*dt;this.odo+=v*dt;
  this.speed=v;this.wall(q,s.wid/2,s.len/2-.25);
  // --- body attitude (visual, but driven by the real loads)
  const soft=s.id==='gt'?1:.45;this.pitch=damp(this.pitch,clamp(-this.ax*.0022*soft,-.03,.03),9,dt);this.roll=damp(this.roll,clamp(this.ay*.0026*soft,-.045,.045),9,dt);
  this.slopeP=damp(this.slopeP,Math.atan(q.slope*hx-q.bank*hl),30,dt);this.bankR=damp(this.bankR,Math.atan(q.bank*hx+q.slope*hl),20,dt);
  const rough=(this.kerb?.5:0)+(this.off?1:0);this.bump=damp(this.bump,rough*(Math.random()-.5)*Math.min(1,v/20),40,dt);this.y=q.y;
 }
 // Arcade handling. The state is the direction of travel plus the angle A between the nose and that direction, so the car cannot spin.
 // Handbrake (or brake and throttle together) with steering starts a drift; steering sets angle and line, countersteer or lifting off ends it.
 arcade(dt,inp){
  const s=this.spec,T=this.T,C=this.C,as=this.as,m=s.m,W=this.w,q=this.q=T.locate(this.x,this.z,this.hint);this.hint=q.i;
  const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),a=s.cgf*s.wb,b=s.wb-a,v0=Math.hypot(this.vx,this.vy),rev=this.vx<-.3||this.gear===-1&&v0<3;this.odo+=v0*dt;
  let thr=inp.thr,brk=inp.brk;if(this.gear===-1)[thr,brk]=[brk,thr];
  if(as.auto){if(this.gear>0&&brk>.1&&this.vx<.6&&inp.thr<.1){this.stopT=(this.stopT||0)+dt;if(this.stopT>.35)this.gear=-1}else if(this.gear===-1&&inp.thr>.1&&this.vx>-1.2)this.gear=1;else if(brk<.1)this.stopT=0}
  this.thr=thr;this.brk=brk;this.sst=damp(this.sst,inp.steer,18,dt);const st=this.sst,hb=inp.hb?1:0;
  const comp=this.comp=clamp(1+q.kv*v0*v0/G,.4,2),dyn=.6*v0*v0,dmg=1-.35*this.damage,down=dyn*(s.clf+s.clr)*dmg*(1-.12*(this.draft||0)),N=m*G*comp+down;
  // grip under each wheel
  let mu=0;this.off=0;this.kerb=0;for(let i=0;i<4;i++){const w=W[i],lx=i<2?a:-b,ly=(i%2?-1:1)*s.track/2,wx=this.x+sy*lx+cy*ly,wz=this.z+cy*lx-sy*ly,d=(wx-q.cx)*q.tz-(wz-q.cz)*q.tx;let g=this.mu(w,q,d,v0);if(w.surf>1){this.off++;g*=1.3}else if(w.surf===1&&(!T.def.city&&!T.def.mt||Math.abs(d)<q.hw+.5))this.kerb++;mu+=g/4;w.Fz=Math.max(60,N/4)}this.mu0=mu;
  const cap=mu*ARC*(m*G*comp+down*.92)/m;
  // engine and brakes
  const rs=this.dA?1+Math.min(.45,Math.abs(this.dA)*.7)*thr:1;this.autoshift(dt,Math.max(0,this.vx)*rs);const gr=this.gear===-1?3.2*s.fd:s.gears[this.gear-1]*s.fd,er=v0/s.R*gr*9.549,launch=this.gear<=1&&er<s.max*.5;
  this.rpm=damp(this.rpm,inp.hold?lerp(s.idle,s.max*.62,inp.thr)+Math.sin(performance.now()*.03)*150*inp.thr:Math.min(s.max,Math.max(launch?lerp(s.idle,s.max*.55,thr):s.idle,er*rs))+(this.shiftT>0?-400:0),launch?9:24,dt);
  const nk=this.nitro(dt,inp,v0);let F=0;if(this.shiftT<=0&&!inp.hold&&er<s.max*1.01)F=this.torqueAt(Math.min(s.max,Math.max(er,launch?s.max*.5:s.idle)))*thr*(1-.25*this.damage)*(1+.6*nk)*gr*.92/s.R;
  const trac=cap*m*.8;this.tcOn=0;const spin=F>trac?F/trac-1:0;if(spin>0){F=trac;this.tcOn=1}if(thr<.05&&v0>4)F-=.075*m*G*er/s.max;
  const bmax=Math.min(cap,mu*G*(1.15+1.1*down/(m*G)))*m*s.brake*(1-.2*this.damage);let B=brk*bmax;this.absOn=brk>.92&&v0>6?1:0;
  // drift state
  const D0=this.drift,dry=mu/s.mu,ok=v0>11&&this.gear>0&&!inp.hold&&this.off<4;this.dX=Math.max(0,(this.dX||0)-dt);
  if(!D0&&ok&&this.dX<=0&&Math.abs(st)>.22&&(hb||brk>.25&&thr>.5)){this.drift=Math.sign(st);this.dT=0;this.dE=0}
  let D=this.drift,tgt,ay;const inn=st*D;
  if(D){this.dT+=dt;const lift=thr<.15&&!hb,out=inn<-.55&&!hb;this.dE=(this.dE||0)+(lift||out?dt:inn<.12&&!hb&&this.dT>.5?dt*.55:-this.dE*Math.min(1,dt*6));
   if(!ok||v0<9||this.dE>.32||brk>.6&&!hb&&thr<.3){this.drift=D=0;this.dX=.12}}
  const hold=Math.min(1,v0*v0/((5.2+v0*.12)*cap));// at walking pace the steering lock, not grip, sets the radius
  if(D){const w=smooth(9,16,v0);tgt=D*w*clamp(.36+.34*inn+.06*(thr-.5)+(hb?.12:0)+(1-dry)*.1,.1,.86);ay=D*cap*hold*clamp(.48+.55*inn,-.12,1.03);B+=hb*m*2.2;B*=.75;
   F*=Math.max(.8,Math.cos(this.dA));B+=m*cap*.17*Math.abs(Math.sin(this.dA))*(thr>.5?.75:1.25)}
  else{const lg=Math.min(1,Math.abs(F-B)/(m*cap)),c=cap*Math.sqrt(1-.42*lg*lg);ay=st*c*hold;tgt=v0>4&&!rev?st*(.03+.05*smooth(.6,1,Math.abs(st))*smooth(12,30,v0)+(1-dry)*.12):0;if(hb&&v0>1)B+=m*cap*.4}
  // nose angle: a sprung, slightly underdamped swing into the slide and a firm catch out of it
  const k=D?6.2:8.5,z=D?.82:1.05;if(rev||v0<3){this.dA=damp(this.dA,0,14,dt);this.dR=0}else{this.dR+=((tgt-this.dA)*k*k-2*z*k*this.dR)*dt;this.dA=clamp(this.dA+this.dR*dt,-1.05,1.05)}
  // speed along the direction of travel
  const roll=.013*m*G,drag=dyn*s.cda*(1-.32*(this.draft||0))+roll*Math.min(1,v0)+(this.off?(W.some(w=>w.surf===3)?.3:.075)*m*G*this.off/4*Math.min(1,v0/4):0),hx=sy*q.tx+cy*q.tz,hl=cy*q.tx-sy*q.tz,grade=m*G*q.slope*hx;
  let V;if(rev||this.gear===-1){let u=this.vx+(-F-grade)/m*dt;const br=(B+drag)/m*dt;u=Math.abs(u)<=br&&F<1?0:u-Math.sign(u)*Math.min(Math.abs(u),br);if(u<-14)u=-14;V=u}
  else{const net=F-grade,br=B+drag;V=v0+net/m*dt;V=Math.max(0,V-br/m*dt);if(inp.hold)V=0}
  // turn the direction of travel, then hang the nose off it
  let wc,course=this.yaw-this.dA;
  if(this.gear===-1||rev){wc=V*Math.tan(st*s.steer*.95)/s.wb;this.r=wc;this.yaw=wrapAng(this.yaw+wc*dt);this.vx=V;this.vy=0}
  else{if(v0>3)course=this.yaw+Math.atan2(this.vy,Math.max(.1,this.vx));ay+=G*q.bank*hx*.35*(1-Math.abs(st));wc=V>.4?ay/Math.max(V,1.5):0;course+=wc*dt;const y1=wrapAng(course+this.dA);this.r=clamp(wrapAng(y1-this.yaw)/dt,-4,4);this.yaw=wrapAng(this.yaw+this.r*dt);const e=wrapAng(this.yaw-course);this.vx=V*Math.cos(e);this.vy=-V*Math.sin(e)}
  const S=Math.sin(this.yaw),K=Math.cos(this.yaw);this.x+=(S*this.vx+K*this.vy)*dt;this.z+=(K*this.vx-S*this.vy)*dt;
  const al=(V-v0)/dt;this.ax=damp(this.ax,clamp(al,-40,30),12,dt);this.ay=damp(this.ay,ay,12,dt);
  this.delta=damp(this.delta,clamp(Math.atan(s.wb*wc/Math.max(V,3))*(rev?1:1.15)+st*.03-(D?this.dA*.85:0),-.62,.62),16,dt);
  // what the tyres, smoke, sound and skid marks see
  const u=Math.abs(ay)/cap,A=Math.abs(this.dA),sl=D?.35+A*1.15+(hb?.25:0):Math.max(0,u-.93)*1.3,scr=m*cap*V;this.slipMax=0;
  for(let i=0;i<4;i++){const w=W[i],f=i<2,x=f?(D?.04:Math.max(0,u-.95)*1.2)+(brk>.95?.06:0):sl+Math.min(.9,spin*.8)*(V<22?1:0);w.sat=(V>2||spin>.2?u*.92+x+(D&&!f?.12:0):0);w.slip=x;w.sr=0;w.sa=Math.sign(ay)*u;this.slipMax=Math.max(this.slipMax,w.sat);
   const wv=V/s.R*(f?1:hb&&D?.35:rs)*(1+(f?0:Math.min(2,spin)*(launch?1:0)));w.w=damp(w.w,wv,30,dt);this.rot[i]=(this.rot[i]+w.w*dt)%(Math.PI*2);this.heat(w,scr*(.012*u*u+.02*brk*.5+(f?0:A*.05)),v0,dt,w.Fz*.001)}
  this.speed=Math.abs(V);const vb=this.speed;this.wall(q,s.wid/2,s.len/2-.25);
  if(this.hit>=.02&&Math.hypot(this.vx,this.vy)<vb*.999){// glance off barriers: keep most of the speed and follow the wall
   const along=wrapAng(Math.atan2(q.tx,q.tz)+(Math.cos(this.yaw-Math.atan2(q.tx,q.tz))<0?Math.PI:0)-this.yaw),v1=Math.hypot(this.vx,this.vy);if(!rev&&v1>3&&Math.abs(along)<1){const g=Math.min(vb*.985,Math.max(v1,vb*Math.cos(along)*.97)),e=along*.12;this.yaw=wrapAng(this.yaw+e);this.vx=g;this.vy=0;this.dA=this.dR=0;this.drift=0;this.dX=.4;this.r=0}}
  this.pitch=damp(this.pitch,clamp(-this.ax*.0026,-.035,.035)*(s.id==='gt'?1:.5),8,dt);this.roll=damp(this.roll,clamp(this.ay*.0032,-.06,.06)*(s.id==='gt'?1:.45),8,dt);
  this.slopeP=damp(this.slopeP,Math.atan(q.slope*hx-q.bank*hl),30,dt);this.bankR=damp(this.bankR,Math.atan(q.bank*hx+q.slope*hl),20,dt);
  const rough=(this.kerb?.5:0)+(this.off?1:0);this.bump=damp(this.bump,rough*(Math.random()-.5)*Math.min(1,v0/20),40,dt);this.y=q.y}
 wall(q,hw,hl){
  this.hit=Math.max(0,this.hit-.02);const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw);
  for(const[fx,fy]of[[hl,hw],[hl,-hw],[-hl,hw],[-hl,-hw]]){const px=this.x+sy*fx+cy*fy,pz=this.z+cy*fx-sy*fy,d=(px-q.cx)*q.tz-(pz-q.cz)*q.tx;const o=d>q.wl?d-q.wl:d<-q.wr?d+q.wr:0;if(!o)continue;
   const sg=Math.sign(o),nx=q.tz*sg,nz=-q.tx*sg;this.x-=nx*Math.abs(o);this.z-=nz*Math.abs(o);
   const bx=sy*nx+cy*nz,by=cy*nx-sy*nz;// wall normal in body frame
   const vn=(this.vx-this.r*fy)*bx+(this.vy+this.r*fx)*by;if(vn>0){const s=this.spec,arm=fx*by-fy*bx,j=1.18*vn/(1/s.m+arm*arm/s.Iz);this.vx-=j/s.m*bx;this.vy-=j/s.m*by;this.r-=j*arm/s.Iz*.8;
    const tx=-by,ty=bx,vt=this.vx*tx+this.vy*ty,f=Math.min(Math.abs(vt),.28*j/s.m);this.vx-=Math.sign(vt)*f*tx;this.vy-=Math.sign(vt)*f*ty;
    if(vn>1.2){this.hit=Math.min(1,vn/14);this.onhit?.(vn,px,pz);if(this.as.damage)this.damage=Math.min(1,this.damage+Math.max(0,vn-4)*.012)}}}
 }
}
export class Bike extends Vehicle{
 reset(s,d,v=0){const p=this.T.pos(s,d);Object.assign(this,{x:p.x,z:p.z,y:p.y,yaw:p.yaw,vx:v,vy:0,r:0,lean:0,lr:0,delta:0,thr:0,brk:0,gear:1,rpm:this.spec.idle,shiftT:0,ax:0,ay:0,pitch:0,pr:0,roll:0,hint:p.o.i,crashed:0,hit:0,bump:0,slopeP:0,bankR:0,slide:0,front:0,body:0,bt:0,dk:0});this.hk=.00026;this.hc=1;this.q=this.T.locate(this.x,this.z,this.hint);
  if(v>5)while(this.gear<this.spec.gears.length&&v/this.spec.R*this.spec.gears[this.gear-1]*this.spec.fd*9.549>this.spec.max*.85)this.gear++;this.rot=[0,0,0,0];this.crashT=0}
 step(dt,inp){
  const s=this.spec,q=this.q=this.T.locate(this.x,this.z,this.hint),C=this.C,as=this.as,W=this.w,m=s.m;this.hint=q.i;const v=Math.hypot(this.vx,this.vy),sy=Math.sin(this.yaw),cy=Math.cos(this.yaw);this.speed=v;this.odo+=v*dt;
  const hx=sy*q.tx+cy*q.tz,hl=cy*q.tx-sy*q.tz;this.comp=clamp(1+q.kv*v*v/G,.3,2);this.absOn=this.tcOn=0;
  this.slopeP=damp(this.slopeP,Math.atan(q.slope*hx-q.bank*hl),30,dt);this.bankR=damp(this.bankR,Math.atan(q.bank*hx+q.slope*hl),20,dt);
  if(this.crashed){// lowside: bike and rider slide to a stop, then get put back on track
   this.crashT+=dt;const dec=(this.off?6:4.6)*dt,k=Math.max(0,1-dec/Math.max(v,.01));this.vx*=k;this.vy*=k;this.yaw+=this.r*dt;this.r*=1-dt*.8;const c2=Math.cos(this.r*dt),s2=Math.sin(this.r*dt),vx=this.vx*c2+this.vy*s2;this.vy=-this.vx*s2+this.vy*c2;this.vx=vx;
   this.x+=(sy*this.vx+cy*this.vy)*dt;this.z+=(cy*this.vx-sy*this.vy)*dt;this.lean=damp(this.lean,Math.sign(this.lean||1)*1.42,9,dt);this.y=q.y;this.pitch=damp(this.pitch,0,5,dt);this.slipMax=v>2?1.6:0;this.rpm=damp(this.rpm,s.idle,3,dt);this.kerb=0;this.wall(q,.4,.8);
   if(this.crashT>3.1){const sp=q.s,l=q.line;this.reset(sp,clamp(l,-q.hw+2,q.hw-2),11);this.grace=2}return}
  this.grace=Math.max(0,(this.grace||0)-dt);
  const ar=as.arc?1:0,xg=ar?1.12:1,d=q.d,mf=this.mu(W[0],q,d,v)*xg*(ar&&W[0].surf>1?1.35:1),mr=this.mu(W[2],q,d,v)*xg*(ar&&W[2].surf>1?1.35:1);if(ar){const c=Math.abs(this.lean)>.2&&v>12&&inp.hb;this.dk=damp(this.dk||0,c?1:0,c?5:3.5,dt)}else this.dk=0;W[1]=W[0];W[3]=W[2];this.off=W[0].surf>1?4:0;this.kerb=W[0].surf===1?2:0;const g=G*this.comp;
  this.thr=inp.thr;this.brk=inp.brk;const muA=Math.min(mf,mr*1.05);this.mu0=muA;
  // --- longitudinal
  this.autoshift(dt,v);if(this.gear<1)this.gear=1;const gr=s.gears[this.gear-1]*s.fd,er=v/s.R*gr*9.549,launch=this.gear===1&&er<s.max*.5;
  this.rpm=damp(this.rpm,inp.hold?lerp(s.idle,s.max*.6,inp.thr):launch?Math.max(er,lerp(s.idle,s.max*.55,inp.thr)):Math.max(er*(1+Math.max(0,this.slide)*.12),s.idle),launch?9:28,dt);
  const nk=this.nitro(dt,inp,v);let Fe=0;if(this.shiftT<=0&&!inp.hold&&er<s.max*1.01)Fe=this.torqueAt(this.rpm)*inp.thr*gr*.92/s.R*(1+.45*nk);if(inp.thr<.05&&v>4)Fe-=.1*m*g*er/s.max;
  const drag=.6*v*v*s.cda*(1-.3*(this.draft||0))+.015*m*G*Math.min(1,v)+(this.off?(W[0].surf===3?.34:.09)*m*G*Math.min(1,v/3):0);
  const latU=Math.max(Math.abs(this.ay),Math.abs(g*Math.tan(clamp(this.lean,-1.2,1.2)))*(as.steer?1.04:.9))/Math.max(.5,muA*g),room=Math.sqrt(Math.max(.03,1-Math.min(1,latU)**2));
  const tract=mr*g*m*.98*room,wheelie=m*g*(s.wb*.5)/s.cgh*1.0;let a=Fe;
  if(Fe>0){if(as.tc&&Fe>tract){a=lerp(Fe,tract*.97,as.tc);this.tcOn=1}if(as.esc&&a>wheelie*.98){a=lerp(a,wheelie*.98,Math.min(1,as.esc*1.2));if(this.pitch<-.1)a=Math.min(a,wheelie*(1+Math.max(-1,(this.pitch+.1)*5)))}}
  let bf=inp.brk*m*G*1.55;const grip=(mf*.82+mr*.18)*g*m*room*(as.steer?.9:.98),stop=m*g*(s.wb*.5+.06)/s.cgh+.25*v*v*.0;if(bf>0&&as.abs){const l=Math.min(grip,stop*.985);if(bf>l){bf=l;this.absOn=1}}
  if(v<.6&&inp.thr<.05){bf=0;a=0;this.vx*=1-dt*4}
  const rearSpin=clamp(a/Math.max(1,tract)-1,0,1.4),frontLock=clamp(bf/Math.max(1,grip)-1,0,1.2);
  const acc=(Math.min(a,tract*1.02)-Math.min(bf,grip*(frontLock?.82:1))*(v>.4?1:0)-drag)/m-G*q.slope*hx;
  const vNew=Math.max(0,v+(inp.hold?-v*8:acc)*dt);
  // --- pitch: wheelie / stoppie
  const over=(a-wheelie)/(m*G),under=(bf-stop)/(m*G);let pacc=over>0?over*7:under>0?-under*7:0;if(this.pitch<0)pacc+=7;if(this.pitch>0)pacc-=5;// pitch<0 nose up
  if(this.pitch<=0&&over>0)pacc=-over*9+0;else if(this.pitch>=0&&under>0)pacc=under*8;this.pr+=pacc*dt;this.pr*=1-dt*2.2;this.pitch+=this.pr*dt;if(Math.abs(this.pitch)<.012&&over<=0&&under<=0){this.pitch=damp(this.pitch,clamp(-acc*.0016,-.02,.025),9,dt);this.pr=0}
  if(ar)this.pitch=clamp(this.pitch,-.32,.2);if((this.pitch<-1.05||this.pitch>.85)&&!this.grace)this.crash(vNew);
  // --- lean
  const phiMax=as.steer?Math.atan(muA*lerp(1,.965,as.steer)*Math.sqrt(Math.max(.1,1-(Math.min(.98,Math.abs(acc)/(muA*g)))**2*.55))):1.12;
  const lowV=smooth(1,9,v);let tgt=inp.steer*Math.min(phiMax,1.08)*lowV;const curv=inp.steer*Math.min(.42,.16+3/Math.max(v,3));
  const wn=lerp(7.5,4.2,smooth(20,85,v))*(ar?1.35:1);this.lr+=((tgt-this.lean)*wn*wn*.8-this.lr*wn*1.75)*dt;this.lr=clamp(this.lr,ar?-4.2:-2.9,ar?4.2:2.9);this.lean+=this.lr*dt;
  const want=g*Math.tan(clamp(this.lean,-1.2,1.2))*lowV+(1-lowV)*v*v*curv*.8+G*q.bank*hx*.5,cap=muA*g*Math.sqrt(Math.max(.05,1-Math.min(.97,(Math.abs(acc)/(muA*g)))**2*.6));
  let ay=want;const ex=Math.abs(want)/cap-1;// tyres past their limit: run wide, then let go
  this.front=damp(this.front,Math.max(0,ex-(as.steer?.05:0))*(as.steer?1.5:3)+frontLock*1.4,8,dt);this.slide=damp(this.slide,rearSpin*(as.tc?.5:1)+Math.max(0,ex)*1.2+this.dk*1.7,6,dt);
  if(ex>0){ay=Math.sign(want)*cap*(1-.22*Math.min(1,ex*2));this.vy+=0}
  if(!ar&&!this.grace&&v>7&&(this.front>1.15||Math.abs(this.slide)>1.25)){this.crash(vNew);return}
  this.r=v>.3?damp(this.r,ay/Math.max(v,2.2)+(ar?0:Math.sign(this.lean)*this.slide*.25*Math.min(1,v/15)),18,dt):0;this.yaw=wrapAng(this.yaw+this.r*dt);
  let beta=clamp(-Math.sign(this.lean)*this.slide*(ar?.24:.16),-.46,.46);if(ar)this.yaw=wrapAng(this.yaw-clamp(beta-(this.bt||0),-3*dt,3*dt));if(ar)beta=this.bt=(this.bt||0)+clamp(beta-(this.bt||0),-3*dt,3*dt);this.vx=vNew*Math.cos(beta);this.vy=vNew*Math.sin(beta);
  // heading follows the velocity vector: subtract side-slip so path curvature equals ay/v
  this.ax=damp(this.ax,acc,12,dt);this.ay=ay;this.delta=damp(this.delta,clamp(Math.atan(s.wb*ay/Math.max(v*v,12))*1.1-this.slide*Math.sign(this.lean)*.12,-.5,.5),12,dt);
  this.x+=(sy*this.vx+cy*this.vy)*dt;this.z+=(cy*this.vx-sy*this.vy)*dt;this.y=q.y;
  const u=Math.min(1.6,Math.hypot(ay,acc)/Math.max(1,muA*g));this.slipMax=u*.9+this.slide*1.2+this.front;const P=m*Math.hypot(ay,acc)*v*.055*u;
  W[0].Fz=m*g/2-m*acc*s.cgh/s.wb;W[2].Fz=m*g/2+m*acc*s.cgh/s.wb;W[0].sat=u*.9+this.front;W[2].sat=u*.9+this.slide;W[0].slip=this.front+frontLock;W[2].slip=this.slide;this.heat(W[0],P*.55*(acc<0?1.35:.9),v,dt,W[0].Fz*.001);this.heat(W[2],P*.62*(acc>0?1.35:.9)+rearSpin*9e3,v,dt,W[2].Fz*.001);
  W[0].w=W[2].w=v/s.R;W[2].w*=1+this.slide*.3;this.rot[0]=(this.rot[0]+W[0].w*dt)%6.28319;this.rot[2]=(this.rot[2]+W[2].w*dt)%6.28319;
  this.body=damp(this.body,clamp(this.lean*1.2+inp.steer*.25,-1,1),5,dt);this.roll=0;const rough=(this.kerb?.6:0)+(this.off?1:0);this.bump=damp(this.bump,rough*(Math.random()-.5)*Math.min(1,v/20),40,dt);this.wall(q,.35,.8)}
 crash(v){if(this.crashed||this.grace)return;this.crashed=1;this.crashT=0;this.r+=(Math.random()-.5)*2+Math.sign(this.lean)*1.4;this.oncrash?.(v)}
 wall(q,hw){this.hit=Math.max(0,this.hit-.02);const o=q.d>q.wl-hw?q.d-q.wl+hw:q.d<-q.wr+hw?q.d+q.wr-hw:0;if(!o)return;const sg=Math.sign(o),nx=q.tz*sg,nz=-q.tx*sg;this.x-=nx*Math.abs(o);this.z-=nz*Math.abs(o);
  const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),bx=sy*nx+cy*nz,by=cy*nx-sy*nz,vn=this.vx*bx+this.vy*by;if(vn<=0)return;this.vx-=1.15*vn*bx;this.vy-=1.15*vn*by;if(vn>1){this.hit=Math.min(1,vn/10);this.onhit?.(vn,this.x,this.z)}
  if(!this.crashed){if(vn>(this.as.arc?11:5.5)&&!this.grace)this.crash(vn);else{const al=wrapAng(Math.atan2(q.tx,q.tz)-this.yaw);this.yaw+=clamp(al,-.1,.1);const sp=Math.hypot(this.vx,this.vy)*.99;this.vx=sp;this.vy=0;this.lean*=.8}}}
}
// what the AI (and the braking guide) can expect from a vehicle right now
export function capability(spec,mu,arc){const s=spec,m=s.m,bike=s.kind==='bike',A=.6*(s.clf+s.clr)/m,M=mu*s.mu*(arc?(s.kind==='bike'?1.1:ARC*.97):1);const pw=[];const top=(()=>{for(let v=30;v<110;v+=.5){if(force(v)/m<.6*s.cda*v*v/m+.2)return v}return 110})();
 function force(v){let b=0;for(const g of s.gears){const r=v/s.R*g*s.fd*9.549;if(r<s.max)b=Math.max(b,table(s.torque,Math.max(r,s.max*.4))*g*s.fd*.92/s.R)}return b}
 for(let v=0;v<=110;v+=2)pw.push(force(v)/m-.6*s.cda*v*v/m);
 const N=v=>M*(G+A*v*v)*Math.max(.6,1-.05*A*v*v/G);
 return{top:Math.min(top,100),lat:v=>N(v)*(bike?.95:.9),brk:v=>Math.min(N(v)*.9,bike?10.6:99)+.6*s.cda*v*v/m,acc:v=>{const i=clamp(v/2,0,54.9),f=Math.floor(i),p=lerp(pw[f],pw[f+1],i-f);return Math.min(p,N(v)*(bike?.62:s.awd?.68:s.tract||.58))}}}
