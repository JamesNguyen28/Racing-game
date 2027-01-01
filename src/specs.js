// Vehicle data. Units SI. All vehicles are original designs.
const tq=(p,peakRpm,max)=>[[0,.45*p],[.35*max,.78*p],[.6*max,.96*p],[peakRpm,p],[max*.93,.93*p],[max,.8*p]];
export const VEHICLES={
 gt:{id:'gt',name:'Corvane Halcyon GT',cls:'Rear-engined GT',kind:'car',power:'565 hp',blurb:'The engine sits over the rear wheels: huge traction out of corners, and a tail that swings if you lift mid-bend.',
  m:1290,Iz:1960,wb:2.62,cgf:.595,cgh:.42,track:1.70,R:.355,tw:.3,len:4.55,wid:2.04,torque:tq(500,6900,9200),idle:1200,max:9200,gears:[3.1,2.25,1.75,1.43,1.2,1.02],fd:3.86,drive:'r',awd:0,rg:1.07,tract:.64,
  cda:.98,clf:1.25,clr:2.05,mu:1.5,brake:1,bb:.64,steer:.42,shift:.06,colors:['#c20e14','#f4f4f0','#0f4c9c','#f2b705','#1f2326','#0d7a5f']},
 proto:{id:'proto',name:'Aubrac LM-H',cls:'Le Mans prototype',kind:'car',power:'680 hp',blurb:'Hybrid front axle and huge downforce. Grip keeps growing the faster you go.',
  m:1060,Iz:1750,wb:2.96,cgf:.49,cgh:.36,track:1.70,R:.355,tw:.32,len:4.75,wid:2.04,torque:tq(640,6400,8800),idle:1500,max:8800,gears:[2.9,2.15,1.7,1.38,1.15,.97,.84],fd:3.55,drive:'r',awd:.22,
  cda:.86,clf:2.0,clr:2.35,mu:1.62,brake:1.15,bb:.70,steer:.36,shift:.04,colors:['#f4f4f0','#c20e14','#0f4c9c','#14181b','#e5772b','#5b7f2b']},
 formula:{id:'formula',name:'Vélan F-01',cls:'Single-seater',kind:'car',power:'820 hp',blurb:'Savage acceleration and braking. Cold or wet tyres will punish you.',
  m:760,Iz:1050,wb:3.4,cgf:.455,cgh:.3,track:1.6,R:.36,tw:.36,len:5.4,wid:2.0,torque:tq(560,9500,12500),idle:3500,max:12500,gears:[2.95,2.25,1.82,1.5,1.27,1.1,.96,.86],fd:4.25,drive:'r',awd:0,
  cda:1.12,clf:2.55,clr:2.9,mu:1.72,brake:1.4,bb:.69,steer:.34,shift:.03,colors:['#5a2bc8','#e5772b','#c20e14','#f4f4f0','#0d7a5f','#14181b']},
 tarrano:{id:'tarrano',name:'Tarrano V12-E',cls:'Hybrid supercar',kind:'car',power:'1001 hp',blurb:'A V12 behind you and electric motors on the front wheels. Ferocious out of slow corners, heavy when you brake for them.',
  m:1790,Iz:2540,wb:2.78,cgf:.565,cgh:.43,track:1.70,R:.358,tw:.3,len:4.92,wid:2.04,torque:tq(870,6900,9500),idle:1100,max:9500,gears:[3.25,2.35,1.82,1.47,1.22,1.03,.88,.76],fd:3.95,drive:'a',awd:.34,rg:1.05,tract:.78,
  cda:1.08,clf:.72,clr:1.18,mu:1.47,brake:1.1,bb:.62,steer:.42,shift:.05,colors:['#0e6f76','#e8590c','#f4f4f0','#14181b','#5a2bc8','#f2b705']},
 halvard:{id:'halvard',name:'Halvard G6',cls:'Front-engined GT',kind:'car',power:'560 hp',blurb:'A turbo straight-six ahead of you and a long wheelbase. Calm under braking, planted in fast corners, patient in tight ones.',
  m:1325,Iz:2300,wb:2.88,cgf:.505,cgh:.44,track:1.70,R:.355,tw:.3,len:4.86,wid:2.04,torque:tq(712,5600,7300),idle:1000,max:7300,gears:[3.05,2.22,1.73,1.42,1.2,1.02],fd:2.98,drive:'r',awd:0,rg:1.0,tract:.58,
  cda:1.02,clf:1.62,clr:1.98,mu:1.51,brake:1.08,bb:.60,steer:.41,shift:.06,colors:['#f2b705','#0f4c9c','#f4f4f0','#c20e14','#0d7a5f','#1f2326']},
 // only for cars the player loads: a mid-engined hybrid with driven front wheels. Rivals appear in the Tarrano.
 hyper:{id:'hyper',hidden:1,twin:'tarrano',name:'hybrid supercar',cls:'Hybrid supercar',kind:'car',power:'1001 hp',blurb:'',
  m:1870,Iz:2650,wb:2.78,cgf:.565,cgh:.44,track:1.71,R:.358,tw:.3,len:4.95,wid:2.03,torque:tq(870,6900,9500),idle:1100,max:9500,gears:[3.25,2.35,1.82,1.47,1.22,1.03,.88,.76],fd:3.95,drive:'a',awd:.34,rg:1.05,tract:.78,
  cda:1.10,clf:.62,clr:1.05,mu:1.46,brake:1.1,bb:.62,steer:.42,shift:.05,colors:['#e8590c','#f2b705','#0d7a5f','#f4f4f0','#14181b','#5a2bc8']},
 bike:{id:'bike',name:'Kestrel RR 1000',cls:'Superbike',kind:'bike',power:'225 hp',blurb:'Lean to 60°, fight wheelies, brake early. The rider falls if you ask too much.',
  m:255,wb:1.44,cgh:.62,cgf:.5,R:.32,tw:.2,len:2.1,wid:.75,track:.4,torque:tq(118,11500,14500),idle:1500,max:14500,gears:[2.6,2.05,1.72,1.48,1.3,1.18],fd:4.9,
  cda:.5,clf:.05,clr:.03,mu:1.52,colors:['#c20e14','#0f4c9c','#f2b705','#14181b','#0d7a5f','#f4f4f0']}};

// Measured by tools/measure.js with the game's own physics: top speed km/h, 0-100 km/h s, cornering at 150 km/h in g, 200-0 km/h m, 0-200 km/h s. Dry, medium tyres, no nitro.
export const STATS={tarrano:{arcade:[400,2,2.3,73,4.6],drift:[405,1.9,2.1,72,4.5],grip:[412,1.4,3.1,56,3.8],sim:[353,2.3,1.9,81,6.1]},halvard:{arcade:[325,1.9,2.7,65,5.1],drift:[325,1.8,2.5,63,4.9],grip:[325,1.6,3.7,53,4.5],sim:[311,2.7,2.1,75,7.7]},hyper:{arcade:[397,2,2.2,75,4.8],drift:[402,1.9,2.1,73,4.6],grip:[410,1.4,3,56,3.9],sim:[352,2.3,1.9,83,6.4]},gt:{arcade:[316,1.9,2.6,66,5.6],drift:[316,1.8,2.5,64,5.3],grip:[316,1.7,3.6,53,4.9],sim:[303,2.9,2.2,73,8.3]},proto:{arcade:[378,1.7,3.2,56,4.1],drift:[382,1.7,3.1,55,3.9],grip:[389,1.3,4.4,51,3.3],sim:[338,2.2,2.4,63,5.7]},formula:{arcade:[375,1.6,4.5,48,3],drift:[382,1.5,4.3,47,2.9],grip:[390,1.1,6,46,2.3],sim:[339,2.4,3,51,4.6]},bike:{arcade:[301,2.5,2.2,82,5.6],drift:[306,2.5,2.1,80,5.6],grip:[306,2.5,3,78,5.6],sim:[279,2.5,1.7,105,5.8]}};
