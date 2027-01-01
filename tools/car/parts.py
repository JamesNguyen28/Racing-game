"""Everything bolted to the shell: aero, lights, mirrors, running gear, interior."""
from surf import *
import body
from body import NEW,KIND,IZ,IY,PROTO,TZ,xm,ysh,yd,yb,tuck,cw,cy,csec,section,RA,AR,surface_x,drop_y
def foil(cx,cyy,cz,span,ch,ang,m,camber=.05,th=.11,n=22,bow=0.):
    n=[5,9,22][body.DET]
    """inverted wing with rounded tips"""
    t=(1-np.cos(np.linspace(0,np.pi,n)))/2;yt=th*5*(.2969*np.sqrt(t)-.126*t-.3516*t**2+.2843*t**3-.1036*t**4)*ch;yc=-camber*4*t*(1-t)*ch
    pz=np.r_[(.5-t)*ch,((.5-t)*ch)[::-1][1:]];py=np.r_[yc+yt,(yc-yt)[::-1][1:]];c,s=np.cos(ang),np.sin(ang);xs=np.linspace(-span/2,span/2,[3,7,25][body.DET]);G=np.stack([np.stack([np.full(len(pz),x+cx),cyy+py*c-pz*s*-1*-1+bow*(1-(2*x/span)**2),cz+pz*c+py*s],1) for x in xs]);M=Mesh.grid(G,m).out()
    return M
def ellip(c,r,m,p=2.6,n=24,cutz=None):
    n=[4,8,24][body.DET]
    a=np.linspace(-np.pi/2,np.pi/2,n);b=np.linspace(0,2*np.pi,2*n+1);f=lambda q:np.sign(q)*np.abs(q)**(2/p);G=np.stack([np.stack([r[0]*f(np.cos(u))*f(np.cos(b)),r[1]*f(np.cos(u))*f(np.sin(b)),np.full(len(b),r[2]*f(np.sin(u)))],1) for u in a]);M=Mesh.grid(G,m);M.N=np.sign(M.V)*np.abs(M.V/r)**(p-1)/r;M.N/=np.linalg.norm(M.N,axis=1,keepdims=True)+1e-12
    T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]])
    if (T*M.N[M.F[:,0]]).sum()<0:M.F=M.F[:,::-1]
    return M.move(c)
def aero(raw):
    P=[];y0=.088;top=drop_y(raw)
    # splitter follows the nose in plan
    z=np.linspace(body.Z0-.005,.42,26);x=xm(z)+.035;x[0]=.02;x[1]=.30;zz=z+.075;zz[-1]=.42;C=np.c_[np.r_[x,-x[::-1]],np.r_[zz,zz[::-1]]];P.append(plate(C,.012,'Carbon','y',y0));P.append(plate(C*[.985,.985],.03,'Black','y',y0+.02))
    for s in(-1,1):
        if body.DET>1:P.append(tube([(s*.34,.095,.985),(s*.34,.215,.90)],.006,'Steel',8))
        P.append(plate(rpoly([(.42,.082),(.93,.082),(.90,.185),(.60,.175),(.42,.14)],.02),.01,'Carbon','x',s*(xm(np.array([.6]))[0]+.04)))
    det=body.DET
    if NEW:import more;P+=more.nose(KIND,det,foil)
    # intake: honeycomb-dark panel, two blades, centre bar
    if not NEW:P.append(plate(rpoly([(-.62,.09),(.62,.09),(.60,.40),(-.60,.40)],.04),.01,'MeshDark','z',.80 if not PROTO else .84)) if not PROTO else P.append(plate(rpoly([(-.62,.09),(.62,.09),(.60,.33),(-.60,.33)],.04),.01,'MeshDark','z',.86));
    for y in((.175,.225,.275) if not PROTO else (.18,.23))[:3 if det>1 and not NEW else 0]:P.append(box(1.02,.008,.045,(0,y,.862+.05*PROTO),'Black',.003))
    for q in np.linspace(-.42,.42,9 if det>1 and not NEW else 0):P.append(box(.006,.17-.05*PROTO,.03,(q,.225-.02*PROTO,.85+.05*PROTO),'Black',.002))
    if not NEW:P.append(foil(0,.148,.905,1.0,.10,.12,'Carbon',.03,.10))
    # canards on the nose corners
    for y,l,z0 in((.30,.36,.78),(.425,.30,.72))[:2 if det and not NEW else 0]:
        zz=np.linspace(z0,z0-l,14);yy=y+np.linspace(0,.085,14)**1.0;xs=surface_x(raw,zz,yy);ok=~np.isnan(xs);zz,yy,xs=zz[ok],yy[ok],xs[ok];w=.075*np.sin(np.linspace(.35,np.pi*.86,len(zz)))**.6
        for d in(0,-.006):
            G=np.stack([np.c_[xs-.02,yy+d,zz],np.c_[xs+w,yy+d+.004,zz],np.c_[xs+w+.004,yy+d+(.018 if d==0 else 0),zz]]);M=Mesh.grid(G,'Carbon');up=1 if d==0 else -1
            if (M.N[:,1]*up).mean()<0:M.N=-M.N
            T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]])
            if (T*M.N[M.F[:,0]]).sum()<0:M.F=M.F[:,::-1]
            P.append(M.both())
    # side blades
    z=np.linspace(-.42,RA+.40,20);xo=xm(z)-tuck(z)*.25+.035;C=np.c_[np.r_[xo,np.full(20,.74)],np.r_[z,z[::-1]]];P.append(plate(C,.012,'Carbon','y',y0).both());
    for q in(-.50,RA+.48)[:2 if det>1 else 0]:P.append(plate(rpoly([(q-.07,.088),(q+.07,.088),(q+.05,.175),(q-.05,.175)],.02),.008,'Carbon','x',xm(np.array([q]))[0]+.022).both())
    # floor, firewall and wheel wells
    P.append(plate([(-.85,-.41),(.85,-.41),(.87,RA+.38),(-.87,RA+.38)],.012,'Black','y',.112));P.append(plate([(-.60,.75),(.60,.75),(.60,-.41),(-.60,-.41)],.01,'Black','y',.12));P.append(plate([(-.60,RA+.38),(.60,RA+.38),(.60,RA-.43),(-.60,RA-.43)],.01,'Black','y',.12))
    for a,r in((0,AR+.001),(RA,AR+.007)):
        w=lathe([(x,r) for x in np.linspace(.60,.955 if a==0 else .975,[4,6,14][det])],'Black',[8,16,36][det],arc=(-.75,np.pi+.75)).move((0,.355,a));w.N=-w.N;w.F=w.F[:,::-1];lim=np.array([top(x,z,9) for x,_,z in w.V])-.022;w.V[:,1]=np.where(w.V[:,0]<.94,np.minimum(w.V[:,1],lim),w.V[:,1]);P.append(w.both());P.append(plate(np.c_[a+r*np.cos(np.linspace(0,2*np.pi,40,endpoint=False)),.355+r*np.sin(np.linspace(0,2*np.pi,40,endpoint=False))],.01,'Black','x',.60).both()) if a else None
    # tail: recessed panel, diffuser, exhausts
    S=section(np.array([TZ+.005]));S=bspline(S,np.linspace(0,1,[15,36,70][det]),True)[:,0,:2];o=np.r_[S,(S*[-1,1])[::-1][1:]];A=P;P=[];dz=TZ+3.56;c=np.array([0,.50 if PROTO else .55]);d=o-c;l=np.linalg.norm(d,axis=1,keepdims=True)
    lip=lambda k,z:np.c_[c+d*(1-k/l),np.full(len(o),z)]
    G=np.stack([lip(0,TZ+.004),lip(.010,TZ-.006),lip(.024,TZ-.002),lip(.030,TZ+.015),lip(.032,TZ+.07)]);M=Mesh.grid(G,'Paint1');
    T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]]);
    if T[:len(o)*2,2].sum()>0:M.F=M.F[:,::-1]
    if M.N[len(o):2*len(o),2].mean()>0:M.N=-M.N
    A.append(M);q=c+d*(1-.030/l);A.append(plate(q,.01,'MeshDark','z',TZ+.063))
    if PROTO:return A+tail_proto(det)
    if NEW:return A+more.tail(KIND,det,TZ,foil,face)
    P.append(plate(rpoly([(-.86,.80),(.86,.80),(.885,.72),(.86,.55),(.50,.50),(.42,.60),(-.42,.60),(-.50,.50),(-.86,.55),(-.885,.72)],.03),.012,'Black','z',-3.512))
    P.append(plate(rpoly([(-.40,.775),(.40,.775),(.37,.635),(-.37,.635)],.02),.012,'Paint1','z',-3.524))
    for s in(-1,1):
        for k,x in enumerate((.56,.665,.77)):P.append(plate(rpoly([(s*(x-.022),.755),(s*(x+.022),.755),(s*(x+.040),.60),(s*(x-.004),.60)],.012),.022,'Tail','z',-3.522));
    P.append(box(.16,.022,.02,(0,.605,-3.522),'Rain',.004))
    for s in(-1,1)[:2 if det else 0]:
        e=lathe([(-.0,.050),(.16,.050),(.16,.050),(.165,.0535),(.16,.057),(.16,.057),(0,.058)],'Steel',32);e.rot('y',np.pi/2);e.move((s*.095,.47,-3.44));P.append(e);i=lathe([(0,.0),(.001,.050)],'Black',24);i.rot('y',np.pi/2);i.move((s*.095,.47,-3.47));P.append(i)
    P.append(plate(rpoly([(-.19,.545),(.19,.545),(.19,.395),(-.19,.395)],.05),.01,'Black','z',-3.505))
    zz=np.linspace(-2.98,-3.66,12);yy=.10+.24*((zz+2.98)/-.68)**1.25;
    for d,sg in((0,1),(-.01,-1)):
        G=np.stack([np.c_[np.full(12,x),yy+d,zz] for x in(-.80,-.4,0,.4,.80)]);M=Mesh.grid(G,'Carbon')
        if M.N[:,1].mean()*sg<0:M.N=-M.N
        T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]])
        if (T*M.N[M.F[:,0]]).sum()<0:M.F=M.F[:,::-1]
        P.append(M)
    for x in(-.80,-.56,-.30,-.10,.10,.30,.56,.80)[::1 if det else 7]:P.append(plate(np.array([(-2.98,.10),(-3.66,.335),(-3.68,.20),(-3.60,.085),(-2.98,.085)]),.009,'Carbon','x',x))
    # wing on swan necks
    yw=1.235;zw=-3.60;P.append(foil(0,yw,zw,1.80,.33,.16,'Carbon',.055,.11,bow=.012));P.append(foil(0,yw+.055,zw-.205,1.80,.10,.62,'Carbon',.05,.10,bow=.012))
    for s in(-1,1):
        P.append(plate(rpoly([(zw+.23,yw-.15),(zw+.24,yw+.045),(zw+.16,yw+.075),(zw-.28,yw+.135),(zw-.31,yw+.06),(zw-.27,yw-.17),(zw+.10,yw-.20)],.03),.010,'Carbon','x',s*.905));P.append(plate(rpoly([(zw+.21,yw-.03),(zw+.20,yw+.045),(zw-.25,yw+.10),(zw-.26,yw+.05)],.02),.004,'Paint1','x',s*.913))
        sw=curve([(-3.06,.80),(-3.10,.98),(-3.20,1.17),(-3.36,1.30),(-3.52,1.325),(-3.60,1.30),(-3.62,1.262),(-3.60,1.255),(-3.50,1.272),(-3.40,1.255),(-3.29,1.15),(-3.23,.98),(-3.24,.80)],8);P.append(plate(sw,.013,'Black','x',s*.36));P.append(box(.07,.012,.24,(s*.36,.852,-3.15),'Black',.004))
    return A+P
def tail_proto(det):
    P=[]
    for s in(-1,1):
        P.append(plate(rpoly([(s*.93,.74),(s*.80,.75),(s*.77,.42),(s*.90,.40)],.03),.012,'Black','z',TZ+.045))
        for k in range(4):P.append(box(.085,.016,.024,(s*.852,.68-.065*k,TZ+.034),'Tail',.004))
        # long fins that carry the wing
        P.append(plate(rpoly([(-2.98,.70),(-3.20,.80),(-3.44,.985),(-3.98,1.03),(-4.0,.86),(-3.84,.60),(-3.70,.52),(-3.2,.60)],.05),.014,'Carbon','x',s*.955));P.append(plate(rpoly([(-3.46,.955),(-3.95,.99),(-3.955,.93),(-3.50,.905)],.02),.004,'Paint1','x',s*.965))
    P.append(box(.14,.03,.02,(0,.46,TZ+.04),'Rain',.004));P.append(foil(0,.955,-3.77,1.90,.31,.15,'Carbon',.055,.11,bow=.01));P.append(foil(0,1.005,-3.965,1.90,.09,.6,'Carbon',.05,.10,bow=.01))
    e=bspline(csec(np.array([body.C1+.03])),np.linspace(0,1,24),True)[:,0,:2]*[.97,1]-[0,.006];P.append(plate(np.r_[e,(e*[-1,1])[::-1][1:]],.004,'MeshDark','z',body.C1+.03))
    # shark fin on the spine
    f=curve([(-1.95,.98),(-2.3,1.02),(-2.8,1.06),(-3.45,1.075),(-3.62,1.06),(-3.64,.9),(-3.60,.62),(-3.40,.60),(-2.6,.80)],8);P.append(plate(f,.014,'Paint1','x',0.))
    zz=np.linspace(TZ+.60,TZ-.16,12);yy=.10+.25*((zz-zz[0])/-.76)**1.25
    for d,sg in((0,1),(-.01,-1)):P.append(face(Mesh.grid(np.stack([np.c_[np.full(12,x),yy+d,zz] for x in(-.86,-.4,0,.4,.86)]),'Carbon'),(0,sg,0)))
    for x in(-.86,-.62,-.36,-.12,.12,.36,.62,.86)[::1 if det else 7]:P.append(plate(np.array([(TZ+.60,.10),(TZ-.16,.345),(TZ-.18,.21),(TZ-.1,.085),(TZ+.60,.085)]),.009,'Carbon','x',x))
    for s in(-1,1)[:2 if det else 0]:
        e=lathe([(0,.040),(.10,.040),(.10,.040),(.105,.0435),(.10,.047),(.10,.047),(0,.048)],'Steel',24);e.rot('y',np.pi/2);e.move((s*.36,.42,TZ+.06));P.append(e);q=lathe([(0,0),(.001,.040)],'Black',20);q.rot('y',np.pi/2);q.move((s*.36,.42,TZ+.035));P.append(q)
    return P
def lights(raw):
    P=[];det=body.DET;top=drop_y(raw);global RAW;RAW=raw
    if NEW:import more;return more.lamps(KIND,top,det)
    if PROTO:
        for q,(z0,l) in enumerate(((.80,.30),(.735,.34),(.67,.36))):
            zs=np.linspace(z0-.035,z0-l*.85,7);xs=.638+.105*q+.006*np.sin(np.linspace(0,3,7));P.append(tube(np.c_[xs,[top(x,z,.5)-.016 for x,z in zip(xs,zs)],zs],.0085,'Head',[3,5,8][det],2).both())
        return P
    # daytime blade and four projectors inside each headlight
    C=curve([(.52,.805),(.64,.775),(.755,.68),(.848,.53),(.86,.445)],10,False);y=np.array([top(x,z,.6) for x,z in C]);P.append(tube(np.c_[C[:,0],y-.012,C[:,1]],.0058,'Head',[3,5,8][det],1).both())
    if det<2:return P
    for x,z in((.60,.765),(.685,.713),(.757,.633),(.808,.553)):
        y=top(x,z,.6);l=lathe([(0,0),(.006,.012),(.010,.0205)],'Head',18);l.rot('y',-np.pi/2);l.move((x,y-.030,z));P.append(l.both());r=lathe([(.0,.021),(.014,.024),(.014,.024),(.012,.029),(0,.029)],'Steel',18);r.rot('y',-np.pi/2);r.move((x,y-.032,z));P.append(r.both())
    return P
def surface_z(x,y):
    """frontmost z of the body at (x,y)"""
    from mathutils.bvhtree import BVHTree;from mathutils import Vector
    global RAWB
    if globals().get('RAWB',(0,))[0] is not RAW:RAWB=(RAW,BVHTree.FromPolygons([tuple(v) for v in RAW.V],[tuple(int(k) for k in f) for f in RAW.F]))
    h=RAWB[1].ray_cast(Vector((x,y,3)),Vector((0,0,-1)));return h[0].z if h[0] else .9
def mirrors(both=True):
    P=[];m=ellip((1.015,.955,-.74),(.115,.058,.085),'Paint1',3.0);m.cut(m.V[:,2]+.775,'_x');m.drop('_x');P.append(m);P.append(plate(np.c_[1.015+.106*np.sign(np.cos(t:=np.linspace(0,2*np.pi,40,endpoint=False)))*np.abs(np.cos(t))**.66,.955+.052*np.sign(np.sin(t))*np.abs(np.sin(t))**.66],.006,'Black','z',-.772));P.append(plate(np.c_[1.015+.098*np.sign(np.cos(t))*np.abs(np.cos(t))**.66,.955+.046*np.sign(np.sin(t))*np.abs(np.sin(t))**.66],.002,'MirrorL','z',-.7765))
    MO=(-.10,-.12,.32) if PROTO else (-.03,-.04,.36) if KIND=='tarrano' else (-.02,.085,-.42) if NEW else (0,0,0);P=[q.move(MO) for q in P]
    if PROTO:P.append(tube([(.56,.56,-.36),(.72,.66,-.39),(.86,.80,-.41)],[.016,.012,.013],'Carbon',10))
    elif NEW:x,y,z=MO;P.append(tube([(.73,.775+y*.9,-.70+z),(.84+x,.85+y,-.715+z),(.95+x,.915+y,-.735+z)],[.016,.012,.013],'Carbon',10))
    else:P.append(tube([(.74,.775,-.70),(.84,.85,-.715),(.95,.915,-.735)],[.016,.012,.013],'Carbon',10))
    L=P[0]
    for q in P[1:]:L=L+q
    R=L.mirrored();R.m[R.m=='MirrorL']='MirrorR';return[L,R]
# ---- wheel: origin at the hub, +x outboard
def wheel():
    P=[];R=.355;h=.15;det=body.DET;sg=72 if det>1 else 26
    # tyre: tread with two shallow grooves, rounded shoulders, bulged sidewall
    pr=[(-.118,.243),(-.140,.262),(-.151,.292),(-.146,.323),(-.132,.343),(-.112,.3525),(-.06,.3548),(0,.355),(.06,.3548),(.112,.3525),(.132,.343),(.146,.323),(.151,.292),(.140,.262),(.118,.243)];P.append(lathe(np.c_[curve(pr,4,False) if det>1 else pr[::2]],'Tyre',sg))
    if det>1:P.append(lathe(curve([(.150,.300),(.1512,.303),(.150,.306)],4,False),'TyreMark',72))
    rim=[(.128,.236),(.134,.246),(.128,.252),(.118,.2475),(.118,.2475),(.105,.236),(.06,.226),(-.09,.222),(-.128,.244)];P.append(lathe([(.128,.252),(.135,.247),(.132,.238),(.118,.231),(.10,.2275),(.05,.224),(-.11,.226),(-.125,.244)],'Rim',sg))
    inner=lathe([(-.11,.2255),(.05,.2235),(.10,.227)],'Rim',sg);inner.N=-inner.N;inner.F=inner.F[:,::-1];P.append(inner)
    # seven split spokes with a dished face
    for i in range(7):
        a=i/7*2*np.pi
        for s in(-1,1):
            k=13 if det>1 else 4;u=np.linspace(0,1,k);r=.052+.182*u;an=a+s*(.05+.155*u**1.25);x=.052+.066*u**1.7;w=.0135-.003*u+.004*u**6;dp=.030-.010*u;rad=np.stack([0*an,np.sin(an),np.cos(an)],1);tg=np.stack([0*an,np.cos(an),-np.sin(an)],1);sec=[(-1,-1),(-1,.55),(-.72,1),(0,1.08),(.72,1),(1,.55),(1,-1),(-1,-1)] if det>1 else [(-1,-1),(-1,1),(1,1),(1,-1)]
            G=np.stack([rad*r[:,None]+tg*(w*p)[:,None]+np.c_[x+dp*(q-1)*.5,0*x,0*x] for p,q in sec]);M=Mesh.grid(G,'Rim');n=M.N;T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]]);
            c=(rad*r[:,None]+np.c_[x-dp*.5,0*x,0*x]);cc=np.tile(c,(len(sec),1))
            if ((M.V-cc)*M.N).sum()<0:M.N=-M.N
            if (T*M.N[M.F[:,0]]).sum()<0:M.F=M.F[:,::-1]
            P.append(M)
    P.append(lathe([(-.03,.075),(.035,.072),(.052,.062),(.056,.046),(.056,.046),(.050,.044),(.050,.044),(.050,.036)],'Rim',40 if det>1 else 10));P.append(lathe([(.05,.036),(.084,.033),(.088,.028),(.088,.028),(.080,.0),(.080,0)],'Nut',6))
    P.append(lathe([(-.045,.190),(-.045,.095),(-.045,.095),(-.018,.09),(-.012,.05)],'Disc',56 if det>1 else 20));P.append(lathe([(-.012,.095),(-.012,.190),(-.012,.190),(-.045,.190)],'Disc',56 if det>1 else 20))
    for i in range(24 if det>1 else 0):
        a=i/24*2*np.pi
        for j in range(3):
            an=a+j*.075;r=.120+j*.027;P.append(lathe([(0,.0),(.0006,.0042)],'Black',6).move((-.0118,np.sin(an)*r,np.cos(an)*r)))
    return P
def caliper():
    a=(np.pi*.80,np.pi*1.22) # rearward side
    P=[lathe([(-.062,.118),(.006,.118),(.006,.118),(.010,.124),(.010,.196),(.004,.203),(-.058,.203),(-.064,.196),(-.064,.124),(-.062,.118)],'Caliper',14,arc=(np.pi*.78,np.pi*1.22))]
    for q in(np.pi*.78,np.pi*1.22):
        p=np.array([(-.062,.120),(.008,.120),(.008,.200),(-.062,.200)]);V=np.stack([np.array([x,np.sin(q)*r,np.cos(q)*r]) for x,r in p]);P.append(flat(np.concatenate([V,V]),[(0,1,2),(0,2,3),(4,6,5),(4,7,6)],'Caliper'))
    return P

# ---- interior. Driver on the left (x>0)
DX=0. if PROTO else .36
def inner(z):
    """half outline of the cabin at z as (y,x), for keeping interior parts inside the skin"""
    c=bspline(csec(np.array([float(z)])),np.linspace(0,1,60),True)[:,0];i=np.argsort(c[:,1]);return c[i,1],c[i,0]
def tuckin(P,m,ylo=.70):
    P=np.array(P,float)
    for p in P:
        if p[1]>ylo:
            y,x=inner(p[2]+IZ);y=y-IY;p[1]=min(p[1],y.max()-m);lim=max(.02,np.interp(p[1]+m*.6,y,x)-m);p[0]=np.sign(p[0])*min(abs(p[0]),lim)
    return P
def sweep(P,xs,m,f=None):
    """profile (z,y) swept across the car"""
    P=np.asarray(P,float);G=np.stack([np.c_[np.full(len(P),x),P[:,1],P[:,0]] for x in xs])
    if f:G=f(G)
    return Mesh.grid(G,m)
def face(M,d):
    """turn a sheet so its normals point along d"""
    if (M.N@np.asarray(d,float)).sum()<0:M.N=-M.N
    T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]])
    if (T*M.N[M.F[:,0]]).sum()<0:M.F=M.F[:,::-1]
    return M
def seat(cx,lvl=1):
    P=[];n=26;t=np.linspace(0,1,n)
    # spine of the shell from the front edge of the cushion to the headrest
    sp=curve([(-1.12,.335),(-1.24,.285),(-1.46,.235),(-1.60,.255),(-1.665,.36),(-1.70,.55),(-1.735,.74),(-1.765,.92),(-1.77,1.0)],8,False);k=len(sp);u=np.linspace(0,1,k);tg=np.gradient(sp,axis=0);tg/=np.linalg.norm(tg,axis=1,keepdims=True);nr=np.c_[-tg[:,1],tg[:,0]]*-1
    w=np.interp(u,[0,.2,.42,.6,.78,.86,.93,1],[.235,.25,.225,.24,.265,.20,.165,.13]);dp=np.interp(u,[0,.15,.35,.5,.62,.78,.84,.92,1],[.05,.10,.15,.12,.15,.11,.05,.11,.04])
    v=np.linspace(-1,1,25);G=[]
    for i in range(k):
        lift=dp[i]*np.abs(v)**3.2;pz=sp[i,0]+nr[i,0]*lift;py=sp[i,1]+nr[i,1]*lift;G.append(np.c_[cx+w[i]*np.sign(v)*np.abs(v)**.9,py,pz])
    G=np.stack(G);A=face(Mesh.grid(G,'Suede'),(0,.6,.8));B=Mesh(A.V-A.N*.016,-A.N,A.F[:,::-1],'Carbon');P+=[A,B];
    e=np.concatenate([G[:,0],G[-1,1:],G[::-1,-1][1:],G[0,::-1][1:-1]]);P.append(tube(np.r_[e[::3],e[:1]],.011,'Carbon',6,2,False))
    # belts
    for s in(-1,1):P.append(tube([(cx+s*.075,.93,-1.735),(cx+s*.085,.78,-1.66),(cx+s*.075,.55,-1.60),(cx+s*.03,.38,-1.53)],.019,'Belt',4,6));P.append(tube([(cx+s*.225,.31,-1.55),(cx+s*.12,.335,-1.50),(cx+s*.03,.37,-1.52)],.017,'Belt',4,6))
    P.append(lathe([(0,0),(.0,.03),(.014,.028),(.018,0)],'Steel',16).rot('y',-np.pi/2).move((cx,.375,-1.51)));return P
def interior(C):
    P=[]
    # inner skin so the roof and pillars exist from the driver's seat
    k=np.isin(C.m,['Paint1','Frit','Gap','Black']);L=Mesh(C.V.copy(),-C.N,C.F[k][:,::-1],'Liner').compact();L.V=L.V+L.N*.010;P.append(L.both())
    # dash: cowl, brow, face, knee roll
    def bend(G):x=G[...,0];G=G.copy();G[...,2]+=.10*(1-(x/.72)**2)*np.clip((-.80-G[...,2])/-.35,0,1)*1.0;G[...,1]-=.05*np.clip(np.abs(x)-.45,0,1)**1.2;G=G.reshape(-1,3);G=tuckin(G,.022,.69);return G.reshape(x.shape+(3,))
    pr=curve([(-.33,.715),(-.45,.755),(-.62,.775),(-.80,.782),(-.862,.768),(-.872,.735),(-.845,.69),(-.832,.60),(-.838,.52),(-.80,.462),(-.70,.45)],5,False);P.append(face(sweep(pr,np.linspace(-.76,.76,31),'Suede',bend),(0,.5,-1)))
    # instrument screen with a sun visor
    P.append(box(.312,.007,.075,(DX,.862,-.822),'Suede',.003,rx=.06));P.append(box(.06,.06,.06,(DX,.755,-.77),'Black',.01));P.append(box(.30,.105,.012,(DX,.808,-.795),'Black',.004,rx=.10))
    # centre stack: switch panel and radio
    P.append(box(.27,.20,.05,(-.02,.625,-.872),'Carbon',.008,rx=-.16));
    for r in range(3):
        for c in range(5):
            x=-.118+c*.049;y=.685-r*.048;z=-.905+(y-.625)*.16;col=['SwR','SwG','SwB','SwY','SwW'][(c*2+r*3)%5];P.append(box(.026,.022,.012,(x,y,z+.0),'Black',.003,rx=-.16));P.append(box(.018,.014,.012,(x,y,z-.005),col,.003,rx=-.16))
    for c in range(3):
        k=lathe([(0,.017),(.018,.0145),(.018,.0145),(.020,0)],'Steel',18).rot('y',np.pi/2);P.append(k.move((-.10+c*.08,.545,-.888)))
    # tunnel, gear display, shifter-free console, fire bottle, electronics
    P.append(box(.20,.24,1.02,(0,.235,-1.36),'Carbon',.02));P.append(box(.15,.03,.30,(0,.37,-1.12),'Black',.008,rx=.08))
    for c in range(4):P.append(box(.024,.02,.024,(-.045+c*.03,.392,-1.06),['SwR','SwW','SwG','SwB'][c],.004))
    P.append(tube([(.045,.38,-1.20),(.045,.45,-1.20)],.011,'Steel',10));P.append(lathe([(-.02,0),(-.018,.02),(.018,.02),(.02,0)],'SwR',16).rot('z',np.pi/2).move((.045,.462,-1.20)))
    P.append(lathe([(-.19,.0),(-.18,.055),(-.15,.07),(.15,.07),(.17,.04),(.20,.03),(.20,0)],'SwR',24).move((-.40,.27,-1.05)));P.append(box(.30,.16,.34,(-.42,.22,-1.62),'Carbon',.015));P.append(box(.20,.02,.22,(-.42,.31,-1.62),'Steel',.004))
    for q in(-.06,0,.06):P.append(tube([(-.42+q,.32,-1.52),(-.42+q*1.6,.36,-1.38),(-.36+q,.30,-1.18),(-.2,.42,-.95)],.007,['SwR','SwY','SwB'][int(q/.06)+1],6))
    # floor, bulkhead, door cards
    P.append(plate([(-.80,-.30),(.80,-.30),(.80,-2.0),(-.80,-2.0)],.01,'Interior','y',.135));B=np.array([(-.76,.13),(.76,.13),(.77,.74),(.66,.95),(.46,1.13),(-.46,1.13),(-.66,.95),(-.77,.74)]);B=tuckin(np.c_[B,np.full(len(B),-1.99)],.03)[:,:2];P.append(plate(B,.012,'Interior','z',-1.985));
    P.append(plate([(-.78,.13),(.78,.13),(.72,.70),(-.72,.70)],.012,'Interior','z',-.36))
    for s in(-1,1):
        G=np.stack([np.c_[s*np.array([.79,.775,.755,.765,.775,.735]),np.array([.14,.30,.46,.60,.715,.745]),np.full(6,z)] for z in np.linspace(-.40,-1.97,18)]);G=tuckin(G.reshape(-1,3),.02,.62).reshape(G.shape);P.append(face(Mesh.grid(G,'Interior'),(-s,0,0)))
        P.append(plate(rpoly([(-.92,.30),(-1.66,.30),(-1.72,.62),(-.88,.62)],.05),.012,'Carbon','x',s*.752));P.append(tube([(s*.735,.50,-1.38),(s*.70,.51,-1.42),(s*.70,.53,-1.55),(s*.735,.54,-1.60)],.009,'SwR',8))
    # cage
    r=.021;H=[(.70,.16),(.725,.62),(.665,.90),(.50,1.105),(.30,1.148),(0,1.155)];hoop=lambda z:[(x,y,z) for x,y in H]+[(-x,y,z) for x,y in H[::-1][1:]]
    P.append(tube(tuckin(hoop(-1.90),.045),r,'Cage',10,5))
    for s in(-1,1):
        P.append(tube(tuckin([(s*.715,.16,-.50),(s*.70,.52,-.52),(s*.66,.72,-.62),(s*.655,.84,-.80),(s*.64,.935,-.98),(s*.56,1.06,-1.24),(s*.53,1.10,-1.42),(s*.53,1.12,-1.65),(s*.50,1.105,-1.90)],.045),r,'Cage',10,5));P.append(tube([(s*.725,.25,-1.90),(s*.735,.56,-.56)],r*.9,'Cage',10));P.append(tube([(s*.725,.60,-1.90),(s*.735,.22,-.56)],r*.9,'Cage',10))
    P.append(tube(tuckin([(.515,1.075,-1.27),(.25,1.13,-1.27),(-.25,1.13,-1.27),(-.515,1.075,-1.27)],.035),r*.9,'Cage',10,5));P.append(tube([(.50,1.105,-1.88),(-.51,1.085,-1.26)],r*.85,'Cage',10));P.append(tube([(-.50,1.105,-1.88),(.51,1.085,-1.26)],r*.85,'Cage',10));P.append(tube([(.66,.90,-1.90),(-.70,.25,-1.90)],r*.9,'Cage',10))
    P+=seat(DX);
    # window net, column, pedals
    P.append(tube([(DX,.735,-.80),(DX,.755,-1.04)],.022,'Black',12))
    for x,w in((DX+.09,.05),(DX-.05,.075)):P.append(box(w,.09,.012,(x,.27,-.62),'Steel',.004,rx=-.5));P.append(box(.014,.16,.014,(x,.33,-.60),'Black',.003,rx=-.35))
    # centre mirror
    P.append(box(.27,.062,.022,(.0,1.055,-1.02),'Black',.010));P.append(tube([(0,1.08,-1.01),(0,1.115,-1.06)],.007,'Black',8));return P[:1]+[q.move((0,IY,IZ)) for q in P[1:]]
def cmirror():
    q=plate(rpoly([(-.128,1.029),(.128,1.029),(.128,1.081),(-.128,1.081)],.012),.002,'MirrorC','z',-1.0325);return[q.move((0,IY,IZ))]
# ---- steering wheel at the origin, rim plane = xy, driver towards -z
def hand(s):
    """gloved hand gripping the rim at x=s*.142: finger chains wrapped around the grip, fused into one skin"""
    import bpy,bmesh
    from mathutils import Vector
    mb=bpy.data.metaballs.new('h');mb.resolution=.0055;mb.threshold=.45;ob=bpy.data.objects.new('h',mb);bpy.context.collection.objects.link(ob)
    def seg(a,b,ra,rb):
        a,b=np.array(a,float),np.array(b,float);n=max(2,int(np.linalg.norm(b-a)/.0045))
        for t in np.linspace(0,1,n):e=mb.elements.new();e.co=Vector(a+(b-a)*t);e.radius=float(ra+(rb-ra)*t)*1.62
    gx=.142;rg=.0205 # grip centre and wrap radius
    for i,y in enumerate((.036,.0125,-.011,-.034)):
        ang=np.radians([200,262,322,20,66]);rr=np.array([.036,.034,.0305,.029,.0275])*(1 if i<3 else .95);w=[.0115,.0108,.0100,.0094,.0086];p=[(gx+np.cos(-g)*r*-1*-1 if 0 else gx+np.cos(g)*r*-1,y+(-.002*k),np.sin(g)*r) for k,(g,r) in enumerate(zip(ang,rr))]
        # palm side is outboard/behind; fingers curl over the front face
        for k in range(4):seg(p[k],p[k+1],w[k]*(1 if i<3 else .88),w[k+1]*(1 if i<3 else .88))
    # palm and heel
    for y,r in((.030,.0175),(.012,.019),(-.008,.019),(-.028,.0175)):seg((gx+.034,y,-.012),(gx+.030,y-.004,-.038),r,r*.9)
    seg((gx+.036,.03,-.030),(gx+.036,-.03,-.034),.019,.018);seg((gx+.034,-.010,-.045),(gx+.046,-.028,-.092),.024,.0235);seg((gx+.046,-.028,-.092),(gx+.052,-.036,-.125),.0245,.028)
    # thumb over the front of the spoke
    seg((gx+.022,.018,-.040),(gx-.004,.040,-.040),.0165,.0135);seg((gx-.004,.040,-.040),(gx-.026,.047,-.030),.0128,.0112);seg((gx-.026,.047,-.030),(gx-.043,.045,-.022),.0110,.0095)
    dg=bpy.context.evaluated_depsgraph_get();bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));V=np.array([v.co[:] for v in me.vertices]);
    F=[];
    for p in me.polygons:
        v=list(p.vertices);F.append(v[:3]);
        if len(v)==4:F.append([v[0],v[2],v[3]])
    N=np.array([v.normal[:] for v in me.vertices]);bpy.data.objects.remove(ob);M=Mesh(V,N,np.array(F),'Glove');M.m[M.V[M.F].mean(1)[:,2]<-.098]='Cuff'
    T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]])
    if (T*M.N[M.F[:,0]]).sum()<0:M.F=M.F[:,::-1]
    return M if s>0 else M.mirrored()
def steer():
    P=[];o=rpoly([(-.105,-.055),(-.072,-.070),(.072,-.070),(.105,-.055),(.118,.012),(.100,.062),(.062,.072),(-.062,.072),(-.100,.062),(-.118,.012)],.014);P.append(plate(o,.022,'Carbon','z',0));P.append(plate(o*.97,.004,'Black','z',-.012))
    for s in(-1,1):
        P.append(tube([(s*.045,-.050,0),(s*.066,-.088,0),(s*.105,-.092,0),(s*.133,-.070,-.001),(s*.1435,-.030,-.002),(s*.1435,.030,-.002),(s*.134,.074,-.001),(s*.106,.094,0),(s*.066,.088,0),(s*.045,.050,0)],[.010,.012,.0145,.0165,.0175,.0175,.0165,.0145,.012,.010],'Suede',14,5));P.append(box(.040,.022,.018,(s*.085,.078,0),'Carbon',.005));P.append(box(.040,.022,.018,(s*.085,-.078,0),'Carbon',.005))
        P.append(plate(rpoly([(s*.045,-.012),(s*.118,-.020),(s*.124,.040),(s*.055,.036)],.012),.004,'Carbon','z',.034));P.append(box(.03,.02,.03,(s*.055,.012,.018),'Black',.004))
    cols=['SwR','SwG','SwY','SwB'];
    for i,(x,y) in enumerate([(.098,.046),(.103,.018),(.100,-.012),(.090,-.040),(-.098,.046),(-.103,.018),(-.100,-.012),(-.090,-.040)]):P.append(lathe([(0,.0095),(.004,.0095),(.004,.0095),(.004,.0068),(.004,.0068),(.0085,.006),(.009,0)],cols[(i*3)%4],14).rot('y',np.pi/2).move((x,y,-.0135)));P.append(lathe([(0,.0112),(.0035,.0108),(.0035,.0085)],'Black',14).rot('y',np.pi/2).move((x,y,-.0135)))
    for x in(-.040,0,.040):P.append(lathe([(0,.012),(.010,.0105),(.010,.0105),(.011,0)],'Steel' if x else 'SwR',16).rot('y',np.pi/2).move((x,-.045,-.0135)))
    P.append(lathe([(-.02,.03),(.05,.026),(.10,.022)],'Steel',20).rot('y',-np.pi/2).move((0,0,.02)));return P
def interior_proto(C):
    """single central seat in a narrow tub"""
    P=[];k=np.isin(C.m,['Paint1','Frit','Gap','Black']);L=Mesh(C.V.copy(),-C.N,C.F[k][:,::-1],'Liner').compact();L.V=L.V+L.N*.010;P.append(L.both())
    pr=curve([(.06,.50),(-.10,.565),(-.26,.60),(-.44,.61),(-.50,.60),(-.51,.57),(-.485,.52),(-.48,.44),(-.40,.38)],5,False);G=np.stack([np.c_[np.full(len(pr),x),pr[:,1],pr[:,0]] for x in np.linspace(-.6,.6,25)]);G=tuckin(G.reshape(-1,3),.022,.50).reshape(G.shape);P.append(face(Mesh.grid(G,'Suede'),(0,.5,-1)))
    P.append(box(.284,.007,.075,(0,.687,-.482),'Suede',.003,rx=.06));P.append(box(.06,.06,.06,(0,.58,-.43),'Black',.01));P.append(box(.27,.105,.012,(0,.633,-.455),'Black',.004,rx=.10))
    for s in(-1,1):
        P.append(box(.13,.17,.05,(s*.30,.50,-.52),'Carbon',.008,rx=-.16,ry=-s*.25))
        for r in range(3):
            for c in range(2):x=s*(.27+c*.052);y=.555-r*.048;P.append(box(.018,.016,.016,(x,y,-.553+(c-.5)*.014),['SwR','SwG','SwB','SwY','SwW'][(c*2+r*3)%5],.003,rx=-.16,ry=-s*.25))
        G=np.stack([np.c_[s*np.array([.42,.46,.50,.50]),np.array([.13,.30,.46,.58]),np.full(4,z)] for z in np.linspace(-.10,-1.60,14)]);G=tuckin(G.reshape(-1,3),.02,.45).reshape(G.shape);P.append(face(Mesh.grid(G,'Interior'),(-s,0,0)));P.append(tube([(s*.40,.36,-.95),(s*.36,.37,-1.0),(s*.36,.38,-1.12),(s*.40,.39,-1.16)],.009,'SwR',8))
        P.append(tube(tuckin([(s*.44,.30,-.20),(s*.47,.60,-.32),(s*.46,.76,-.55),(s*.44,.90,-.82),(s*.40,.98,-1.05),(s*.38,1.0,-1.45)],.04),.019,'Cage',10,5))
    P.append(tube(tuckin([(.42,.97,-1.04),(.2,1.02,-1.04),(-.2,1.02,-1.04),(-.42,.97,-1.04)],.032),.017,'Cage',10,5));P.append(plate([(-.5,-.0),(.5,-.0),(.5,-1.62),(-.5,-1.62)],.01,'Interior','y',.135));B=tuckin([(-.50,.13,-1.60),(.50,.13,-1.60),(.50,.55,-1.60),(.47,.80,-1.60),(.34,.98,-1.60),(-.34,.98,-1.60),(-.47,.80,-1.60),(-.50,.55,-1.60)],.03,.45)[:,:2];P.append(plate(B,.012,'Interior','z',-1.60));P.append(plate([(-.45,.13),(.45,.13),(.40,.48),(-.40,.48)],.012,'Interior','z',-.04))
    P+=[q.move((0,-.08,.36)) for q in seat(0.)];P.append(tube([(0,.565,-.46),(0,.585,-.70)],.022,'Black',12));P.append(box(.20,.05,.02,(0,.925,-.63),'Black',.010));P.append(tube([(0,.945,-.62),(0,.985,-.70)],.006,'Black',8));return P
def cmirror_proto():return[plate(rpoly([(-.094,.904),(.094,.904),(.094,.946),(-.094,.946)],.01),.002,'MirrorC','z',-.6415)]
if PROTO:interior=interior_proto;cmirror=cmirror_proto
