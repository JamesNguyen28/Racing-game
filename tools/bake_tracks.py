"""Bakes public geodata into src/data/*.json (see DATA.md for sources and licences).
usage: python3 tools/bake_tracks.py <dir containing the track-atlas and SartheAtlas checkouts>"""
import json,sys,math,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d,gaussian_filter,map_coordinates
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
SRC=sys.argv[1];STEP=4.0
def resample(P,step,sm):
    P=np.asarray(P,float)
    if np.hypot(*(P[0]-P[-1]))>.5:P=np.vstack([P,P[0]])
    keep=np.r_[True,np.hypot(*np.diff(P,axis=0).T)>.3];P=P[keep];P[-1]=P[0]
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
    cs=CubicSpline(s,P,bc_type='periodic') if len(P)<600 else None
    u=np.arange(0,s[-1],1.0);u=u*(s[-1]/len(u))/1.0 if False else np.linspace(0,s[-1],int(s[-1]),endpoint=False)
    Q=cs(u) if cs else np.c_[np.interp(u,s,P[:,0]),np.interp(u,s,P[:,1])]
    Q=gaussian_filter1d(Q,sm,axis=0,mode='wrap')
    R=np.vstack([Q,Q[0]]);s=np.r_[0,np.cumsum(np.hypot(*np.diff(R,axis=0).T))]
    n=int(round(s[-1]/step));u=np.linspace(0,s[-1],n,endpoint=False)
    return np.c_[np.interp(u,s,R[:,0]),np.interp(u,s,R[:,1])],s[-1]
def load_geo(t,layer):
    b=f'{SRC}/track-atlas/tracks/{t}/raw/'
    g=json.load(open(f'{b}layers/{layer}.geojson'))
    ll=np.array(next(f for f in g['features'] if f['geometry']['type']=='LineString')['geometry']['coordinates'])[:,:2]
    o=(ll.min(0)+ll.max(0))/2;k=111320*math.cos(math.radians(o[1]))
    proj=lambda p:np.c_[(np.atleast_2d(p)[:,0]-o[0])*k,-(np.atleast_2d(p)[:,1]-o[1])*110950]
    man=json.load(open(b+'context-sources/terrain-manifest.json'))['tiles']
    x0=min(a['x'] for a in man);y0=min(a['y'] for a in man);x1=max(a['x'] for a in man);y1=max(a['y'] for a in man)
    D=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
    for a in man:
        im=np.array(Image.open(f"{b}context-sources/terrain/14/{a['file']}").convert('RGB')).astype(float)
        D[(a['y']-y0)*256:(a['y']-y0+1)*256,(a['x']-x0)*256:(a['x']-x0+1)*256]=im[...,0]*256+im[...,1]+im[...,2]/256-32768
    def dem(X,Z,A):
        lon=o[0]+X/k;lat=np.radians(o[1]-Z/110950);n=2**14
        px=((lon+180)/360*n-x0)*256;py=((1-np.arcsinh(np.tan(lat))/math.pi)/2*n-y0)*256
        return map_coordinates(A,[py,px],order=1,mode='nearest')
    ctx=json.load(open(b+'context/surroundings.geojson'))['features'];tj=json.load(open(b+'track.json'))
    cor=next(p for p in tj['layouts'][0]['point_layers'] if p['kind']=='corners')['items']
    return proj(ll),proj,D,dem,ctx,[[round(c['marker'],4),c['labels'].get('driver') or c['label']] for c in cor],b
def simplify(P,e):
    if len(P)<3:return P
    a,b=P[0],P[-1];d=b-a;L=np.hypot(*d)
    q=np.abs(d[0]*(P[:,1]-a[1])-d[1]*(P[:,0]-a[0]))/L if L>1e-6 else np.hypot(*(P-a).T)
    i=int(q.argmax())
    return np.vstack([simplify(P[:i+1],e)[:-1],simplify(P[i:],e)]) if q[i]>e else np.array([a,b])
def dedupe(c):
    out=[]
    for m,n in c:
        if out and out[-1][1]==n:continue
        out.append([m,n])
    return out
def buildings(ctx,proj,T,hw,rad,mn):
    kt=cKDTree(T);out=[];st=[]
    for f in ctx:
        c=f['properties']['class']
        if c not in('building','grandstand'):continue
        P=proj(np.array(f['geometry']['coordinates'][0])[:,:2])
        dn=np.vstack([np.c_[np.linspace(P[i,0],P[i+1,0],8),np.linspace(P[i,1],P[i+1,1],8)] for i in range(len(P)-1)])
        d,i=kt.query(dn)
        if (d-hw[i]).min()<mn or d.min()>rad:continue
        S=simplify(P,.9)[:-1]
        a=.5*np.sum(S[:,0]*np.roll(S[:,1],-1)-np.roll(S[:,0],-1)*S[:,1])
        if len(S)<3 or abs(a)<30:continue
        if a<0:S=S[::-1]
        (st if c=='grandstand' else out).append(np.round(S*10).astype(int).ravel().tolist())
    return out,st
def grid(T,dem,A,cell,mar):
    x0,z0=T.min(0)-mar;x1,z1=T.max(0)+mar;nx=int((x1-x0)/cell)+1;nz=int((z1-z0)/cell)+1
    X,Z=np.meshgrid(x0+np.arange(nx)*cell,z0+np.arange(nz)*cell)
    return dict(x=round(float(x0),1),z=round(float(z0),1),c=cell,nx=nx,nz=nz,h=np.round(dem(X,Z,A)*10).astype(int).ravel().tolist())
def write(name,T,H,W,L,corners,terrain,b,st,extra):
    d=dict(name=name,len=round(L,1),n=len(T),p=np.round(np.c_[T,H]*100).astype(int).ravel().tolist(),w=np.round(W*10).astype(int).tolist(),corners=corners,terrain=terrain,b=b,st=st,**extra)
    json.dump(d,open(f'src/data/{name}.json','w'),separators=(',',':'));print(name,'len',round(L),'samples',len(T),'H',H.min().round(1),H.max().round(1),'bld',len(b),'stands',len(st))
# --- Monaco
ll,proj,D,dem,ctx,cor,b=load_geo('monaco','gp');T,L=resample(ll,STEP,3.2);u=np.arange(len(T))/len(T)
K=[(0,7),(.04,9),(.0663,12),(.11,24),(.1559,33),(.2318,43),(.255,44.5),(.269,44),(.30,41),(.3427,32),(.3817,21),(.4062,14),(.4333,8),(.48,6),(.5267,5),(.58,4.5),(.6322,3),(.7176,2.6),(.77,2.4),(.8237,2.6),(.883,3.5),(.9086,4.5),(1,7)]
H=gaussian_filter1d(np.interp(u,*zip(*K)),7,mode='wrap');W=np.full(len(T),5.6);W[(u>.95)|(u<.05)]=6.5
W[(u>.37)&(u<.40)]=6.2;W=gaussian_filter1d(W,4,mode='wrap')
A=gaussian_filter(D,1.6);B,S=buildings(ctx,proj,T,W,420,2.6)
g=grid(T,dem,A,25,500);raw=np.array(grid(T,dem,gaussian_filter(D,1.),25,500)['h']);h=np.array(g['h']);h[raw<6]=-90;g['h']=h.tolist()
write('monaco',T,H,W,L,dedupe(cor),g,B,S,dict(tunnel=[.462,.586]))
# --- Spa
ll,proj,D,dem,ctx,cor,b=load_geo('spa-francorchamps','gp');T,L=resample(ll,STEP,4);u=np.arange(len(T))/len(T)
H=gaussian_filter1d(dem(T[:,0],T[:,1],gaussian_filter(D,2)),9,mode='wrap');base=H.min()-5;W=np.full(len(T),6.2);W[(u>.96)|(u<.05)]=7.5;W=gaussian_filter1d(W,6,mode='wrap')
B,S=buildings(ctx,proj,T,W,400,7);g=grid(T,dem,gaussian_filter(D,3)-base,50,900);write('spa',T,H-base,W,L,dedupe(cor),g,B,S,{})
# --- Le Mans
ll,proj,D,dem,ctx,cor,b=load_geo('circuit-de-la-sarthe','24h');T,L=resample(ll,STEP,4);u=np.arange(len(T))/len(T)
e=json.load(open(f'{SRC}/SartheAtlas/public/data/circuit-context.json'))['elevation'];smp=np.array(e['trackSamples'],float)
H=dem(T[:,0],T[:,1],gaussian_filter(D,2.5))
if len(smp) and not np.isnan(smp).any():H=np.interp(u,np.linspace(0,1,len(smp)),smp);print('IGN profile used')
H=gaussian_filter1d(H,11,mode='wrap');base=H.min()-5
ed=json.load(open(b+'surface-24h.json'))['edges'];dl=[cKDTree(proj(np.array(ed[k])[:,:2])).query(T)[0] for k in('left','right')]
W=gaussian_filter1d(np.clip((dl[0]+dl[1])/2,4.6,9),8,mode='wrap');B,S=buildings(ctx,proj,T,W,230,7)
g=grid(T,dem,gaussian_filter(D,4)-base,60,800);write('lemans',T,H-base,W,L,dedupe(cor),g,B,S,{})
# --- Hanoi (reconstruction)
j=json.load(open('tools/hanoi.json'));P=np.array(j['P']);P=P-(P.min(0)+P.max(0))/2;P=np.c_[P[:,0],-P[:,1]];T,L=resample(P,STEP,3);u=np.arange(len(T))/len(T)
H=6+1.6*np.sin(2*np.pi*u)+.9*np.sin(6*np.pi*u+1);W=np.full(len(T),6.8);W[(u>.93)|(u<.05)]=7.6;W=gaussian_filter1d(W,6,mode='wrap')
x0,z0=T.min(0)-900;x1,z1=T.max(0)+900;nx=int((x1-x0)/100)+1;nz=int((z1-z0)/100)+1
write('hanoi',T,H,W,L,[[round(m/j['len'],4),n.replace('T','Turn ')] for m,n in zip(j['marks'],j['names'])],dict(x=round(x0,1),z=round(z0,1),c=100,nx=nx,nz=nz,h=[55]*(nx*nz)),[],[],{})
