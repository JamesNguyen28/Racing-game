"""Exterior of the two closed cars: Corvane Halcyon GT, and with CAR=proto the Aubrac prototype. Units metres, x left, y up, z forward, front axle at z=0, rear axle at z=-2.62."""
from surf import *
import os
RA=-2.62;AR=.383;DET=2
xm=prof([(.96,.50),(.90,.72),(.80,.86),(.62,.945),(.35,.985),(0,1.0),(-.4,.985),(-.8,.955),(-1.3,.95),(-1.8,.975),(-2.25,1.015),(-2.62,1.03),(-3.05,1.015),(-3.4,.975),(-3.56,.95)],.05)
ysh=prof([(.96,.36),(.90,.42),(.78,.51),(.6,.625),(.35,.735),(.05,.80),(-.25,.785),(-.65,.71),(-1.2,.70),(-1.7,.765),(-2.2,.85),(-2.62,.885),(-3.0,.885),(-3.4,.87),(-3.56,.865)],.06)
yd=prof([(.96,.345),(.88,.41),(.75,.475),(.5,.555),(.2,.625),(-.2,.70),(-.6,.75),(-1.2,.78),(-1.8,.81),(-2.4,.835),(-3.0,.84),(-3.4,.835),(-3.56,.835)],.06)
yb=prof([(.96,.20),(.88,.135),(.75,.115),(.5,.105),(0,.10),(-2.6,.10),(-3.2,.15),(-3.56,.21)],.05)
tuck=prof([(.96,0),(.5,.0),(.1,.01),(-.35,.055),(-.75,.095),(-1.3,.105),(-1.75,.075),(-2.15,.02),(-2.6,0),(-3.56,.0)],.06)
KIND=os.environ.get('CAR','gt');Z0,TZ=.96,-3.56;C0,C1=-.12,-3.3;PROTO=KIND=='proto';BASE=.70;MIX=.76
if PROTO:
    RA=-2.96;Z0,TZ=1.0,-3.72;C0,C1=.20,-3.5;BASE=.50;MIX=.90
    xm=prof([(1.0,.55),(.93,.80),(.82,.92),(.6,.98),(0,1.0),(-.5,.985),(-1.0,.955),(-1.6,.96),(-2.2,.99),(-2.96,1.0),(-3.4,.985),(-3.72,.965)],.05)
    ysh=prof([(1.0,.30),(.92,.39),(.8,.49),(.6,.63),(.3,.755),(0,.80),(-.35,.765),(-.8,.635),(-1.4,.585),(-1.9,.635),(-2.4,.755),(-2.96,.81),(-3.4,.795),(-3.72,.775)],.06)
    yd=prof([(1.0,.285),(.9,.35),(.7,.41),(.4,.45),(0,.49),(-.6,.525),(-1.4,.545),(-2.2,.565),(-2.96,.57),(-3.4,.56),(-3.72,.56)],.06)
    yb=prof([(1.0,.20),(.9,.125),(.75,.105),(0,.10),(-3.1,.10),(-3.45,.15),(-3.72,.24)],.05)
    tuck=prof([(1.0,0),(.1,.0),(-.35,.05),(-.8,.10),(-1.6,.11),(-2.15,.03),(-2.6,0),(-3.72,0)],.06)
def section(z):
    X,S,D,B,T=xm(z),ysh(z),yd(z),yb(z),tuck(z);H=S-B;o=np.zeros_like(z)
    P=[(X-.05-T*.3,B),(X-.012-T*.25,B+.035),(X-.004-T*.75,B+H*.24),(X-T,B+H*.52),(X-.006-T*.30,B+H*.78),(X-.026,S-.035),(X-.058,S-.004),(X-.15,S+.006),(X*.74,(S*MIX+D*(1-MIX))-.004),(X*.55,D-.002),(X*.30,D+.004),(o,D+.008)]
    return np.stack([np.stack([p[0]+o,p[1]+o,z],1) for p in P])
def hull(nz=330,nu=116):
    # finer stations at the ends, where the nose and tail turn
    t=np.linspace(0,1,nz);z=Z0-(Z0-TZ)*(t-.045*np.sin(2*np.pi*t))
    return Mesh.grid(bspline(section(z),np.linspace(0,1,nu),True).transpose(1,0,2),'Paint1').out()
# cabin
cw=prof([(-.12,.34),(-.25,.50),(-.5,.655),(-.85,.735),(-1.3,.765),(-1.75,.745),(-2.15,.67),(-2.6,.53),(-3.0,.37),(-3.3,.22)],.06)
cy=prof([(-.12,.66),(-.25,.725),(-.5,.86),(-.8,1.005),(-1.1,1.12),(-1.38,1.185),(-1.65,1.2),(-1.95,1.18),(-2.3,1.105),(-2.7,.995),(-3.05,.90),(-3.3,.825)],.06)
if PROTO:
    cw=prof([(.20,.24),(.05,.36),(-.35,.515),(-.85,.585),(-1.35,.56),(-1.85,.44),(-2.4,.28),(-3.0,.16),(-3.5,.10)],.06)
    cy=prof([(.20,.485),(.05,.575),(-.3,.765),(-.7,.945),(-1.05,1.05),(-1.4,1.075),(-1.85,1.03),(-2.4,.93),(-3.0,.82),(-3.5,.735)],.06)
IZ=IY=0.;NEW=KIND in("tarrano","halvard")
if NEW:
    import more;globals().update(more.profiles(KIND))
def csec(z):
    W,H=cw(z),cy(z);o=np.zeros_like(z);b=np.minimum(BASE+.03*np.clip((-z-.3)/2,0,1)+0*z,H-.03);h=H-b;R=W*(.70+.06*np.clip((-z-1.6)/1.4,0,1))
    P=[(W+.015,b-.18),(W+.006,b-.05),(W-.004,b+h*.12),(W*.62+R*.38,b+h*.45),(W*.22+R*.78,b+h*.76),(R*.955,b+h*.925),(R*.82,b+h*.978),(R*.52,H-.002),(R*.25,H+.0),(o,H-.004*np.exp(-((z+1.5)/.5)**2)*2)]
    return np.stack([np.stack([p[0]+o,p[1]+o,z],1) for p in P])
def cabin(nz=230,nu=84):return Mesh.grid(bspline(csec(np.linspace(C0,C1,nz)),np.linspace(0,1,nu),True).transpose(1,0,2),'Paint1').out()
inward=lambda d:(lambda V,N:-N*d)
to=lambda x=0,y=0,z=0:(lambda V,N:np.broadcast_to([x,y,z],V.shape))
def surface_x(M,zq,yq):
    """outermost x of a half body at given (z,y)"""
    from mathutils.bvhtree import BVHTree;from mathutils import Vector
    b=BVHTree.FromPolygons([tuple(v) for v in M.V],[tuple(int(k) for k in f) for f in M.F]);o=[]
    for z,y in zip(zq,yq):
        h=b.ray_cast(Vector((3,y,z)),Vector((-1,0,0)));o.append(h[0].x if h[0] else np.nan)
    return np.array(o)
def drop_y(M):
    from mathutils.bvhtree import BVHTree;from mathutils import Vector
    b=BVHTree.FromPolygons([tuple(v) for v in M.V],[tuple(int(k) for k in f) for f in M.F])
    def f(x,z,d=0):
        h=b.ray_cast(Vector((x,3,z)),Vector((0,-1,0)));return h[0].y if h[0] else d
    return f
def groove(M,s,where=None,src='Paint1',w=.0022,d=.011):
    """panel gap along s=0"""
    if DET<2:return M
    if where is None:where=np.ones(len(s),bool)
    M.cut(s-w,'_t',where,src)
    if M.ext:U,t=M.ext;s=np.concatenate([s,s[U[:,0]]*(1-t)+s[U[:,1]]*t]);where=np.concatenate([where,where[U[:,0]]&where[U[:,1]]])
    M.cut(s+w,'_k',where,'_t');M.m[M.m=='_k']=src if isinstance(src,str) else src[0];return M.recess('_t',inward(d),'Gap','Gap')
def build():
    if NEW:import sys;return getattr(more,'build_'+KIND)(sys.modules[__name__])
    if PROTO:return build_proto()
    B=hull(*[(26,15),(84,36),(330,116)][DET]);raw=Mesh(B.V.copy(),B.N.copy(),B.F.copy(),B.m.copy());C=cabin(*[(20,11),(56,26),(230,84)][DET]);parts=[]
    V=lambda:B.V;ZY=lambda:B.V[:,[2,1]];XZ=lambda:B.V[:,[0,2]];XY=lambda:B.V[:,[0,1]]
    side=lambda:(B.N[:,0]>.30)&(B.V[:,0]>.55);top=lambda:B.N[:,1]>.35;front=lambda:B.N[:,2]>.12
    # wheel arches
    for a,r in((0,AR),(RA,AR+.006)):
        f=np.hypot(B.V[:,2]-a,(B.V[:,1]-.355))-r;B.cut(f,'_a',(B.V[:,0]>.80)&(B.N[:,1]<.93));B.recess('_a',lambda V,N:np.c_[-.045+0*V[:,0],0*V[:,0],0*V[:,0]],None,'Black')
    # sills and lower bodywork in carbon
    B.cut(B.V[:,1]-(.185+.03*np.clip((-B.V[:,2]-.4)/1.8,0,1)),'Carbon',(B.V[:,2]<-.36)&(B.V[:,2]>-2.26)&(B.V[:,0]>.6))
    # cockpit and engine bay opening under the cabin
    f=np.where((B.V[:,2]<-.2)&(B.V[:,2]>-3.2),np.abs(B.V[:,0])-(cw(B.V[:,2])-.035),.3);f=np.maximum(f,np.maximum(B.V[:,2]+.36,-3.0-B.V[:,2]));B.cut(f,'_o',top());B.drop('_o')
    # nose: central intake and side brake ducts
    B.cut(sdf(rpoly([(.55,.165),(.80,.185),(.845,.33),(.70,.315),(.575,.265)],.03),XY()),'_i',front()&(B.V[:,2]>.4));B.recess('_i',lambda V,N:np.c_[0*V[:,0],0*V[:,0],-.10+0*V[:,0]],'MeshDark','Black')
    # headlights: a slim blade that runs back along the fender crest (plan outline)
    hl=curve([(.505,.835),(.62,.80),(.745,.70),(.845,.545),(.868,.42),(.835,.44),(.77,.565),(.655,.70),(.53,.775),(.505,.80)],10)
    B.cut(sdf(hl,XZ()),'_h',B.N[:,1]>.12);k=B.m=='_h';lens=Mesh(B.V.copy(),B.N.copy(),B.F[k].copy(),'Lens').compact();parts.append(lens.both());B.recess('_h',lambda V,N:-N*.04,'LightBed','Black')
    # bonnet: shut line, twin radiator exits, and front wheel-arch louvres
    hood=curve([(0,.70),(.0,.70),(.26,.69),(.43,.60),(.52,.40),(.57,.05),(.60,-.22),(.60,-.30),(.5,-.285),(.2,-.245),(0,-.235),(0,-.235),(-.4,-.23),(-.7,.2),(-.4,.7)],10);groove(B,sdf(hood,XZ()),top()&(B.V[:,0]>=-.01))
    B.cut(sdf(curve([(.10,.40),(.30,.375),(.415,.30),(.445,.10),(.435,.06),(.36,.10),(.22,.165),(.09,.185),(.075,.21),(.075,.37)],10),XZ()),'_v',top());B.recess('_v',to(y=-.085),'MeshDark','Carbon')
    for k in range(5 if DET>1 else 0):
        z0=.27-k*.078;B.cut(sdf(rpoly([(.71,z0+.022),(.86-.004*k,z0+.006),(.86-.004*k,z0-.026),(.71,z0-.010)],.012),XZ()),'_l',top());B.recess('_l',to(y=-.05,z=-.012),'Black','Black')
    # front wheel outlet, door, side intake, rear bumper
    B.cut(sdf(curve([(-.415,.60),(-.47,.625),(-.62,.60),(-.665,.55),(-.60,.42),(-.545,.255),(-.48,.215),(-.435,.24),(-.44,.38)],10),ZY()),'_e',side());B.recess('_e',lambda V,N:np.c_[-.09+0*V[:,0],0*V[:,0],.02+0*V[:,0]],'MeshDark','Carbon')
    door=curve([(-.70,.80),(-.70,.80),(-.70,.55),(-.735,.33),(-.80,.245),(-.9,.232),(-1.4,.238),(-1.66,.25),(-1.735,.31),(-1.79,.5),(-1.865,.70),(-1.90,.95),(-1.90,.95)],10);groove(B,sdf(door,ZY()),side())
    B.cut(sdf(curve([(-1.86,.735),(-1.99,.79),(-2.17,.80),(-2.215,.775),(-2.18,.70),(-2.14,.60),(-2.10,.555),(-2.02,.58),(-1.93,.65)],10),ZY()),'_s',side());B.recess('_s',lambda V,N:np.c_[-.12+0*V[:,0],0*V[:,0],-.03+0*V[:,0]],'MeshDark','Black')
    q=B.V[:,2]+3.02+.10*np.clip((.8-B.V[:,1])/.5,0,1);groove(B,np.where(B.V[:,2]<-2.75,q,.3),side())
    groove(B,np.where((B.V[:,2]>.30)&(B.V[:,1]<.72),B.V[:,2]-.47-.12*(B.V[:,1]-.4),.3),side())
    # engine cover: shut line, louvres
    ec=curve([(0,-2.42),(0,-2.42),(.70,-2.44),(.80,-2.52),(.81,-3.0),(.76,-3.30),(.68,-3.37),(0,-3.37),(0,-3.37),(-.5,-3.3),(-.5,-2.5)],10)
    groove(B,sdf(ec,XZ()),top()&(B.V[:,0]>=-.01))
    for k in range(6 if DET>1 else 0):
        z0=-2.60-k*.085;w0=cw(z0)+.035;B.cut(sdf(rpoly([(w0,z0+.018),(.735,z0+.018),(.735,z0-.026),(w0,z0-.026)],.014),XZ()),'_l',top());B.recess('_l',to(y=-.045,z=.02),'Black','Black')
    # fuel filler and tow points
    groove(B,sdf(curve([(.70+.055*np.cos(t),-.02-.075-.42+.055*np.sin(t)) for t in np.linspace(0,2*np.pi,12,endpoint=False)],8),XZ()),top())
    B.drop('_x');parts.append(B.both())
    # ---- cabin glass
    CZY=lambda:C.V[:,[2,1]];CXZ=lambda:C.V[:,[0,2]]
    W=C.V[:,0];rail=csec(np.linspace(-.12,-3.3,400));zz=np.linspace(-.12,-3.3,400);rx=np.interp(-C.V[:,2],-zz,rail[4][:,0]);frac=C.V[:,0]/np.maximum(np.interp(-C.V[:,2],-zz,rail[4][:,0]),1e-3)
    # windscreen: everything ahead of the header, inboard of the A-pillar
    pil=.915;ws=lambda:np.maximum.reduce([C.V[:,2]*-1-1.17-.10*(1-np.clip(C.V[:,0]/.5,0,1)**2),(C.V[:,0]/np.interp(-C.V[:,2],-zz,rail[3][:,0]*.42+rail[4][:,0]*.58)-pil)*.6,(.755-.05*np.clip(C.V[:,0]/.6,0,1)-C.V[:,1])*.9])
    f=ws();C.cut(f,'Frit',C.V[:,2]>-1.6);f=ws()+.022;C.cut(f,'Glass',C.V[:,2]>-1.6,'Frit');C.recess('Glass',inward(.0015),'Glass','Frit')
    sw=curve([(-.665,.775),(-.80,.815),(-1.02,.925),(-1.22,1.018),(-1.42,1.078),(-1.62,1.095),(-1.80,1.085),(-1.90,1.045),(-1.94,.96),(-1.93,.82),(-1.90,.765),(-1.80,.752),(-1.2,.748),(-.75,.75)],10)
    s=lambda:(C.N[:,0]>.35)&(C.V[:,0]>.3)
    C.cut(sdf(sw,CZY()),'Frit',s());C.cut(sdf(sw,CZY())+.02,'Glass',s(),'Frit');C.recess('Glass',inward(.0015),'Glass','Frit') if False else None
    qw=curve([(-2.02,.79),(-2.03,.98),(-2.06,1.03),(-2.14,1.02),(-2.33,.925),(-2.44,.855),(-2.47,.815),(-2.42,.79),(-2.2,.78)],10)
    C.cut(sdf(qw,CZY()),'Frit',s());C.cut(sdf(qw,CZY())+.016,'Glass',s(),'Frit')
    # door shut line over the glass
    groove(C,sdf(curve([(-.55,.6),(-.62,.76),(-.80,.86),(-1.05,.985),(-1.25,1.075),(-1.45,1.118),(-1.66,1.13),(-1.85,1.118),(-1.965,1.06),(-1.985,.95),(-1.975,.6),(-1.975,.5),(-1.2,.5),(-.55,.5)],10),CZY()),s())
    # rear deck glass becomes a louvred engine lid
    for k in range([0,4,7][DET]):
        z0=-2.16-(.06*k if DET<2 else 0)-k*.105;h=.030;w0=float(cw(z0))*.62;C.cut(sdf(rpoly([(-.2,z0+h),(w0,z0+h-.03),(w0,z0-h-.03),(-.2,z0-h)],.012),CXZ()),'_l',(C.N[:,1]>.3)&(C.V[:,0]>=-.01));C.recess('_l',lambda V,N:-N*.05+[0,0,.02],'Black','Black')
    # roof scoop pocket (flush duct)
    if DET:C.cut(sdf(curve([(0,-1.40),(0,-1.40),(.05,-1.44),(.09,-1.62),(.10,-1.70),(.10,-1.71),(0,-1.71),(0,-1.71),(-.1,-1.6)],8),CXZ()),'_n',C.N[:,1]>.5)
    if DET:C.recess('_n',lambda V,N:np.c_[0*V[:,0],-.055*np.clip((-1.40-V[:,2])/.3,0,1),0*V[:,0]],'Black','Black')
    parts.append(C.both());return parts,raw,C

def build_proto():
    B=hull(*[(26,15),(84,36),(330,116)][DET]);raw=Mesh(B.V.copy(),B.N.copy(),B.F.copy(),B.m.copy());C=cabin(*[(20,11),(56,26),(230,84)][DET]);parts=[]
    V=lambda:B.V;ZY=lambda:B.V[:,[2,1]];XZ=lambda:B.V[:,[0,2]];XY=lambda:B.V[:,[0,1]]
    side=lambda:(B.N[:,0]>.30)&(B.V[:,0]>.55);top=lambda:B.N[:,1]>.35;front=lambda:B.N[:,2]>.12
    for a,r in((0,AR),(RA,AR+.006)):
        f=np.hypot(B.V[:,2]-a,(B.V[:,1]-.355))-r;B.cut(f,'_a',(B.V[:,0]>.80)&(B.N[:,1]<.93));B.recess('_a',lambda V,N:np.c_[-.045+0*V[:,0],0*V[:,0],0*V[:,0]],None,'Black')
    B.cut(B.V[:,1]-(.20+.05*np.clip((-B.V[:,2]-.4)/2.2,0,1)),'Carbon',(B.V[:,2]<-.36)&(B.V[:,2]>-2.6)&(B.V[:,0]>.6))
    f=np.maximum(np.abs(B.V[:,0])-(cw(B.V[:,2])-.035),np.maximum(B.V[:,2]+.06,-3.2-B.V[:,2]));f=np.where((B.V[:,2]<.15)&(B.V[:,2]>-3.35),f,.3);B.cut(f,'_o',top());B.drop('_o')
    # three claw-shaped lamps on each fender, one of them the brake duct
    lens=[]
    for q,(z0,l) in enumerate(((.80,.30),(.735,.34),(.67,.36))):
        c=curve([(.60+.105*q,z0),(.655+.105*q,z0-.03),(.665+.105*q,z0-l*.55),(.640+.105*q,z0-l),(.622+.105*q,z0-l*.5),(.600+.105*q,z0-.05)],10);B.cut(sdf(c,XZ()),'_h',B.N[:,1]>.1);k=B.m=='_h';lens.append(Mesh(B.V.copy(),B.N.copy(),B.F[k].copy(),'Lens').compact());B.recess('_h',lambda V,N:-N*.035,'LightBed','Black')
    for q in lens:parts.append(q.both())
    # channels between pod and fenders: radiator exits, fender louvres
    if DET:B.cut(sdf(curve([(.30,.33),(.52,.30),(.60,.18),(.60,.06),(.48,.10),(.33,.17)],10),XZ()),'_v',top());B.recess('_v',to(y=-.07),'MeshDark','Carbon')
    for a in((.20,.075),(RA+.20,.08)) if DET>1 else():
        for k in range(5):
            z0=a[0]-k*a[1];B.cut(sdf(rpoly([(.74,z0+.018),(.90,z0+.006),(.90,z0-.026),(.74,z0-.014)],.012),XZ()),'_l',top());B.recess('_l',to(y=-.05,z=-.012),'Black','Black')
    B.cut(sdf(curve([(-.41,.62),(-.50,.61),(-.78,.50),(-.90,.40),(-.80,.29),(-.60,.25),(-.46,.25),(-.43,.36)],10),ZY()),'_e',side());B.recess('_e',lambda V,N:np.c_[-.12+0*V[:,0],0*V[:,0],.02+0*V[:,0]],'MeshDark','Carbon')
    B.cut(sdf(curve([(-1.62,.50),(-1.80,.545),(-2.02,.58),(-2.10,.54),(-2.08,.40),(-2.0,.33),(-1.85,.35),(-1.70,.42)],10),ZY()),'_s',side());B.recess('_s',lambda V,N:np.c_[-.14+0*V[:,0],0*V[:,0],-.03+0*V[:,0]],'MeshDark','Black')
    for z0,sl in((.42,.10),(-1.12,.0),(-2.50,-.05)):groove(B,np.where(np.abs(B.V[:,2]-z0)<.25,B.V[:,2]-z0-sl*(B.V[:,1]-.4),.3),(B.V[:,0]>.30)&(B.V[:,1]>.2))
    parts.append(B.both())
    CZY=lambda:C.V[:,[2,1]];CXZ=lambda:C.V[:,[0,2]];zz=np.linspace(C0,C1,400);rail=csec(zz);lim=lambda:np.interp(-C.V[:,2],-zz,rail[3][:,0]*.5+rail[4][:,0]*.5)
    # visor: one wrapped windscreen, then a side window
    ws=lambda:np.maximum.reduce([-C.V[:,2]-.78-.12*(1-np.clip(C.V[:,0]/.45,0,1)**2),(C.V[:,0]/lim()-.985)*.5,(.575+.06*np.clip(-C.V[:,2]/.6,0,1)-C.V[:,1])*.9])
    C.cut(ws(),'Frit',C.V[:,2]>-1.2);C.cut(ws()+.020,'Glass',C.V[:,2]>-1.2,'Frit')
    s=lambda:(C.N[:,0]>.3)&(C.V[:,0]>.2);sw=curve([(-.40,.665),(-.62,.79),(-.86,.905),(-1.05,.96),(-1.25,.975),(-1.36,.94),(-1.38,.80),(-1.34,.69),(-1.1,.655),(-.6,.65)],10)
    C.cut(sdf(sw,CZY()),'Frit',s());C.cut(sdf(sw,CZY())+.018,'Glass',s(),'Frit');groove(C,sdf(curve([(-.22,.40),(-.27,.60),(-.45,.735),(-.8,.93),(-1.05,1.005),(-1.3,1.01),(-1.44,.96),(-1.47,.8),(-1.47,.5),(-1.47,.40),(-.8,.40),(-.22,.40)],10),CZY()),s())
    if DET:C.cut(sdf(curve([(0,-1.34),(0,-1.34),(.08,-1.37),(.125,-1.47),(.13,-1.52),(.13,-1.53),(0,-1.53),(0,-1.53),(-.1,-1.45)],8),CXZ()),'_n',C.N[:,1]>.5);C.recess('_n',lambda V,N:np.c_[0*V[:,0],-.075*np.clip((-1.34-V[:,2])/.18,0,1),0*V[:,0]],'Black','Black')
    for k in range(5 if DET>1 else 0):
        z0=-1.95-k*.13;w0=float(cw(z0));C.cut(sdf(rpoly([(z0+.05,float(cy(z0))-.30),(z0+.022,float(cy(z0))-.13),(z0-.015,float(cy(z0))-.13),(z0+.012,float(cy(z0))-.30)],.012),CZY()),'_l',s());C.recess('_l',lambda V,N:-N*.05,'Black','Black')
    parts.append(C.both());return parts,raw,C
