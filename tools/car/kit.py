"""Extra surface tools for the single-seater and the motorcycle: closed ring lofts, wing lofts, and blended solids for the rider."""
from surf import *
import build as K
def ring(zs,f,m,n=48,cap=True,cx=None):
    """closed super-ellipse sections along z. f(z)->(half width, top y, bottom y, exponent top, exponent bottom); cx(z) centre x"""
    a=np.linspace(0,2*np.pi,n,endpoint=False);S,C=np.sin(a),np.cos(a);G=[]
    for z in zs:
        w,t,b,et,eb=f(z);h=(t+b)/2;r=(t-b)/2;e=np.where(S>=0,et,eb);x=np.sign(C)*np.abs(C)**(2/e)*w;y=h+np.sign(S)*np.abs(S)**(2/e)*r;G.append(np.c_[x+(cx(z) if cx else 0),y,np.full(n,z)])
    return closed(np.array(G),m,cap)
def closed(G,m,cap=True):
    k,n,_=G.shape;P=np.concatenate([G[:,-2:],G,G[:,:2]],1);du=np.gradient(P,axis=0);dv=np.gradient(P,axis=1);N=np.cross(du,dv)[:,2:-2];l=np.linalg.norm(N,axis=2,keepdims=True);N=N/np.maximum(l,1e-12)
    for i,j in((0,1),(-1,-2)):
        bad=l[i,:,0]<1e-9;N[i][bad]=N[j][bad]
    c=G.mean(1,keepdims=True)
    if ((G-c)*N).sum()<0:N=-N
    I=np.arange(k*n).reshape(k,n);J=np.roll(I,-1,1);a,b,c2,d=I[:-1].ravel(),I[1:].ravel(),J[1:].ravel(),J[:-1].ravel();M=Mesh(G.reshape(-1,3),N.reshape(-1,3),np.concatenate([np.c_[a,b,c2],np.c_[a,c2,d]]),m);fix(M)
    if cap:
        for i,nb in((0,1),(k-1,k-2)):
            ce=G[i].mean(0);nr=ce-G[nb].mean(0);nr/=np.linalg.norm(nr)+1e-9;V=np.concatenate([ce[None],G[i]]);F=np.array([(0,1+j,1+(j+1)%n) for j in range(n)]);Q=Mesh(V,np.repeat(nr[None],n+1,0),F,m);fix(Q);M=M+Q
    return M
def fix(M):
    T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]]);b=(T*M.N[M.F].mean(1)).sum(1)<0;M.F[b]=M.F[b][:,::-1];return M
def foil(st,m,n=17,camber=.06,thick=.10):
    """wing element through stations (x, leading-edge z, leading-edge y, chord, pitch in degrees); positive pitch lifts the trailing edge; suction side down"""
    t=(1-np.cos(np.linspace(0,np.pi,n)))/2;yt=thick*5*(.2969*np.sqrt(t)-.126*t-.3516*t**2+.2843*t**3-.1015*t**4);cam=-camber*4*t*(1-t);up=np.c_[t,cam+yt];dn=np.c_[t,cam-yt][::-1][1:-1];P=np.concatenate([up,dn]);G=[]
    for x,z,y,c,a in st:
        a=np.radians(a);u=P[:,0]*c;v=P[:,1]*c;G.append(np.c_[np.full(len(P),x),y+u*np.sin(a)+v*np.cos(a),z-u*np.cos(a)+v*np.sin(a)])
    return closed(np.array(G),m)
def stations(keys,n):
    k=np.array(keys,float);x=np.linspace(k[0,0],k[-1,0],n);return np.c_[x,*[pchip(k[:,0],k[:,i],x) for i in range(1,k.shape[1])]]
def strut(a,b,w,t,m,n=12):
    """flat aerofoil link between two points: w along the car, t thick"""
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);u=np.array([0,0,1.])-d*d[2];u/=np.linalg.norm(u);v=np.cross(d,u);g=np.linspace(0,2*np.pi,n,endpoint=False);return closed(np.array([[p+u*np.cos(q)*w/2+v*np.sin(q)*t/2 for q in g] for p in(a,b)]),m)
def sheet(M,inner='Black',t=.004):
    """give an open panel a back face"""
    return M+Mesh(M.V-M.N*t,-M.N,M.F[:,::-1].copy(),inner)
# ---- blended solids: capsules and ellipsoids joined with a smooth minimum, then polygonised
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def cap_(p,a,b,ra,rb,sq=None):
    a,b=np.array(a,float),np.array(b,float);ab=b-a;q=p if sq is None else p;t=np.clip(((q-a)@ab)/(ab@ab),0,1);return np.linalg.norm(q-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def ell_(p,c,r,rx=0.):
    q=p-np.array(c,float)
    if rx:y,z=q[...,1]*np.cos(rx)+q[...,2]*np.sin(rx),-q[...,1]*np.sin(rx)+q[...,2]*np.cos(rx);q=np.stack([q[...,0],y,z],-1)
    r=np.array(r,float);k=np.linalg.norm(q/r,axis=-1);return (k-1)*min(r)*np.clip(k,.6,1.6)**0
def solid(f,lo,hi,h,m):
    from skimage.measure import marching_cubes
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);D=f(P);V,F,_,_=marching_cubes(D,0.);V=V*h+np.array(lo);e=h*.6;N=np.stack([f(V+np.eye(3)[i]*e)-f(V-np.eye(3)[i]*e) for i in range(3)],-1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;return fix(Mesh(V,N,F,m))
