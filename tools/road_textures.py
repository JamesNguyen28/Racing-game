"""Packs two Poly Haven (CC0) asphalt scans into road textures: colour with height and tone in alpha, and a normal map. usage: road_textures.py <dir with pit/ and clean/>"""
import subprocess,sys,numpy as np
from PIL import Image
N=1024;D=sys.argv[1];O='/home/claude/game/src/assets/'
def rd(f,ch):
    pf={3:'gbrpf32le',1:'grayf32le'}[ch];b=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-vf',f'scale={N}:{N}:flags=area','-pix_fmt',pf,'-f','rawvideo','-'],capture_output=True).stdout;a=np.frombuffer(b,'<f4').reshape(ch,N,N);return a[[2,0,1]].transpose(1,2,0) if ch==3 else a[0]
nz=lambda a,lo=2,hi=98:np.clip((a-np.percentile(a,lo))/(np.percentile(a,hi)-np.percentile(a,lo)),0,1)
for d,n,sat,con,k in(('clean','clean_asphalt',.7,2.1,'road-a'),('pit','asphalt_pit_lane',.38,1.15,'road-b')):
    t=f'{D}/{d}/textures/{n}_';c=np.asarray(Image.open(t+'diff_4k.jpg').resize((N,N),Image.LANCZOS),float)/255;c=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4);l=c@[.3,.59,.11];m=l.mean();c=(l[...,None]+(c-l[...,None])*sat)/m;c=c/c.mean((0,1))*(1+(c.mean((0,1))/c.mean()-1)*.6);c=.11*np.clip(1+(c-1)*con,.12,6);s=np.where(c<.0031308,c*12.92,1.055*c**(1/2.4)-.055)
    h=np.asarray(Image.open(t+'disp_4k.png'),float);h=np.asarray(Image.fromarray(h.astype('f4')).resize((N,N),Image.LANCZOS));a=.55*nz(h)+.45*nz(l)
    Image.fromarray((np.clip(np.dstack([s,.08+.9*a]),0,1)*255+.5).astype('u1'),'RGBA').save(O+k+'.webp',quality=42,alpha_quality=15,method=6)
    q=rd(t+'nor_gl_4k.exr',3);q=(q*2-1) if q.min()>=0 else q;g=(1.0 if d=='pit' else 1.5)*.22/max(q[...,:2].std(),1e-3)*.9;q=q*[g,g,1];q/=np.linalg.norm(q,axis=2,keepdims=True);Image.fromarray((np.clip(q*.5+.5,0,1)*255+.5).astype('u1')).save(O+k+'-n.webp',quality=55,method=6)
