import{clamp,lerp,smooth,damp,puddle,table}from'./util.js';
export const SEASONS=['spring','summer','autumn','winter'];
export const WEATHERS={clear:{n:'Clear',cloud:.12,rain:0,fog:0},cloudy:{n:'Cloudy',cloud:.5,rain:0,fog:0},overcast:{n:'Overcast',cloud:.95,rain:0,fog:.08},fog:{n:'Fog',cloud:.8,rain:0,fog:1},drizzle:{n:'Drizzle',cloud:.9,rain:.22,fog:.15},rain:{n:'Rain',cloud:1,rain:.6,fog:.22},storm:{n:'Storm',cloud:1,rain:1,fog:.3,storm:1},snow:{n:'Snow',cloud:.92,rain:0,snow:1,fog:.28},blizzard:{n:'Snowstorm',cloud:1,rain:0,snow:1,fog:.42,gale:1}};
// Tyre compounds. wet: grip multiplier against water depth in mm; snow: grip multiplier on settled snow.
export const COMPOUNDS={
 soft:{n:'Soft',c:'#e5352b',mu:1.0,opt:88,win:24,wear:1.9,wet:[[0,1],[.15,.86],[.5,.66],[1.2,.52],[3,.38]],snow:.17,aqua:.55},
 medium:{n:'Medium',c:'#f2c21a',mu:.965,opt:94,win:28,wear:1,wet:[[0,1],[.15,.85],[.5,.65],[1.2,.51],[3,.37]],snow:.17,aqua:.55},
 hard:{n:'Hard',c:'#f3f3f0',mu:.93,opt:102,win:32,wear:.6,wet:[[0,1],[.15,.83],[.5,.63],[1.2,.49],[3,.36]],snow:.16,aqua:.55},
 inter:{n:'Intermediate',c:'#37b34a',mu:.96,opt:66,win:26,wear:1.4,wet:[[0,.93],[.15,.93],[.5,.87],[1.2,.75],[3,.6]],snow:.28,aqua:.8},
 wet:{n:'Full wet',c:'#2f7de1',mu:.96,opt:52,win:26,wear:1.6,wet:[[0,.86],[.15,.87],[.5,.86],[1.2,.83],[3,.74]],snow:.36,aqua:1.05},
 snow:{n:'Winter',c:'#a9c8dc',mu:.9,opt:28,win:30,wear:2,wet:[[0,.8],[.15,.77],[.5,.72],[1.2,.66],[3,.56]],snow:.56,aqua:.85}};
const pick=a=>a[Math.floor(Math.random()*a.length)];
export class Conditions{
 constructor(def){this.def=def;this.set({season:'summer',weather:'clear',time:15,dynamic:false,speed:1})}
 // any field may be 'random'
 static resolve(o,def){const r={...o};if(r.season==='random')r.season=pick(SEASONS);if(r.weather==='random'){const w=['clear','clear','cloudy','cloudy','overcast','fog','drizzle','rain','storm'];if(r.season==='winter'&&def.id!=='hanoi'&&!def.warm)w.push('snow','snow','snow','blizzard');r.weather=pick(w)}if(r.time==='random')r.time=Math.round(Math.random()*47)/2;return r}
 set(o){Object.assign(this,o);const w=WEATHERS[this.weather];this.cur={cloud:w.cloud,rain:w.rain,snow:w.snow||0,fog:w.fog,storm:w.storm||0,gale:w.gale||0};this.gust=.5;this.gt=Math.random()*99;this.cover=false;this.target=this.weather;this.nextT=50+Math.random()*50;this.clock=this.time;
  this.water=w.rain?w.rain*w.rain*3+.1:0;this.snowD=w.snow?1:0;this.dryline=0;this.flash=0;this.temps(0);this.track=this.trackEq}
 change(weather){this.weather=this.target=weather;this.nextT=60+Math.random()*60}
 sun(h=this.clock){const doy={spring:105,summer:190,autumn:290,winter:15}[this.season],dec=23.44*Math.PI/180*Math.sin(2*Math.PI*(doy-81)/365),lat=this.def.lat*Math.PI/180,H=(h-12.9)*Math.PI/12;
  const el=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H));const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat));
  return{el,x:-Math.sin(az)*Math.cos(el),y:Math.sin(el),z:Math.cos(az)*Math.cos(el)}}// az from south, + west; x east, z south
 temps(dt){const[m,sw]=this.def.temps,c=this.cur,si=SEASONS.indexOf(this.season);const day=Math.cos((this.clock-15)*Math.PI/12);
  let a=m[si]+sw*.5*day*(1-.55*c.cloud)-c.rain*4-c.fog*1.5;if(c.snow>.2)a=Math.min(a,lerp(2,-3,c.snow));this.air=dt?damp(this.air,a,.2,dt):a;
  const s=Math.max(0,this.sun().y);this.solar=s*(1-.85*c.cloud);this.trackEq=this.air+this.solar*24-(this.water>.05?3:0)-(s<=0?1.5:0);if(dt)this.track=damp(this.track,this.trackEq,.02+.05*c.rain,dt)}
 update(dt,racing=true){
  if(racing)this.clock=(this.clock+dt*this.speed/3600)%24;
  if(this.dynamic&&racing){this.nextT-=dt;if(this.nextT<0){const cold=this.air<3,next={clear:['cloudy','cloudy'],cloudy:['clear','overcast','overcast'],overcast:cold?['snow','snow','cloudy']:['drizzle','rain','cloudy'],fog:['overcast','cloudy'],drizzle:['rain','overcast','cloudy'],rain:['storm','drizzle','overcast','cloudy'],storm:['rain','drizzle'],snow:['overcast','snow','blizzard'],blizzard:['snow','snow','overcast']};this.weather=pick(next[this.weather]);this.nextT=45+Math.random()*70;this.onchange?.(this.weather)}}
  const w=WEATHERS[this.weather],c=this.cur,k=.07;c.cloud=damp(c.cloud,w.cloud,k*1.4,dt);c.rain=damp(c.rain,w.rain,k,dt);c.snow=damp(c.snow,w.snow||0,k,dt);c.fog=damp(c.fog,w.fog,k,dt);c.storm=damp(c.storm,w.storm||0,k,dt);c.gale=damp(c.gale,w.gale||0,k,dt);
  // wind that swells and drops: 0.25 in a lull, about 1.3 in a gust
  this.gt+=dt;const gt=this.gt;this.gust=.75+.3*Math.sin(gt*.43)+.17*Math.sin(gt*1.13+1)+.09*Math.sin(gt*2.9+2);
  // water balance in mm, run about 25x faster than life so a shower matters inside a short race
  const evap=(.0022+.0002*Math.max(0,this.track)+.006*this.solar),drain=.022*this.water;
  this.water=clamp(this.water+dt*(c.rain*c.rain*.06+c.rain*.012-evap*(1-Math.min(1,c.rain*3))-drain*(c.rain>.02?1:.7)),0,3.4);
  this.snowD=clamp(this.snowD+dt*(c.snow*(.012+.014*c.gale)-Math.max(0,this.air-1)*.0016-c.rain*.01),0,1);if(this.snowD>0&&this.air>1&&c.snow<.1)this.water=Math.min(1,this.water+dt*.004);
  const dry=c.rain<.12&&this.water>.02;this.dryline=damp(this.dryline,dry?1:0,dry?.02:.4,dt);
  if(c.storm>.4&&Math.random()<dt*.09){this.flash=1;this.onthunder?.(.4+Math.random()*2.5)}this.flash=Math.max(0,this.flash-dt*3.2);this.temps(dt)}
 // local water film at a point on the road
 waterAt(s,d,line){let w=this.water*(.55+.95*puddle(s,d));if(this.dryline>.01)w*=1-.85*this.dryline*Math.exp(-(((d-line)/1.7)**2));return w}
 // sideways and head-on wind in m/s, world axes
 wind(){const w=this.cover?0:this.cur.gale*this.gust*19;return[w*.92,w*.39]}
 // friction multiplier for compound at speed v; everything the road does to the tyre except temperature
 grip(cp,s,d,line,hw,v){
  const w=this.waterAt(s,d,line);let g=table(cp.wet,w);const onl=Math.exp(-(((d-line)/2)**2));g*=w<.08?1+.025*onl:1-.05*onl*Math.min(1,w);// rubbered line: helps dry, greasy when wet
  const vAq=(w>.6?(62*cp.aqua+22)/Math.sqrt(w):999);if(v>vAq)g*=Math.max(.3,1-(v-vAq)*.045);
  if(this.snowD>.02){const rut=1-(.45-.1*this.cur.gale)*onl;g=lerp(g,cp.snow,Math.min(1,this.snowD*1.5)*rut)}
  g*=1-.0016*Math.max(0,8-this.track)-.0008*Math.max(0,this.track-46);return g}
 mean(cp){// average multiplier for AI pace and the HUD grip read-out
  const w=this.water*.85*(1-.55*this.dryline);let g=table(cp.wet,w);if(this.snowD>.02)g=lerp(g,cp.snow,Math.min(1,this.snowD*1.5)*.7);return g}
 bestTyre(){if(this.snowD>.2||this.cur.snow>.4)return'snow';const w=Math.max(this.water,this.cur.rain*2.2);if(w>1.1)return'wet';if(w>.18)return'inter';return this.track>38?'hard':this.track>20?'medium':'soft'}
 surface(){if(this.snowD>.15)return'Snow';const w=this.water;return w<.04?'Dry':w<.25?'Damp':w<1.1?'Wet':w<2?'Very wet':'Standing water'}
}
