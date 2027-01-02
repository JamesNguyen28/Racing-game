// Phones and tablets always show the game sideways. Where the browser can hold the orientation (Android) it is asked to.
// Elsewhere (iPhone, iPad) an upright screen gets the whole page turned a quarter, so the picture is landscape however the device is set.
const touch=matchMedia('(pointer:coarse)').matches,root=document.documentElement;let on=false;
export const turned=()=>on,W=()=>on?innerHeight:innerWidth,H=()=>on?innerWidth:innerHeight;
// pointer position and element box in the page's own, unturned coordinates
export const at=e=>on?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY};
export const box=e=>{const r=e.getBoundingClientRect();return on?{left:r.top,right:r.bottom,top:innerWidth-r.right,bottom:innerWidth-r.left}:r};
// size and orientation rules in the style sheet must follow the turned page, not the screen
const M=new Map();function rules(){const w=W(),h=H(),ok=t=>t.split(/\s+and\s+/).every(c=>{let m=/\((min|max)-(width|height):\s*([\d.]+)px\)/.exec(c);if(m){const v=m[2]==='width'?w:h;return m[1]==='min'?v>=+m[3]:v<=+m[3]}m=/\(orientation:\s*(\w+)\)/.exec(c);if(m)return(m[1]==='landscape')===(w>=h);return matchMedia(c).matches});
 for(const s of document.styleSheets){let L;try{L=s.cssRules}catch{continue}for(const r of L)if(r.media&&r.cssRules&&(M.has(r)||/width|height|orientation/.test(r.media.mediaText))){if(!M.has(r))M.set(r,r.media.mediaText);const t=M.get(r),n=on?t.split(',').some(ok)?'all':'not all':t;if(r.media.mediaText!==n)r.media.mediaText=n}}}
function fit(){const was=on;on=touch&&innerHeight>innerWidth;if(!on&&!was)return;root.classList.toggle('turned',on);const b=document.body.style;if(on){b.width=innerHeight+'px';b.height=innerWidth+'px';b.transform=`translateX(${innerWidth}px) rotate(90deg)`;root.style.setProperty('--vw',innerHeight/100+'px')}else{b.width=b.height=b.transform='';root.style.removeProperty('--vw')}rules()}
addEventListener('resize',fit);addEventListener('load',fit);fit();
// needs a tap in a browser tab; an installed copy may do it straight away
export async function hold(tap){if(!touch||!screen.orientation?.lock)return;try{await screen.orientation.lock('landscape')}catch{if(tap&&!document.fullscreenElement&&root.requestFullscreen)try{await root.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}catch{}}}
hold();
