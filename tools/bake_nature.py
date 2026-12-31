"""Bakes trees, ground and foliage textures into src/assets. Needs `npx vite --port 5199` running and the EZ-Tree npm package unpacked.
usage: python3 tools/bake_nature.py <ez-tree package dir>"""
import asyncio,base64,io,json,sys,re,numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter,distance_transform_edt,zoom
from scipy.spatial import cKDTree
from playwright.async_api import async_playwright
EZ=sys.argv[1];OUT='src/assets/'
async def grab():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=await b.new_page();g.on('pageerror',lambda e:print(e));await g.goto('http://localhost:5199/tools/bake/trees.html');await g.wait_for_function('window.ready');r=await g.evaluate('run()');await b.close();return r
r=asyncio.run(grab());img=lambda s:np.array(Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGBA'))
def bleed(a,th=8):
    m=a[...,3]<th;i=distance_transform_edt(m,return_distances=False,return_indices=True);a[...,:3]=a[...,:3][i[0],i[1]];return a
C=bleed(img(r['color']));N=bleed(img(r['normal']))
Image.fromarray(C).save(OUT+'tree-color.webp',quality=86,method=6,exact=True);Image.fromarray(N[...,:3]).save(OUT+'tree-normal.webp',quality=80,method=6)
# near meshes -> one binary: header json + typed arrays
hdr=[];buf=b''
def put(a,t):
    global buf
    while len(buf)%4:buf+=b'\0'
    o=len(buf);x=np.array(a,dtype=t);buf+=x.tobytes();return[o,x.size]
for t in r['near']:
    h={'name':t['name'],'leaf':t['leaf']}
    for k in('b','l'):
        g=t[k]
        if g:h[k]={'p':put(g['p'],'<i2'),'n':put(g['n'],'i1'),'u':put(np.array(g['u'])*2048,'<i2'),'a':put(g['a'],'u1'),'i':put(g['i'],'<u2')};print(t['name'],k,len(g['i'])//3,'tris')
    hdr.append(h)
j=json.dumps(hdr,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(OUT+'trees.bin','wb').write(np.uint32(len(j)).tobytes()+j+buf);print('trees.bin',len(buf)//1024,'KB',r['sizes']);json.dump(r['sizes'],open(OUT+'tree-sizes.json','w'))
# leaf atlas from the package's embedded art
s=open(EZ+'/build/ez-tree.es.js').read();emb=[(m[2],base64.b64decode(m[3])) for m in re.finditer(r'(\w+)\s*=\s*"data:image/(\w+);base64,([^"]+)"',s)]
png=[Image.open(io.BytesIO(d)).convert('RGBA') for k,d in emb if k=='png'];jpg=[Image.open(io.BytesIO(d)).convert('RGB') for k,d in emb if k!='png']
A=Image.new('RGBA',(1024,1024))
for i,p in enumerate(png[:4]):A.paste(p.resize((512,512),Image.LANCZOS),(i%2*512,i//2*512))
Image.fromarray(bleed(np.array(A))).save(OUT+'leaves.webp',quality=86,method=6,exact=True)
sat=lambda im:np.array(im.convert('HSV'))[...,1].mean()
norm=lambda im:np.array(im)[...,2].mean()>215 and abs(np.array(im)[...,0].mean()-128)<14
cols=[(i,im) for i,im in enumerate(jpg) if not norm(im) and sat(im)>18];nr=[(i,im) for i,im in enumerate(jpg) if norm(im)]
print('bark colour',[i for i,_ in cols],'normal',[i for i,_ in nr]);i0,b0=cols[0];n0=min(nr,key=lambda q:abs(q[0]-i0))[1];b0.resize((512,512),Image.LANCZOS).save(OUT+'bark.webp',quality=80);n0.resize((512,512),Image.LANCZOS).save(OUT+'bark-n.webp',quality=80)
rng=np.random.default_rng(7);T=1024
def noise(n,c):
    g=rng.random((c,c));g=np.pad(g,2,mode='wrap');z=zoom(g,n/c,order=3)[int(2*n/c):int(2*n/c)+n,int(2*n/c):int(2*n/c)+n];return z
def nmap(h,k):
    dx=np.roll(h,1,1)-np.roll(h,-1,1);dy=np.roll(h,1,0)-np.roll(h,-1,0);v=np.dstack([dx*k,-dy*k,np.ones_like(h)]);v/=np.linalg.norm(v,axis=2,keepdims=True);return((v*.5+.5)*255).astype('u1')
def cells(n,k):# rounded stones on a torus: height, id
    p=rng.random((k,2))*n;t=np.vstack([p+np.array([i,j])*n for i in(-1,0,1) for j in(-1,0,1)]);y,x=np.mgrid[0:n,0:n];d,i=cKDTree(t).query(np.c_[x.ravel(),y.ravel()],k=2,workers=-1);return(d[:,1]-d[:,0]).reshape(n,n),(i[:,0]%k).reshape(n,n)
# asphalt: 2.2 m tile. crushed aggregate set in bitumen
d,i=cells(T,30000);tone=rng.normal(0,1,30000)[i];size=np.clip(d/3.2,0,1);big=noise(T,7);mid=noise(T,40);fine=rng.random((T,T))
h=size*(.72+.28*rng.random(30000)[i])*.9+.12*fine;v=88+size*(17*tone+20)+(big-.5)*16+(mid-.5)*16+(fine-.5)*14;v=np.where(d<1.1,v*.72,v);v=np.clip(v,16,235)
Image.fromarray(np.dstack([v*1.02,v,v*.965]).clip(0,255).astype('u1')).save(OUT+'asphalt.webp',quality=82);Image.fromarray(nmap(gaussian_filter(h,.7,mode='wrap'),1.5)).save(OUT+'asphalt-n.webp',quality=82)
# gravel trap: 1.5 m tile
d,i=cells(T,2600);d2,i2=cells(T,9000);t1=rng.normal(0,1,2600)[i];hue=rng.random(2600)[i];dome=np.sqrt(np.clip(d/16,0,1));v=(128+t1*24)*(.42+.62*dome)+(rng.random((T,T))-.5)*16
Image.fromarray(np.dstack([v*(1.06+.05*hue),v*(.99+.02*hue),v*(.88-.05*hue)]).clip(0,255).astype('u1')).save(OUT+'gravel.webp',quality=80);Image.fromarray(nmap(gaussian_filter(dome*8,1.1,mode='wrap'),.9)).save(OUT+'gravel-n.webp',quality=80)
# turf and forest floor from the photographed ground + real leaf cut-outs
g=Image.open(EZ+'/src/app/public/grass.jpg').convert('RGB');g.save(OUT+'grass.webp',quality=80)
dirt=Image.open(EZ+'/src/app/public/dirt_color.jpg').convert('RGB').resize((T,T));dn=Image.open(EZ+'/src/app/public/dirt_normal.jpg').convert('RGB').resize((T,T));dn.save(OUT+'dirt-n.webp',quality=78);dirt.save(OUT+'dirt.webp',quality=78)
def crops():# single leaves out of the aspen and oak sprigs
    out=[]
    for im,k in((png[1],60),(png[2],34)):
        a=np.array(im)
        for _ in range(k*40):
            w=rng.integers(70,120);x,y=rng.integers(0,1024-w,2);c=a[y:y+w,x:x+w];m=c[...,3]>128
            if .42<m.mean()<.8:
                Y,X=np.mgrid[-1:1:w*1j,-1:1:w*1j];ang=rng.random()*6.28;u=X*np.cos(ang)+Y*np.sin(ang);q=-X*np.sin(ang)+Y*np.cos(ang);e=(np.abs(q)<.5*(1-u*u)**.8*np.ones_like(q))&(np.abs(u)<1)&m;c=c.copy();c[...,3]=e*255;out.append(Image.fromarray(c))
            if len(out)>90:break
    return out
L=crops();F=dirt.copy();F=Image.fromarray((np.array(F)*.62).astype('u1'));pal=[(1.25,.62,.22),(1.1,.42,.2),(1.2,.86,.3),(.75,.45,.26),(.62,.42,.28),(.95,.55,.25)]
for _ in range(5200):
    l=L[rng.integers(len(L))];w=int(rng.integers(20,46));a=np.array(l.resize((w,w),Image.LANCZOS).rotate(float(rng.random()*360))).astype(float);lu=a[...,:3].mean(2,keepdims=True);c=np.array(pal[rng.integers(len(pal))]);a[...,:3]=np.clip(lu*c*rng.uniform(.55,1.12),0,255);im=Image.fromarray(a.astype('u1'));sh=Image.new('RGBA',im.size,(12,8,5,0));sh.putalpha(im.getchannel('A').point(lambda z:z*.45));x,y=(int(q) for q in rng.integers(-w,T,2))
    for ox in(0,T):
        for oy in(0,T):F.paste(sh,(x+ox-0+2,y+oy+2),sh);F.paste(im,(x+ox,y+oy),im)
F.save(OUT+'litter.webp',quality=82)
import glob,os
for f in sorted(glob.glob(OUT+'*')):print(os.path.basename(f),os.path.getsize(f)//1024,'KB')
