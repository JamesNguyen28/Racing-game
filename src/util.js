export const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const wrapAng=a=>{a=(a+Math.PI)%(2*Math.PI);return a<0?a+Math.PI:a-Math.PI};
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
// piecewise linear table lookup, t = [[x,y],...]
export const table=(t,x)=>{if(x<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(x<=t[i][0])return lerp(t[i-1][1],t[i][1],(x-t[i-1][0])/(t[i][0]-t[i-1][0]));return t[t.length-1][1]};
export const fmtTime=t=>{if(!isFinite(t)||t<=0)return'–:––.–––';const m=Math.floor(t/60),s=t-m*60;return m+':'+s.toFixed(3).padStart(6,'0')};
export function noise2(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,h=(a,b)=>{let n=Math.imul(a,374761393)+Math.imul(b,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295},f=u*u*(3-2*u),g=v*v*(3-2*v);return lerp(lerp(h(i,j),h(i+1,j),f),lerp(h(i,j+1),h(i+1,j+1),f),g)}
export const fbm=(x,y,o=4)=>{let a=.5,s=0,n=0;for(let i=0;i<o;i++){s+=a*noise2(x,y);n+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/n};
export const store={get(k,d){try{const v=localStorage.getItem('apex.'+k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('apex.'+k,JSON.stringify(v))}catch{}}};
// Where standing water collects. The road shader evaluates the same expression, so what you see is what the tyres feel.
export const puddle=(s,d)=>{const a=Math.sin(s*.0471+1.3)*Math.sin(s*.0173+d*.23+.6)+.55*Math.sin(s*.111+d*.61)+.35*Math.sin(s*.29-d*.9);return smooth(.15,1.05,a+Math.abs(d)*.055)};
export const PUDDLE_GLSL=`float puddle(float s,float d){float a=sin(s*.0471+1.3)*sin(s*.0173+d*.23+.6)+.55*sin(s*.111+d*.61)+.35*sin(s*.29-d*.9);return smoothstep(.15,1.05,a+abs(d)*.055);}`;
