// The settings screen: what can be set, how it is explained, and how it is drawn. Every row works by touch, mouse, keys and gamepad.
const coarse=()=>matchMedia('(pointer:coarse)').matches,pct=v=>Math.round(v*100)+'%',sgn=v=>(v>0?'+':'')+v+'°';
// s slider [min,max,step,format] · c choice [[value,name,explanation]] · t switch
export const TABS=[
 ['gfx','Graphics',[
  {k:'quality',n:'Quality',d:'How much detail is drawn. Lower it if the picture stutters.',note:p=>p?'Takes effect after this race.':'Takes effect when you leave settings.',c:()=>[['auto','Auto','Picks a level for this device'],['low','Low','Smoothest. For older phones'],['medium','Medium','Best on most phones'],['high','High','Sharper shadows and reflections'],['ultra','Ultra','Everything on, for strong computers'],...(coarse()?[]:[['experimental','Experimental','Bounced light and road reflections. Needs a powerful graphics chip']])]},
  {k:'mblur',n:'Motion blur',d:'The sides of the picture streak a little at speed. The road ahead stays sharp. Works on High and above.',t:1,on:()=>!coarse()},
  {k:'nfx',n:'Speed effects',d:'Streaks and light at the edges under nitro, and red edges under hard braking.',t:1}]],
 ['snd','Sound',[
  {k:'vol',n:'Master volume',d:'Everything at once.',s:[0,1,.05,pct]},
  {k:'vEng',n:'Engine',d:'Your engine, the rivals around you, gear whine and intake.',s:[0,1.5,.05,pct]},
  {k:'vFx',n:'Effects',d:'Tyres, wind, rain, crashes, nitro and the signals for a perfect nitro.',s:[0,1.5,.05,pct]},
  {k:'vMenu',n:'Menu',d:'The clicks in these menus.',s:[0,1,.05,pct]}]],
 ['ctl','Controls',[
  {k:'gears',n:'Gears',d:'Who changes gear.',c:()=>[['auto','Automatic','The car shifts by itself'],['manual','Manual',coarse()?'Gear + and Gear − appear on the left':'E shifts up and Q down, or the shoulder buttons']]},
  {k:'throttle',n:'Throttle',d:'Who holds the accelerator.',on:coarse,c:()=>[['manual','Manual','Hold Go to accelerate'],['auto','Automatic','The car accelerates unless you brake']]},
  {k:'touch',n:'Touch steering',d:'How you steer on a touch screen.',on:coarse,c:()=>[['buttons','Buttons','Left and right arrows'],['wheel','Slider','Drag your thumb sideways'],['tilt','Tilt','Lean the device like a wheel']]},
  {k:'sens',n:'Steering sensitivity',d:'How quickly the car answers keys, slider, tilt or stick. Lower is calmer, higher is sharper.',s:[.5,1.6,.05,pct]},
  {k:'dz',n:'Stick dead zone',d:'How far the controller stick moves before the car reacts. Raise it if the car pulls to one side by itself.',s:[0,.3,.01,pct]},
  {k:'vib',n:'Vibration',d:'Shakes the controller or phone on hits, kerbs and nitro. iPhones and iPads do not allow it.',t:1}]],
 ['cam','Camera',[
  {k:'cam',n:'View',d:'Where you watch from. C, or Y on a controller, switches it while you drive.',c:()=>[[0,'Chase','Close behind the car'],[1,'Far chase','Further back, more road'],[2,'Cockpit',"The driver's eyes"],[3,'Bonnet','Low over the nose'],[4,'Bumper','Right down at the road'],[5,'Free camera','Drag to look around']]},
  {k:'fov',n:'Field of view',d:'Wider shows more road and feels faster. Narrower brings the distance closer.',s:[-12,18,1,sgn]},
  {k:'dist',n:'Chase distance',d:'How far behind the car the chase cameras sit.',s:[.75,1.5,.05,pct]},
  {k:'shake',n:'Shake',d:'How much the picture trembles with speed, kerbs, hits and nitro. Set it to 0 if it bothers you.',s:[0,1.5,.05,pct]}]],
 ['hud','Display',[
  {k:'units',n:'Speed in',d:'The unit on the speedometer and for nitro gains.',c:()=>[['km/h','km/h','Kilometres per hour'],['mph','mph','Miles per hour']]},
  {k:'hud',n:'Race display',d:'How much is on screen while you drive.',c:()=>[['clean','Clean','Small and see-through. Tyres, weather and Reset appear when they matter'],['full','Full','Everything on glass cards, all the time']]},
  {k:'hsz',n:'Display size',d:'Makes the map, times, nitro bar and speed larger or smaller.',s:[.8,1.25,.05,pct]},
  {k:'bsz',n:'Button size',d:'The size of the pedals and arrows.',on:coarse,s:[.8,1.25,.05,pct]},
  {k:'bop',n:'Button visibility',d:'Lower it to see more of the road, raise it in bright sunlight.',on:coarse,s:[.4,1.8,.1,pct]},
  {k:'sway',n:'Floating display',d:'The gauges lean with the car. Off keeps them still.',t:1},
  {k:'line',n:'Racing line',d:'A line on the road that turns red where you need to brake.',t:1},
  {k:'arrows',n:'Corner arrows',x:1,d:'Glowing boards on the outside of corners. Amber is a medium corner, red a tight one. They flash faster when you arrive too quickly.',note:()=>'Experimental. Off unless you turn it on.',t:1}]],
 ['key','Keys',null],['abt','About',null]];
export const SDEF={vEng:1,vFx:1,vMenu:.6,sens:1,dz:.07,vib:true,fov:0,dist:1,shake:1,hsz:1,bsz:1,bop:1,arrows:false};
const KEYS=[['Steer','A D or ← →','Left stick'],['Accelerate','W or ↑','RT'],['Brake, reverse','S or ↓','LT'],['Drift, pivot, handbrake','Space','B'],['Nitro','Shift or N','A'],['Shift up, down','E, Q','RB, LB'],['Change view','C','Y'],['Look back','B',''],['Pit board','T, then 1 to 6','D-pad up'],['Reset to track','R','View'],['Racing line','L',''],['Hide the display','H',''],['Pause','P or Esc','Menu']];
const rows=t=>(t[2]||[]).filter(r=>!r.on||r.on()),clampv=(v,[a,b,s])=>+Math.min(b,Math.max(a,Math.round(v/s)*s)).toFixed(3);
export class Settings{
 constructor(ui){this.ui=ui;this.o=ui.o;this.t=0;this.r=0}
 get tab(){return TABS[this.t]}get rows(){return rows(this.tab)}get row(){return this.rows[this.r]}
 open(paused){this.paused=paused;this.q0??=this.o.quality;this.ui.show(()=>this.html(),'set');this.ui.art();this.after()}
 ctl(r){const o=this.o,v=o[r.k];if(r.t)return`<span class="tg2" aria-hidden="true"><em>${v?'On':'Off'}</em><i></i></span>`;
  if(r.s){const[a,b,s,f]=r.s;return`<input type="range" data-s="${r.k}" min="${a}" max="${b}" step="${s}" value="${v}" style="--p:${(v-a)/(b-a)*100}%" aria-label="${r.n}"><output>${f(v)}</output>`}
  const c=r.c(),i=Math.max(0,c.findIndex(x=>x[0]===v));return`<button class="ar" data-step="-1" aria-label="Previous"><svg viewBox="0 0 12 20"><path d="M10 2L2 10l8 8"/></svg></button><b class="cv">${c[i][1]}<small>${i+1} / ${c.length}</small></b><button class="ar" data-step="1" aria-label="Next"><svg viewBox="0 0 12 20"><path d="M2 2l8 8-8 8"/></svg></button>`}
 list(){if(this.tab[0]==='key')return`<table class="kt"><thead><tr><th>Action</th><th>Keyboard</th><th>Controller</th></tr></thead><tbody>${KEYS.map(k=>`<tr><td>${k[0]}</td><td>${k[1]}</td><td>${k[2]||'<span aria-label="none">–</span>'}</td></tr>`).join('')}</tbody></table>`;
  if(this.tab[0]==='abt')return`<div class="abt"><p class="mark">Wetline</p><p>Track data © OpenStreetMap contributors (ODbL), © IGN, Mapzen and EU-DEM. The Hanoi layout is a reconstruction from published facts.</p><p>Vehicles are original designs and the brands on them are invented. Leaf pictures come from EZ-Tree (MIT).</p></div>`;
  return this.rows.map((r,i)=>`<div class="sr${i===this.r?' on':''}" data-row="${i}" style="--i:${i}" ${r.t?`role="switch" aria-checked="${!!this.o[r.k]}" aria-label="${r.n}"`:`role="group" aria-label="${r.n}"`}><span class="sn">${r.n}${r.x?'<small class="xp">Experimental</small>':''}</span><span class="sc">${this.ctl(r)}</span></div>`).join('')}
 info(){const r=this.row,k=this.tab[0];if(!r)return k==='key'?'<h3>Menus too</h3><p>Arrow keys or the D-pad move around every menu. Enter or A selects, Esc or B goes back, and Q and E or the shoulder buttons change tabs.</p>':'<h3>Made for the road</h3><p>The picture behind this page is the circuit you have picked. Choose another track and it changes.</p>';
  const v=this.o[r.k];return`<h3>${r.n}</h3><p>${r.d}</p>${r.c?`<div class="op">${r.c().map(([id,n,d])=>`<button data-opt="${id}" aria-pressed="${id===v}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`:''}${r.note?`<p class="nt">${r.note(this.paused)}</p>`:''}`}
 html(){const h=(k,p,l,a)=>`<button data-set="${a}"><kbd class="kk">${k}</kbd><kbd class="kp">${p}</kbd>${l}</button>`;return`<canvas id="art" aria-hidden="true"></canvas><div class="laps" aria-hidden="true">${'<i></i>'.repeat(7)}</div><header><h2>Settings</h2><nav role="tablist"><kbd class="kk">Q</kbd><kbd class="kp">LB</kbd><div class="sts">${TABS.map((t,i)=>`<button style="--i:${i}" role="tab" data-tabi="${i}" aria-selected="${i===this.t}"><span>${t[1]}</span></button>`).join('')}</div><kbd class="kk">E</kbd><kbd class="kp">RB</kbd></nav></header><div class="sl">${this.list()}</div><aside>${this.info()}</aside><footer>${this.tab[2]?h('Del','X','Reset row','row')+h('Shift Del','Y','Reset tab','tab'):''}${h('Esc','B','Back','back')}</footer>`}
 // only the list and the tab bar may scroll: scrollIntoView would also push the page while things are still sliding in
 after(){const q=s=>this.ui.ov.querySelector(s),l=q('.sl'),e=q('.sr.on'),b=q('.sts'),t=q('.sts [aria-selected=true]');if(l&&e){const y=e.offsetTop-l.offsetTop;if(y<l.scrollTop)l.scrollTop=y;else if(y+e.offsetHeight>l.scrollTop+l.clientHeight)l.scrollTop=y+e.offsetHeight-l.clientHeight}if(b&&t)b.scrollLeft=t.offsetLeft-b.offsetLeft-(b.clientWidth-t.offsetWidth)/2}
 // fx: 'mv' the highlight moved, 'up' or 'dn' the value changed that way
 draw(fx=''){if(!this.ui.ov.querySelector('.sl'))return;const q=s=>this.ui.ov.querySelector(s),t=q('.sl').scrollTop;q('.sl').innerHTML=this.list();q('.sl').scrollTop=t;const on=q('.sr.on');if(fx)on?.classList.add(fx);if(this._r!==this.r+'/'+this.t){this._r=this.r+'/'+this.t;this.swap(q('aside'))}q('aside').innerHTML=this.info()}
 swap(e){e.classList.remove('flow');void e.offsetWidth;e.classList.add('flow')}
 go(t){const dir=t<this.t?-1:1;this.t=(t+TABS.length)%TABS.length;this.r=0;const c=this.ui.ov.querySelector('#art'),x=document.createElement('div');x.innerHTML=this.html();const R=this.ui.ov.querySelector('.set');for(const s of['header','.sl','aside','footer'])R.querySelector(s).replaceWith(x.querySelector(s));this.ui.ov.classList.remove('in');R.style.setProperty('--d',dir);for(const s of['.sl','aside'])R.querySelector(s).classList.add('flow');this._r='0/'+this.t;R.querySelector('[aria-selected=true]').classList.add('hit');this.after()}
 pick(i){const n=this.rows.length;if(!n)return;this.r=(i+n)%n;this.draw('mv');this.after()}
 put(r,v,soft,d=1){if(this.o[r.k]===v)return;this.o[r.k]=v;this.ui.cb.change(r.k);this.ui.cb.tick?.();if(!soft)this.draw(d<0?'dn':'up')}
 // dir -1 / +1, or 0 for "press"
 step(dir,r=this.row){if(!r)return;if(r.t)return this.put(r,dir?dir>0:!this.o[r.k]);if(r.s)return dir&&this.put(r,clampv(this.o[r.k]+dir*r.s[2],r.s),false,dir);const c=r.c(),i=c.findIndex(x=>x[0]===this.o[r.k]);this.put(r,c[(i+(dir||1)+c.length)%c.length][0],false,dir||1)}
 reset(all){for(const r of all?this.rows:[this.row])if(r){const d=this.ui.def[r.k];if(this.o[r.k]!==d){this.o[r.k]=d;this.ui.cb.change(r.k)}}this.ui.cb.tick?.();this.draw()}
 input(e){const k=e.target.dataset.s;if(!k)return false;const r=this.rows.find(r=>r.k===k),v=clampv(+e.target.value,r.s),[a,b,,f]=r.s;const i=this.rows.indexOf(r);if(i!==this.r){this.r=i;this.ui.ov.querySelectorAll('.sr').forEach((x,j)=>x.classList.toggle('on',j===i));this.ui.ov.querySelector('aside').innerHTML=this.info()}this.put(r,v,true);e.target.style.setProperty('--p',(v-a)/(b-a)*100+'%');e.target.nextElementSibling.textContent=f(v);return true}
 click(e){const t=e.target,b=t.closest('button'),w=t.closest('.sr');if(b?.dataset.tabi)return this.go(+b.dataset.tabi);if(b?.dataset.set){const a=b.dataset.set;return a==='back'?this.ui.back():this.reset(a==='tab')}if(b?.dataset.opt!==undefined){const r=this.row,o=r.c().find(x=>String(x[0])===b.dataset.opt);return this.put(r,o[0])}
  if(!w||t.matches('input'))return;const i=+w.dataset.row;if(i!==this.r)this.r=i;const r=this.row;if(b?.dataset.step)this.step(+b.dataset.step);else if(r.t)this.step(0);else this.draw('mv')}
 key(c,shift){if(c==='up'||c==='down'){if(this.rows.length)this.pick(this.r+(c==='up'?-1:1));else this.ui.ov.querySelector('.sl').scrollBy({top:c==='up'?-90:90})}else if(c==='left')this.step(-1);else if(c==='right')this.step(1);else if(c==='ok'){if(this.row&&!this.row.s)this.step(0)}else if(c==='lb')this.go(this.t-1);else if(c==='rb')this.go(this.t+1);else if(c==='x')this.reset(shift);else if(c==='y')this.reset(true);else if(c==='back')this.ui.back();else return;if(c!=='left'&&c!=='right'&&c!=='ok')this.ui.cb.tick?.()}
}
