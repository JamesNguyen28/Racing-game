"""Small surface kit: smooth lofted panels that can be cut along exact 2D outlines."""
import numpy as np
def pchip(x,y,q):
    x=np.asarray(x,float);y=np.asarray(y,float);o=np.argsort(x);x=x[o];y=y[o];h=np.diff(x);d=np.diff(y)/h;m=np.zeros_like(y)
    for i in range(1,len(x)-1):
        if d[i-1]*d[i]>0:w1=2*h[i]+h[i-1];w2=h[i]+2*h[i-1];m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])
    m[0]=d[0];m[-1]=d[-1];q=np.clip(q,x[0],x[-1]);k=np.clip(np.searchsorted(x,q)-1,0,len(h)-1);t=(q-x[k])/h[k]
    return (2*t**3-3*t**2+1)*y[k]+(t**3-2*t**2+t)*h[k]*m[k]+(-2*t**3+3*t**2)*y[k+1]+(t**3-t**2)*h[k]*m[k+1]
def prof(pts,sig=.045):
    """key points -> curvature-smooth function"""
    x,y=zip(*pts);a,b=min(x),max(x);g=np.linspace(a-.4,b+.4,1600);st=g[1]-g[0];v=pchip(x,y,g)
    # extend the end slopes so smoothing does not flatten the tips
    o=np.argsort(x);xs=np.array(x)[o];ys=np.array(y)[o];l=g<a;r=g>b;v[l]=ys[0]+(g[l]-a)*(ys[1]-ys[0])/(xs[1]-xs[0]);v[r]=ys[-1]+(g[r]-b)*(ys[-1]-ys[-2])/(xs[-1]-xs[-2])
    n=int(4*sig/st);k=np.exp(-.5*(np.arange(-n,n+1)*st/sig)**2);k/=k.sum();s=np.convolve(np.pad(v,n,mode='edge'),k,'valid');return lambda q:np.interp(q,g,s)
def bspline(P,t,sym):
    """uniform cubic B-spline over control rows P (k,m,3); first end clamped, last end mirrored in x when sym"""
    a=2*P[0]-P[1];pre=[a]
    e=P[-2]*np.array([-1,1,1]) if sym else 2*P[-1]-P[-2];C=np.concatenate([np.array(pre),P,e[None]],0);k=len(P)
    s=t*(k-1);i=np.minimum(s.astype(int),k-2);u=(s-i)[:,None,None]
    return((1-u)**3*C[i]+(3*u**3-6*u**2+4)*C[i+1]+(-3*u**3+3*u**2+3*u+1)*C[i+2]+u**3*C[i+3])/6
class Mesh:
    def __init__(s,V,N,F,m):s.V=np.asarray(V,float);s.N=np.asarray(N,float);s.F=np.asarray(F,int);s.m=np.array([m]*len(s.F),dtype=object) if isinstance(m,str) else np.asarray(m,dtype=object)
    @staticmethod
    def grid(G,m):
        """G (a,b,3) -> triangles with analytic-quality normals"""
        a,b,_=G.shape;du=np.gradient(G,axis=0);dv=np.gradient(G,axis=1);n=np.cross(du,dv);l=np.linalg.norm(n,axis=2,keepdims=True);n=np.where(l>1e-12,n/np.maximum(l,1e-12),[0,1,0])
        I=np.arange(a*b).reshape(a,b);p,q,r,t=I[:-1,:-1].ravel(),I[1:,:-1].ravel(),I[1:,1:].ravel(),I[:-1,1:].ravel();return Mesh(G.reshape(-1,3),n.reshape(-1,3),np.concatenate([np.c_[p,q,r],np.c_[p,r,t]]),m)
    def cut(s,f,inside,where=None,src=None):
        """split faces along f=0; faces with f<0 get material `inside`"""
        f=np.where(np.abs(f)<2e-5,2e-5,f);el=np.ones(len(s.F),bool)
        if where is not None:el&=where[s.F].all(1)
        if src is not None:el&=np.isin(s.m,src if isinstance(src,(list,tuple)) else [src])
        sg=f[s.F]<0;c=sg.sum(1);mix=el&(c>0)&(c<3);s.m[el&(c==3)]=inside;s.ext=None
        if not mix.any():return s
        F=s.F[mix];M=s.m[mix];g=sg[mix];one=g.sum(1)==1;odd=np.where(one,g.argmax(1),(~g).argmax(1));r=np.arange(len(F));A=F[r,odd];B=F[r,(odd+1)%3];C=F[r,(odd+2)%3]
        E=np.concatenate([np.c_[A,B],np.c_[A,C]]);S=np.sort(E,1);U,inv=np.unique(S,axis=0,return_inverse=True);inv=inv.ravel();t=(f[U[:,0]]/(f[U[:,0]]-f[U[:,1]]))[:,None];nv=s.V[U[:,0]]*(1-t)+s.V[U[:,1]]*t;nn=s.N[U[:,0]]*(1-t)+s.N[U[:,1]]*t;nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
        b=len(s.V);n=len(F);s.ext=(U,t[:,0]);AB=b+inv[:n];AC=b+inv[n:];s.V=np.concatenate([s.V,nv]);s.N=np.concatenate([s.N,nn]);tip=np.where(one,inside,M);base=np.where(one,M,inside)
        s.F=np.concatenate([s.F[~mix],np.c_[A,AB,AC],np.c_[AB,B,C],np.c_[AB,C,AC]]);s.m=np.concatenate([s.m[~mix],tip,base,base]);return s
    def rim(s,sel):
        """directed boundary edges of a face selection"""
        F=s.F[sel];E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);k=E[:,0].astype(np.int64)*len(s.V)+E[:,1];r=E[:,1].astype(np.int64)*len(s.V)+E[:,0];return E[~np.isin(k,r)]
    def recess(s,mat,off,new,wall,skip0=True):
        """push faces of `mat` by off(V,N)->offset and close the step with walls; new=None deletes them"""
        sel=s.m==mat
        if not sel.any():return s
        E=s.rim(sel);ce=s.V[E]
        if skip0:E=E[~((np.abs(ce[:,0,0])<1e-4)&(np.abs(ce[:,1,0])<1e-4))]
        ids=np.unique(s.F[sel]);mp=np.full(len(s.V),-1);mp[ids]=len(s.V)+np.arange(len(ids));o=off(s.V[ids],s.N[ids]);V2=s.V[ids]+o
        a,b=E[:,0],E[:,1];A,B,C,D=s.V[a],s.V[b],V2[np.searchsorted(ids,b)],V2[np.searchsorted(ids,a)];nw=-np.cross(B-A,D-A);nw/=np.linalg.norm(nw,axis=1,keepdims=True)+1e-12
        acc={};
        for i in range(len(E)):
            for q in(a[i],b[i]):acc[q]=acc.get(q,0)+nw[i]
        na=np.array([acc[q] for q in a]);nb=np.array([acc[q] for q in b]);na/=np.linalg.norm(na,axis=1,keepdims=True)+1e-12;nb/=np.linalg.norm(nb,axis=1,keepdims=True)+1e-12
        n0=len(s.V)+len(ids);k=len(E);W=np.concatenate([A,B,C,D]);WN=np.concatenate([na,nb,nb,na]);i=n0+np.arange(k);wf=np.concatenate([np.c_[i,i+2*k,i+k],np.c_[i,i+3*k,i+2*k]])
        s.V=np.concatenate([s.V,V2,W]);s.N=np.concatenate([s.N,s.N[ids],WN])
        if new is None:s.F=np.concatenate([s.F[~sel],wf]);s.m=np.concatenate([s.m[~sel],np.array([wall]*len(wf),dtype=object)])
        else:s.F=np.concatenate([s.F[~sel],mp[s.F[sel]],wf]);s.m=np.concatenate([s.m[~sel],np.array([new]*int(sel.sum()),dtype=object),np.array([wall]*len(wf),dtype=object)])
        return s
    def drop(s,mat):k=s.m!=mat;s.F=s.F[k];s.m=s.m[k];return s
    def out(s):
        c=s.V.mean(0)*[0,1,1]
        if ((s.V-c)*s.N).sum()<0:s.N=-s.N
        T=np.cross(s.V[s.F[:,1]]-s.V[s.F[:,0]],s.V[s.F[:,2]]-s.V[s.F[:,0]])
        if (T*s.N[s.F[:,0]]).sum()<0:s.F=s.F[:,::-1]
        return s
    def mirrored(s):return Mesh(s.V*[-1,1,1],s.N*[-1,1,1],s.F[:,::-1],s.m.copy())
    def both(s):return s+s.mirrored()
    def __add__(s,o):return Mesh(np.concatenate([s.V,o.V]),np.concatenate([s.N,o.N]),np.concatenate([s.F,o.F+len(s.V)]),np.concatenate([s.m,o.m]))
    def move(s,d):s.V=s.V+np.asarray(d,float);return s
    def rot(s,ax,a,c=(0,0,0)):
        c=np.asarray(c,float);i,j={'x':(1,2),'y':(2,0),'z':(0,1)}[ax];R=np.eye(3);R[i,i]=R[j,j]=np.cos(a);R[i,j]=-np.sin(a);R[j,i]=np.sin(a);s.V=(s.V-c)@R.T+c;s.N=s.N@R.T;return s
    def compact(s):u,i=np.unique(s.F,return_inverse=True);s.V=s.V[u];s.N=s.N[u];s.F=i.reshape(-1,3);return s
# ---- 2D outlines
def curve(P,n=14,closed=True,tight=.0):
    """Catmull-Rom through points; repeat a point to sharpen the corner"""
    P=np.asarray(P,float);k=len(P);o=[]
    for i in range(k if closed else k-1):
        g=(lambda j:P[j%k]) if closed else(lambda j:P[min(max(j,0),k-1)]);a,b,c,d=g(i-1),g(i),g(i+1),g(i+2);t=np.linspace(0,1,n,endpoint=False)[:,None]
        o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    o=np.concatenate(o);return o if closed else np.concatenate([o,P[-1:]])
def rpoly(P,r=.03,n=6):
    """polygon with rounded corners"""
    P=np.asarray(P,float);k=len(P);R=r if hasattr(r,'__len__') else[r]*k;o=[]
    for i in range(k):
        a,b,c=P[i-1],P[i],P[(i+1)%k];u=a-b;v=c-b;lu=np.linalg.norm(u);lv=np.linalg.norm(v);q=min(R[i],lu*.48,lv*.48);p0=b+u/lu*q;p1=b+v/lv*q
        for t in np.linspace(0,1,n):o.append((1-t)**2*p0+2*t*(1-t)*b+t*t*p1)
    return np.array(o)
def sdf(C,p,closed=True):
    """signed distance to a closed outline (negative inside), or unsigned to an open line"""
    A=C if closed else C[:-1];B=np.roll(C,-1,0) if closed else C[1:];out=np.empty(len(p))
    for s in range(0,len(p),4000):
        q=p[s:s+4000][:,None];ab=(B-A)[None];ap=q-A[None];t=np.clip((ap*ab).sum(2)/np.maximum((ab*ab).sum(2),1e-15),0,1);d=np.sqrt(((ap-ab*t[...,None])**2).sum(2).min(1))
        if closed:
            y=q[...,1];c=(A[None,:,1]>y)!=(B[None,:,1]>y);xi=A[None,:,0]+(y-A[None,:,1])*(B-A)[None,:,0]/np.where(np.abs((B-A)[None,:,1])<1e-12,1e-12,(B-A)[None,:,1]);ins=((c&(q[...,0]<xi)).sum(1)%2)==1;d=np.where(ins,-d,d)
        out[s:s+4000]=d
    return out
# ---- solids
def flat(V,F,m):
    V=np.asarray(V,float);F=np.asarray(F,int);T=V[F];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;return Mesh(T.reshape(-1,3),np.repeat(n,3,0),np.arange(len(F)*3).reshape(-1,3),m)
def box(w,h,d,c,m,b=.004,rx=0,ry=0,rz=0):
    """box with a small bevel and smooth-ish corners"""
    s=np.array([w,h,d])/2;b=min(b,*(s*.9));V=[];
    for x in(-1,1):
        for y in(-1,1):
            for z in(-1,1):
                g=np.array([x,y,z])
                for k in range(3):o=s-b;o[k]=s[k];V.append(g*o)
    V=np.array(V);from itertools import product
    idx=lambda x,y,z,k:((x>0)*4+(y>0)*2+(z>0))*3+k;F=[];
    def quad(a,bq,c2,d2):F.extend([(a,bq,c2),(a,c2,d2)])
    for k in range(3):
        i,j=(k+1)%3,(k+2)%3
        for sg in(-1,1):
            q=[]
            for u,v in((-1,-1),(1,-1),(1,1),(-1,1)):
                t=[0,0,0];t[k]=sg;t[i]=u;t[j]=v;q.append(idx(*t,k))
            quad(*(q if sg>0 else q[::-1]))
    for k in range(3):
        i,j=(k+1)%3,(k+2)%3
        for u,v in product((-1,1),(-1,1)):
            t=[0,0,0];t[i]=u;t[j]=v;t[k]=-1;a=idx(*t,i);b2=idx(*t,j);t[k]=1;c2=idx(*t,i);d2=idx(*t,j);q=[a,b2,d2,c2];quad(*(q if u*v>0 else q[::-1]))
    for x,y,z in product((-1,1),repeat=3):
        q=[idx(x,y,z,0),idx(x,y,z,1),idx(x,y,z,2)];F.append(q if x*y*z>0 else q[::-1])
    M=flat(V,F,m)
    for a,r in(('x',rx),('y',ry),('z',rz)):
        if r:M.rot(a,r)
    return M.move(c)
def tube(P,r,m,n=10,sub=5,cap=True):
    P=np.asarray(P,float);C=curve(P,sub,False) if len(P)>2 else np.array([P[0],P[1]]);k=len(C);T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);up=np.array([0,1.,0]) if abs(T[0][1])<.9 else np.array([1.,0,0]);R=np.broadcast_to(np.asarray(r,float),(k,)) if np.ndim(r)==0 else np.interp(np.linspace(0,1,k),np.linspace(0,1,len(r)),r)
    a=np.linspace(0,2*np.pi,n+1);G=np.empty((k,n+1,3));N=np.empty_like(G);e=np.cross(T[0],up);e/=np.linalg.norm(e)
    for i in range(k):e=e-T[i]*e.dot(T[i]);e/=np.linalg.norm(e);f=np.cross(T[i],e);N[i]=np.cos(a)[:,None]*e+np.sin(a)[:,None]*f;G[i]=C[i]+N[i]*R[i]
    M=Mesh.grid(G,m);M.N=N.reshape(-1,3);q=M.F[0];
    if np.dot(np.cross(M.V[q[1]]-M.V[q[0]],M.V[q[2]]-M.V[q[0]]),M.N[q[0]])<0:M.F=M.F[:,::-1]
    if cap:
        for i,sg in((0,-1),(k-1,1)):
            V=np.concatenate([C[i:i+1],G[i,:-1]]);f=np.array([(0,1+j,1+(j+1)%n) for j in range(n)]);Q=Mesh(V,np.repeat((T[i]*sg)[None],n+1,0),f,m);t=np.cross(V[f[0][1]]-V[0],V[f[0][2]]-V[0])
            if t.dot(T[i]*sg)<0:Q.F=Q.F[:,::-1]
            M=M+Q
    return M
def lathe(P,m,n=48,ax='x',arc=(0,2*np.pi)):
    """revolve (axial, radius) points about the x axis; normals split at repeated points"""
    P=np.asarray(P,float);out=None;segs=[];cur=[P[0]]
    for i in range(1,len(P)):
        if np.allclose(P[i],P[i-1]):segs.append(cur);cur=[P[i]]
        else:cur.append(P[i])
    segs.append(cur);a=np.linspace(*arc,n+1)
    for sg in segs:
        if len(sg)<2:continue
        Q=np.array(sg);G=np.stack([np.stack([np.full(n+1,x),np.sin(a)*r,np.cos(a)*r],1) for x,r in Q]);M=Mesh.grid(G,m);t=np.gradient(Q,axis=0);nr=np.c_[-t[:,1],t[:,0]];nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-12;M.N=np.stack([np.stack([np.full(n+1,u),np.sin(a)*v,np.cos(a)*v],1) for u,v in nr]).reshape(-1,3)
        f=M.F;T=np.cross(M.V[f[:,1]]-M.V[f[:,0]],M.V[f[:,2]]-M.V[f[:,0]]);s=(T*M.N[f].mean(1)).sum()
        if s<0:M.F=M.F[:,::-1]
        out=M if out is None else out+M
    return out
def plate(C,t,m,axis='y',c=0.,fn=None,edge=None):
    """extrude a 2D outline: axis y -> (x,z) plan, axis x -> (z,y) side, axis z -> (x,y) front. c = centre plane"""
    from mathutils.geometry import tessellate_polygon
    C=np.asarray(C,float);n=len(C);tri=np.array([[v for v in t3] for t3 in tessellate_polygon([[(p[0],p[1],0) for p in C]])]);out=[]
    def pt(p,h):
        if axis=='y':return np.c_[p[:,0],np.full(len(p),c+h),p[:,1]]
        if axis=='x':return np.c_[np.full(len(p),c+h),p[:,1],p[:,0]]
        return np.c_[p[:,0],p[:,1],np.full(len(p),c+h)]
    ax={'y':1,'x':0,'z':2}[axis];M=None
    for h in(t/2,-t/2):
        V=pt(C,h);nr=np.zeros(3);nr[ax]=np.sign(h);F=tri.copy();T=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);fl=T@nr<0;F[fl]=F[fl][:,::-1];Q=Mesh(V,np.repeat(nr[None],n,0),F,m);M=Q if M is None else M+Q
    A=pt(C,t/2);B=pt(C,-t/2);j=np.roll(np.arange(n),-1);V=np.concatenate([A,B]);F=np.concatenate([np.c_[np.arange(n),j,j+n],np.c_[np.arange(n),j+n,np.arange(n)+n]]);S=flat(V,F,edge or m);ctr=V.mean(0)
    ar=np.sum(C[:,0]*np.roll(C[:,1],-1)-np.roll(C[:,0],-1)*C[:,1])
    # orient walls outward using the outline's winding
    e=C[j]-C;o2=np.c_[e[:,1],-e[:,0]]*np.sign(ar);o3={'y':np.c_[o2[:,0],0*o2[:,0],o2[:,1]],'x':np.c_[0*o2[:,0],o2[:,1],o2[:,0]],'z':np.c_[o2[:,0],o2[:,1],0*o2[:,0]]}[axis];o3=np.concatenate([o3,o3]);nn=S.N[S.F[:,0]];fl=(nn*o3).sum(1)<0;S.F[fl]=S.F[fl][:,::-1];S.N[S.F[fl].ravel()]*=-1;M=M+S
    if fn is not None:M.V=fn(M.V)
    return M
