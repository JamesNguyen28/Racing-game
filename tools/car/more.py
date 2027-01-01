"""Two more original cars: the Tarrano V12-E, a mid-engined hybrid, and the Halvard G6, a front-engined GT racer.
Profiles are key points along the car (z forward, front axle at 0); body.py turns them into surfaces."""
from surf import *
def profiles(kind):
    p=lambda pts,s=.05:prof(pts,s)
    if kind=='tarrano':return dict(RA=-2.78,Z0=1.0,TZ=-3.84,C0=.42,C1=-3.2,BASE=.60,MIX=.86,IZ=.31,IY=-.05,
        xm=p([(1.0,.42),(.94,.69),(.84,.87),(.64,.958),(.35,.995),(0,1.0),(-.45,.975),(-.95,.94),(-1.5,.945),(-1.95,.975),(-2.35,1.008),(-2.78,1.018),(-3.2,1.0),(-3.6,.955),(-3.84,.915)]),
        ysh=p([(1.0,.335),(.92,.40),(.8,.485),(.6,.605),(.3,.725),(0,.775),(-.35,.745),(-.8,.69),(-1.4,.715),(-1.9,.79),(-2.4,.865),(-2.78,.89),(-3.2,.875),(-3.6,.84),(-3.84,.825)],.06),
        yd=p([(1.0,.318),(.9,.375),(.75,.43),(.5,.51),(.2,.585),(-.2,.65),(-.6,.70),(-1.2,.73),(-1.8,.765),(-2.4,.80),(-3.0,.81),(-3.5,.805),(-3.84,.80)],.06),
        yb=p([(1.0,.19),(.9,.125),(.75,.11),(.5,.10),(0,.095),(-2.85,.095),(-3.4,.17),(-3.84,.30)]),
        tuck=p([(1.0,0),(.3,.01),(-.3,.055),(-.8,.11),(-1.4,.125),(-1.9,.085),(-2.35,.02),(-2.8,0),(-3.84,0)],.06),
        cw=p([(.42,.30),(.25,.46),(-.05,.60),(-.45,.695),(-.95,.735),(-1.4,.705),(-1.85,.60),(-2.3,.46),(-2.8,.32),(-3.2,.20)],.06),
        cy=p([(.42,.555),(.25,.625),(-.05,.775),(-.4,.94),(-.75,1.07),(-1.05,1.145),(-1.32,1.165),(-1.65,1.145),(-2.05,1.07),(-2.5,.955),(-2.9,.865),(-3.2,.80)],.06))
    return dict(RA=-2.88,Z0=.96,TZ=-3.80,C0=-.62,C1=-3.70,BASE=.76,MIX=.80,IZ=-.41,IY=.06,
        xm=p([(.96,.66),(.92,.80),(.82,.90),(.62,.965),(.3,.995),(0,1.0),(-.45,.975),(-1.0,.945),(-1.6,.945),(-2.1,.975),(-2.5,1.01),(-2.88,1.02),(-3.3,1.0),(-3.6,.965),(-3.80,.935)]),
        ysh=p([(.96,.545),(.90,.61),(.78,.68),(.6,.74),(.3,.805),(0,.84),(-.4,.825),(-1.0,.795),(-1.7,.805),(-2.3,.875),(-2.88,.915),(-3.3,.91),(-3.80,.885)],.06),
        yd=p([(.96,.56),(.9,.635),(.75,.705),(.5,.77),(.2,.82),(-.2,.86),(-.6,.88),(-1.2,.86),(-1.8,.85),(-2.5,.87),(-3.2,.885),(-3.80,.88)],.06),
        yb=p([(.96,.20),(.88,.135),(.75,.115),(.5,.105),(0,.10),(-2.9,.10),(-3.4,.16),(-3.80,.25)]),
        tuck=p([(.96,0),(.5,.0),(.1,.01),(-.35,.05),(-.75,.085),(-1.4,.09),(-2.0,.05),(-2.4,.01),(-2.8,0),(-3.80,.0)],.06),
        cw=p([(-.62,.38),(-.76,.54),(-1.0,.67),(-1.35,.745),(-1.75,.768),(-2.2,.745),(-2.6,.67),(-3.0,.56),(-3.4,.42),(-3.70,.30)],.06),
        cy=p([(-.62,.83),(-.76,.885),(-1.0,.995),(-1.3,1.125),(-1.6,1.22),(-1.85,1.26),(-2.1,1.267),(-2.4,1.24),(-2.8,1.155),(-3.2,1.045),(-3.5,.96),(-3.70,.905)],.06))
oval=lambda c,r,a=0,n=14:curve([(c[0]+r[0]*np.cos(t)*np.cos(a)-r[1]*np.sin(t)*np.sin(a),c[1]+r[0]*np.cos(t)*np.sin(a)+r[1]*np.sin(t)*np.cos(a)) for t in np.linspace(0,2*np.pi,n,endpoint=False)],5)
# headlamps: three ovals stepping down the fender (plan view x,z) / two squares a side on the upright nose (front view x,y)
TL=[((.575,.735),(.050,.072),.45),((.690,.625),(.050,.076),.40),((.787,.490),(.044,.078),.28)]
HL=[((.715,.500),.041),((.815,.492),.041)]
def start(b):
    B=b.hull(*[(26,15),(84,36),(330,116)][b.DET]);raw=Mesh(B.V.copy(),B.N.copy(),B.F.copy(),B.m.copy());C=b.cabin(*[(20,11),(56,26),(230,84)][b.DET])
    for a,r in((0,b.AR),(b.RA,b.AR+.006)):
        B.cut(np.hypot(B.V[:,2]-a,(B.V[:,1]-.355))-r,'_a',(B.V[:,0]>.80)&(B.N[:,1]<.93));B.recess('_a',lambda V,N:np.c_[-.045+0*V[:,0],0*V[:,0],0*V[:,0]],None,'Black')
    B.cut(B.V[:,1]-(.185+.04*np.clip((-B.V[:,2]-.4)/2,0,1)),'Carbon',(B.V[:,2]<-.36)&(B.V[:,2]>b.RA+.36)&(B.V[:,0]>.6))
    z=B.V[:,2];f=np.maximum(np.abs(B.V[:,0])-(b.cw(z)-.035),np.maximum(z-(b.C0-.24),(b.C1+.30)-z));B.cut(np.where((z<b.C0-.06)&(z>b.C1+.12),f,.3),'_o',B.N[:,1]>.35);B.drop('_o');return B,raw,C
def tools(B,C):
    return(lambda:B.V[:,[2,1]],lambda:B.V[:,[0,2]],lambda:B.V[:,[0,1]],lambda:(B.N[:,0]>.30)&(B.V[:,0]>.55),lambda:B.N[:,1]>.35,lambda:B.N[:,2]>.12,lambda:C.V[:,[2,1]],lambda:C.V[:,[0,2]],lambda:(C.N[:,0]>.35)&(C.V[:,0]>.25))
def screen(b,C,zh,cowl):
    """windscreen: ahead of the header zh, above the cowl, inboard of the pillar; black printed edge"""
    zz=np.linspace(b.C0,b.C1,400);R=b.csec(zz);lim=R[3][:,0]*.42+R[4][:,0]*.58
    f=lambda:np.maximum.reduce([-C.V[:,2]+zh-.10*(1-np.clip(C.V[:,0]/.5,0,1)**2),(C.V[:,0]/np.interp(-C.V[:,2],-zz,lim)-.925)*.6,(cowl-.05*np.clip(C.V[:,0]/.6,0,1)-C.V[:,1])*.9])
    w=C.V[:,2]>zh-.45;C.cut(f(),'Frit',w);C.cut(f()+.022,'Glass',C.V[:,2]>zh-.45,'Frit')
def window(C,o,w,s,CZY):C.cut(sdf(o,CZY()),'Frit',s());C.cut(sdf(o,CZY())+w,'Glass',s(),'Frit')
vec=lambda x=0,y=0,z=0:(lambda V,N:np.broadcast_to([x,y,z],V.shape).copy())
def build_tarrano(b):
    B,raw,C=start(b);ZY,XZ,XY,side,top,front,CZY,CXZ,cs=tools(B,C);parts=[];D=b.DET;G=b.groove
    # nose: two wide-set intakes with a painted keel between them
    B.cut(sdf(curve([(.17,.150),(.45,.138),(.76,.165),(.825,.235),(.79,.305),(.62,.300),(.40,.262),(.20,.215)],10),XY()),'_i',front()&(B.V[:,2]>.35));B.recess('_i',vec(z=-.11),'MeshDark','Carbon')
    for c,r,a in TL:B.cut(sdf(oval(c,r,a),XZ()),'_h',B.N[:,1]>.1)
    k=B.m=='_h';parts.append(Mesh(B.V.copy(),B.N.copy(),B.F[k].copy(),'Lens').compact().both());B.recess('_h',lambda V,N:-N*.045,'LightBed','Black')
    # front deck: a broad crescent lets the nose air out over the screen; shut line behind it
    B.cut(sdf(curve([(-.5,.355),(-.3,.415),(0,.435),(.3,.415),(.47,.35),(.535,.235),(.50,.215),(.40,.285),(.22,.325),(0,.335),(-.22,.325),(-.4,.285)],10),XZ()),'_v',top());B.recess('_v',vec(y=-.075,z=.02),'MeshDark','Carbon')
    G(B,sdf(curve([(-.1,.62),(.30,.60),(.48,.50),(.585,.30),(.63,.05),(.62,-.14),(.50,-.16),(-.1,-.10)],10),XZ()),top()&(B.V[:,0]>=-.01))
    for a,n in((.27,4),(b.RA+.24,5)):
        for k in range(n if D>1 else 0):
            z0=a-k*.088;B.cut(sdf(rpoly([(.73,z0+.006),(.875,z0+.026),(.875,z0-.010),(.73,z0-.030)],.014),XZ()),'_l',top());B.recess('_l',vec(y=-.05,z=-.014),'Black','Black')
    # flank: wheel-wake outlet, door, and a tall intake that feeds the engine
    B.cut(sdf(curve([(-.42,.64),(-.50,.655),(-.60,.60),(-.63,.50),(-.60,.34),(-.545,.235),(-.47,.215),(-.43,.30)],10),ZY()),'_e',side());B.recess('_e',vec(-.10,0,.02),'MeshDark','Carbon')
    G(B,sdf(curve([(-.66,.85),(-.66,.60),(-.70,.36),(-.77,.26),(-.9,.242),(-1.35,.248),(-1.50,.29),(-1.57,.42),(-1.60,.62),(-1.61,.90)],10),ZY()),side())
    B.cut(sdf(curve([(-1.66,.705),(-1.78,.755),(-2.02,.795),(-2.20,.775),(-2.27,.70),(-2.28,.60),(-2.22,.50),(-2.10,.43),(-1.95,.415),(-1.83,.47),(-1.72,.58)],10),ZY()),'_s',side());B.recess('_s',vec(-.15,0,-.05),'MeshDark','Carbon')
    q=B.V[:,2]-b.RA+.44+.10*np.clip((.8-B.V[:,1])/.5,0,1);G(B,np.where(B.V[:,2]<b.RA-.2,q,.3),side());G(B,np.where((B.V[:,2]>.30)&(B.V[:,1]<.66),B.V[:,2]-.48-.12*(B.V[:,1]-.4),.3),side())
    # rear deck: engine-bay vents either side of the spine, hinge line
    for k in range(7 if D>1 else 0):
        z0=-2.36-k*.10;w0=float(b.cw(z0))+.05;B.cut(sdf(rpoly([(w0,z0+.030),(.745,z0-.006),(.745,z0-.046),(w0,z0-.010)],.016),XZ()),'_l',top());B.recess('_l',vec(y=-.05,z=.02),'Black','Black')
    G(B,np.where(top(),B.V[:,2]+3.36+.10*np.clip(B.V[:,0]/.8,0,1)**2,.3),top());parts.append(B.both())
    # cabin: fast screen, one long side window, spine with slatted engine glass
    screen(b,C,-.86,.655)
    window(C,curve([(-.26,.70),(-.42,.795),(-.66,.915),(-.90,1.005),(-1.14,1.045),(-1.38,1.035),(-1.56,.975),(-1.72,.86),(-1.74,.79),(-1.66,.745),(-1.3,.715),(-.7,.685),(-.36,.675)],10),.020,cs,CZY)
    G(C,sdf(curve([(-.16,.5),(-.20,.69),(-.38,.825),(-.64,.955),(-.90,1.052),(-1.15,1.090),(-1.37,1.082),(-1.50,1.03),(-1.55,.90),(-1.56,.5)],10),CZY()),cs())
    for k in range([0,5,9][D]):
        z0=-1.82-k*([.11,.18,.112][D]);h=.034;w0=float(b.cw(z0))*.60;C.cut(sdf(rpoly([(-.2,z0+h-.02),(w0,z0+h),(w0,z0-h),(-.2,z0-h-.02)],.014),CXZ()),'_l',(C.N[:,1]>.3)&(C.V[:,0]>=-.01));C.recess('_l',lambda V,N:-N*.055+[0,0,.02],'Black','Black')
    parts.append(C.both());return parts,raw,C
def build_halvard(b):
    B,raw,C=start(b);ZY,XZ,XY,side,top,front,CZY,CXZ,cs=tools(B,C);parts=[];D=b.DET;G=b.groove
    # upright nose: one wide letterbox mouth, corner slots, square lamps above
    B.cut(sdf(rpoly([(-.56,.455),(.56,.455),(.50,.175),(-.50,.175)],.05),XY()),'_i',front()&(B.V[:,2]>.4));B.recess('_i',vec(z=-.09),'MeshDark','Carbon')
    B.cut(sdf(rpoly([(.690,.425),(.845,.410),(.825,.20),(.655,.19)],.035),XY()),'_j',front()&(B.V[:,2]>.4));B.recess('_j',vec(z=-.10),'MeshDark','Black')
    for c,r in HL:B.cut(sdf(rpoly([(c[0]-r,c[1]-r*.86),(c[0]+r,c[1]-r*.86),(c[0]+r,c[1]+r*.86),(c[0]-r,c[1]+r*.86)],.016),XY()),'_h',front()&(B.V[:,2]>.5))
    k=B.m=='_h';parts.append(Mesh(B.V.copy(),B.N.copy(),B.F[k].copy(),'Lens').compact().both());B.recess('_h',vec(z=-.045),'LightBed','Black')
    # long bonnet: shut line, a raised centre duct and two long extractors
    G(B,sdf(curve([(-.1,.80),(.40,.78),(.57,.66),(.64,.35),(.665,-.10),(.655,-.50),(.56,-.60),(-.1,-.56)],10),XZ()),top()&(B.V[:,0]>=-.01))
    B.cut(sdf(rpoly([(-.19,.56),(.19,.56),(.14,.40),(-.14,.40)],.03),XZ()),'_v',top());B.recess('_v',lambda V,N:np.c_[0*V[:,0],-.07*np.clip((.57-V[:,2])/.17,0,1),0*V[:,0]],'Black','Carbon')
    for k in range([0,3,4][D]):
        z0=.22-k*.155;B.cut(sdf(rpoly([(.26,z0+.052),(.50,z0+.022),(.50,z0-.040),(.26,z0-.010)],.022),XZ()),'_v',top());B.recess('_v',vec(y=-.06,z=.03),'MeshDark','Carbon')
    for a,n in((.24,5),(b.RA+.22,5)):
        for k in range(n if D>1 else 0):
            z0=a-k*.080;B.cut(sdf(rpoly([(.755,z0+.018),(.885,z0+.018),(.885,z0-.018),(.755,z0-.018)],.012),XZ()),'_l',top());B.recess('_l',vec(y=-.05,z=-.012),'Black','Black')
    # flank: stacked outlets behind the front wheel, door far back, exhaust cut-out ahead of the rear wheel
    for k in range(3):
        y0=.66-k*.135;B.cut(sdf(rpoly([(-.43,y0+.045),(-.68+.02*k,y0+.030),(-.72+.03*k,y0-.040),(-.43,y0-.050)],.022),ZY()),'_e',side());B.recess('_e',vec(-.08,0,.02),'MeshDark','Carbon')
    G(B,sdf(curve([(-1.05,.95),(-1.05,.60),(-1.09,.36),(-1.16,.26),(-1.3,.245),(-1.95,.252),(-2.13,.30),(-2.20,.50),(-2.25,.72),(-2.27,1.0)],10),ZY()),side())
    B.cut(sdf(rpoly([(-2.16,.285),(-2.44,.285),(-2.46,.155),(-2.14,.155)],.04),ZY()),'_s',(B.V[:,0]>.7)&(B.N[:,0]>.1));B.recess('_s',vec(-.10),'Black','Black')
    q=B.V[:,2]-b.RA+.45+.08*np.clip((.8-B.V[:,1])/.5,0,1);G(B,np.where(B.V[:,2]<b.RA-.2,q,.3),side());G(B,np.where((B.V[:,2]>.30)&(B.V[:,1]<.76),B.V[:,2]-.46-.10*(B.V[:,1]-.4),.3),side())
    G(B,np.where(top(),B.V[:,2]+3.56,.3),top());parts.append(B.both())
    screen(b,C,-1.56,.905)
    window(C,curve([(-1.11,.895),(-1.30,.975),(-1.55,1.085),(-1.80,1.150),(-2.05,1.160),(-2.24,1.145),(-2.31,1.07),(-2.32,.92),(-2.28,.855),(-1.8,.845),(-1.25,.855)],10),.020,cs,CZY)
    window(C,curve([(-2.40,.87),(-2.41,1.03),(-2.45,1.105),(-2.62,1.065),(-2.82,.985),(-2.93,.92),(-2.88,.875),(-2.6,.862)],10),.016,cs,CZY)
    G(C,sdf(curve([(-.98,.6),(-1.02,.875),(-1.26,1.01),(-1.53,1.135),(-1.80,1.198),(-2.08,1.208),(-2.30,1.18),(-2.365,1.05),(-2.37,.6)],10),CZY()),cs())
    # sloping rear screen, and a roof vent for the driver
    f=lambda:np.maximum.reduce([C.V[:,2]+2.62,-3.42-C.V[:,2],np.abs(C.V[:,0])-(b.cw(C.V[:,2])*.60)]);C.cut(f(),'Frit',C.N[:,1]>.3);C.cut(f()+.02,'Glass',C.N[:,1]>.3,'Frit')
    if D:C.cut(sdf(rpoly([(-.11,-1.72),(.11,-1.72),(.14,-1.90),(-.14,-1.90)],.02),CXZ()),'_n',C.N[:,1]>.5);C.recess('_n',lambda V,N:np.c_[0*V[:,0],-.05*np.clip((-1.70-V[:,2])/.18,0,1),0*V[:,0]],'Black','Carbon')
    parts.append(C.both());return parts,raw,C
def lamps(kind,top,det):
    P=[]
    if kind=='tarrano':
        for c,r,a in TL:
            o=oval(c,(r[0]*.74,r[1]*.76),a,10);o=np.r_[o[::3],o[:1]];P.append(tube(np.c_[o[:,0],[top(x,z,.6)-.016 for x,z in o],o[:,1]],.0052,'Head',[3,5,7][det],1,False).both())
            if det>1:y=top(*c,.6);l=lathe([(0,0),(.006,.014),(.011,.024)],'Head',18);l.rot('y',-np.pi/2);P.append(l.move((c[0],y-.034,c[1]+.01)).both());r2=lathe([(0,.0245),(.015,.029),(.015,.029),(.012,.034),(0,.034)],'Steel',18);r2.rot('y',-np.pi/2);P.append(r2.move((c[0],y-.036,c[1]+.01)).both())
        return P
    from parts import surface_z
    for c,r in HL:
        z=surface_z(c[0],c[1])-.020;s=r*.66;o=rpoly([(c[0]-s,c[1]-s*.84),(c[0]+s,c[1]-s*.84),(c[0]+s,c[1]+s*.84),(c[0]-s,c[1]+s*.84)],.010,3);o=np.r_[o,o[:1]];dz=lambda x:(surface_z(x,c[1])-surface_z(c[0],c[1]))
        P.append(tube(np.c_[o,[z+dz(x) for x in o[:,0]]],.0046,'Head',[3,5,7][det],1,False).both())
        if det>1:
            for d in(-.45,.45):l=lathe([(0,0),(.005,.007),(.009,.0125)],'Head',14);l.rot('y',-np.pi/2);P.append(l.move((c[0]+d*r,c[1],z-.006+dz(c[0]+d*r))).both())
    return P
def prow(kind,det):
    """domed panel that closes the front of the hull"""
    import body as b
    S=bspline(b.section(np.array([b.Z0])),np.linspace(0,1,[15,36,116][det]),True)[:,0,:2];o=np.r_[S,(S*[-1,1])[::-1][1:]];c=np.array([0,S[:,1].min()+np.ptp(S[:,1])*.55]);k=1-np.linspace(0,1,[4,8,34][det])**1.15;h=.050 if kind=='tarrano' else .030
    M=Mesh.grid(np.stack([np.c_[c+(o-c)*max(q,.002),np.full(len(o),b.Z0+h*(1-q**3.2))] for q in k]),'Paint1');M.N=np.where(M.N[:,2:]<0,-M.N,M.N);T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]])
    if T[:,2].sum()<0:M.F=M.F[:,::-1]
    return M
def nose(kind,det,foil):
    """front panel, and the blades inside the intakes"""
    M=prow(kind,det);P=[M]
    if kind=='halvard':
        M.cut(sdf(rpoly([(-.56,.455),(.56,.455),(.50,.175),(-.50,.175)],.05),M.V[:,:2]),'_i');M.recess('_i',lambda V,N:np.c_[0*V[:,0],0*V[:,0],-.16+0*V[:,0]],'MeshDark','Carbon')
        for y in(.245,.30,.355)[:3 if det else 0]:P.append(box(1.00+.2*(y-.245),.020,.055,(0,y,.935),'Carbon',.005,rx=.15))
        for s in(-1,1):P.append(box(.014,.235,.05,(s*.20,.312,.925),'Black',.004))
        P.append(foil(0,.150,.90,1.1,.10,.12,'Carbon',.03,.10));return P
    for s in(-1,1):
        for y in(.195,.245)[:2 if det else 0]:P.append(box(.50,.010,.06,(s*.50,y,.80),'Carbon',.003,ry=s*.42))
    M.cut(sdf(rpoly([(-.30,.262),(.30,.262),(.26,.200),(-.26,.200)],.03),M.V[:,:2]),'_i');M.recess('_i',lambda V,N:np.c_[0*V[:,0],0*V[:,0],-.09+0*V[:,0]],'MeshDark','Carbon')
    P.append(foil(0,.140,.955,.62,.09,.10,'Carbon',.03,.10));return P
def tail(kind,det,TZ,foil,face):
    P=[];n=12
    def diff(z0,y1,w,fins,pw=1.25):
        zz=np.linspace(z0,TZ-.11,n);yy=.10+(y1-.10)*((zz-z0)/(TZ-.11-z0))**pw
        for d,sg in((0,1),(-.01,-1)):P.append(face(Mesh.grid(np.stack([np.c_[np.full(n,x),yy+d,zz] for x in(-w,-w/2,0,w/2,w)]),'Carbon'),(0,sg,0)))
        for x in fins[::1 if det else len(fins)-1]:P.append(plate(np.array([(z0,.10),(TZ-.11,y1-.005),(TZ-.13,y1-.14),(TZ-.05,.085),(z0,.085)]),.009,'Carbon','x',x))
    def pipe(x,y,z,r,l=.14):
        e=lathe([(0,r*.86),(l,r*.86),(l,r*.86),(l+.006,r*.93),(l,r),(l,r),(0,r*1.02)],'Steel',28);e.rot('y',np.pi/2);P.append(e.move((x,y,z)));i=lathe([(0,0),(.001,r*.86)],'Black',20);i.rot('y',np.pi/2);P.append(i.move((x,y,z-.03)))
    if kind=='tarrano':
        # full-width dark band crossed by short upright light bars, two large central exhausts under it
        z=TZ+.045;P.append(plate(rpoly([(-.84,.775),(.84,.775),(.865,.72),(.84,.645),(-.84,.645),(-.865,.72)],.025),.012,'Black','z',z))
        for s in(-1,1):
            for k in range(7):x=.31+.077*k;P.append(box(.020,.088-.0025*k,.024,(s*x,.710,z-.010),'Tail',.005))
        P.append(box(.20,.016,.02,(0,.710,z-.008),'Rain',.004));P.append(plate(rpoly([(-.27,.615),(.27,.615),(.24,.445),(-.24,.445)],.06),.012,'Carbon','z',TZ+.05))
        if det:
            for s in(-1,1):pipe(s*.118,.532,TZ+.075,.078)
        for s in(-1,1):P.append(plate(rpoly([(s*.36,.60),(s*.80,.60),(s*.78,.44),(s*.42,.44)],.03),.008,'Carbon','z',TZ+.052))
        diff(TZ+.64,.36,.80,(-.80,-.60,-.38,-.16,.16,.38,.60,.80))
        # active spoiler standing on two short posts
        P.append(foil(0,.945,TZ+.13,1.62,.24,.17,'Carbon',.05,.10,bow=.022));
        for s in(-1,1):P.append(plate(rpoly([(TZ+.24,.80),(TZ+.13,.80),(TZ+.10,.935),(TZ+.19,.935)],.015),.022,'Black','x',s*.42));P.append(plate(rpoly([(TZ+.26,.925),(TZ+.0,.995),(TZ+.0,.925),(TZ+.24,.885)],.015),.010,'Carbon','x',s*.812))
        return P
    # Halvard: two rounded upright lamps a side, towering wing, deep diffuser, pipes out of the sills
    z=TZ+.045;P.append(plate(rpoly([(-.88,.835),(.88,.835),(.90,.70),(.86,.555),(-.86,.555),(-.90,.70)],.03),.012,'Black','z',z));P.append(plate(rpoly([(-.50,.80),(.50,.80),(.47,.60),(-.47,.60)],.03),.014,'Paint1','z',z-.010))
    for s in(-1,1):
        for x in(.625,.765):
            o=rpoly([(s*(x-.042),.795),(s*(x+.042),.795),(s*(x+.042),.60),(s*(x-.042),.60)],.030,5);P.append(plate(o,.020,'Tail','z',z-.008));c=o.mean(0);P.append(plate(c+(o-c)*[.46,.72],.026,'Black','z',z-.008))
        if det:
            for k in(0,1):e=lathe([(0,.030),(.085,.030),(.085,.030),(.089,.033),(.085,.036),(.085,.036),(0,.037)],'Steel',22);P.append(e.move((.895,.222,-2.255-k*.088)) if s>0 else e.mirrored().move((-.895,.222,-2.255-k*.088)));i=lathe([(0,0),(.001,.030)],'Black',16);P.append(i.move((.915,.222,-2.255-k*.088)) if s>0 else i.mirrored().move((-.915,.222,-2.255-k*.088)))
    P.append(box(.15,.022,.02,(0,.50,TZ+.035),'Rain',.004));P.append(plate(rpoly([(-.80,.53),(.80,.53),(.76,.37),(-.76,.37)],.04),.010,'MeshDark','z',TZ+.05));diff(TZ+.60,.34,.84,(-.84,-.62,-.40,-.18,0,.18,.40,.62,.84),1.15)
    yw=1.305;zw=TZ-.02;P.append(foil(0,yw,zw,1.88,.32,.15,'Carbon',.055,.11,bow=.006));P.append(foil(0,yw+.052,zw-.20,1.88,.10,.60,'Carbon',.05,.10,bow=.006))
    for s in(-1,1):
        e=curve([(zw+.22,yw-.02),(zw+.19,yw+.06),(zw+.02,yw+.10),(zw-.24,yw+.14),(zw-.29,yw+.09),(zw-.27,yw-.10),(zw-.16,yw-.19),(zw+.08,yw-.17)],8);P.append(plate(e,.010,'Carbon','x',s*.945))
        P.append(plate(rpoly([(zw+.16,yw+.0),(zw+.12,yw+.055),(zw-.20,yw+.105),(zw-.23,yw+.02)],.02),.004,'Paint1','x',s*.953))
        g=curve([(zw+.52,.86),(zw+.50,1.06),(zw+.42,1.26),(zw+.27,1.385),(zw+.10,1.405),(zw+.0,1.375),(zw-.03,1.335),(zw+.0,1.325),(zw+.10,1.345),(zw+.22,1.325),(zw+.33,1.22),(zw+.39,1.04),(zw+.38,.86)],8);P.append(plate(g,.014,'Black','x',s*.40));P.append(box(.07,.012,.20,(s*.40,.90,zw+.45),'Black',.004))
    return P
