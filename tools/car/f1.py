"""Vélan F-01, an original single-seater. Units metres, x left, y up, z forward, front axle z=0, rear axle z=-3.4. usage: python f1.py <out dir>"""
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from kit import *
RA=-3.4;DET=2
q=lambda a,b,c:[a,b,c][DET]
# ---- main body: nose, cockpit, and the tub behind it
NW=prof([(1.12,.07),(1.0,.105),(.7,.125),(.3,.165),(-.1,.215),(-.55,.27),(-1.0,.33),(-1.5,.345),(-2.0,.33),(-2.6,.24),(-3.2,.145),(-3.75,.085)],.06)
NT=prof([(1.12,.215),(1.0,.262),(.7,.345),(.3,.445),(-.1,.535),(-.5,.60),(-.85,.635),(-1.3,.66),(-1.8,.68),(-2.4,.62),(-3.0,.50),(-3.75,.38)],.06)
NB=prof([(1.12,.150),(1.0,.155),(.7,.185),(.3,.24),(-.1,.265),(-.5,.235),(-.9,.16),(-1.3,.09),(-2.6,.09),(-3.2,.15),(-3.75,.27)],.06)
def tub():
    zs=np.linspace(1.12,-3.75,q(26,70,240));M=ring(zs,lambda z:(NW(z),NT(z),NB(z),2.6+.9*np.clip((.6-z)/1.2,0,1),2.8),'Paint1',q(14,28,72));V=M.V
    # cockpit opening
    ck=curve([(0,-.62),(.14,-.64),(.225,-.74),(.262,-.95),(.262,-1.25),(.225,-1.46),(.12,-1.53),(0,-1.54),(-.12,-1.53),(-.225,-1.46),(-.262,-1.25),(-.262,-.95),(-.225,-.74),(-.14,-.64)],12)
    top=lambda:M.N[:,1]>.2
    M.cut(sdf(ck,M.V[:,[0,2]])-.03,'Liner',top(),'Paint1');M.cut(sdf(ck,M.V[:,[0,2]]),'_o',top(),'Liner');M.recess('_o',lambda V,N:np.c_[0*V[:,0],-.34+0*V[:,0],0*V[:,0]],'Interior','Interior')
    if DET:
        # colour split along the flank, and a dark nose cap
        M.cut(M.V[:,1]-(.20+.20*np.clip((.9-M.V[:,2])/2.2,0,1)),'Accent',(M.V[:,2]<1.04)&(M.V[:,2]>-1.7),'Paint1')
        for z0 in((.62,-.44) if DET>1 else()):
            f=np.abs(M.V[:,2]-z0)-.002;M.cut(f,'Gap',np.abs(M.V[:,2]-z0)<.06,['Paint1','Accent'])
    return M
# ---- engine cover with the intake above the driver's head and a fin
EW=prof([(-1.43,.115),(-1.55,.135),(-1.8,.175),(-2.2,.19),(-2.7,.15),(-3.2,.095),(-3.72,.06)],.05)
ET=prof([(-1.43,1.0),(-1.55,1.005),(-1.8,.985),(-2.2,.90),(-2.7,.755),(-3.2,.60),(-3.72,.475)],.06)
def cover():
    L=[];M=ring(np.linspace(-1.43,-3.72,q(14,40,130)),lambda z:(EW(z)+.02,ET(z),.42,2.1,4),'Paint1',q(12,24,60),cap=False)
    L.append(M);O=[]
    a=np.linspace(0,2*np.pi,q(12,24,60),endpoint=False);lip=np.c_[np.cos(a)*.088,.895+np.sin(a)*.088,np.full(len(a),-1.425)];e=np.sign(np.sin(a))*np.abs(np.sin(a))**.95
    out=ring([-1.43,-1.44],lambda z:(EW(z)+.02,ET(z),.42,2.1,4),"Paint1",len(a),cap=False).V[:len(a)];L.append(closed(np.array([out,lip+[0,0,.004],lip*[1,1,1]+[0,0,-.02],lip*[.9,1,1]+[0,0,-.16]]),'Carbon',False));L.append(Mesh(np.array([lip[j]+[0,0,-.15] for j in range(len(a))]+[[0,.895,-1.575]]),np.repeat([[0,0,1.]],len(a)+1,0),np.array([(len(a),j,(j+1)%len(a)) for j in range(len(a))]),'Black'));fix(L[-1])
    if DET:
        fin=curve([(-1.95,.93),(-2.2,.985),(-2.7,.965),(-3.2,.86),(-3.46,.77),(-3.50,.70),(-3.42,.56),(-3.0,.64),(-2.4,.82)],8);L.append(plate(fin,.012,'Paint1','x',0))
        for s in(-1,1):
            for k in range(q(0,0,6)):z=-2.35-k*.10;L.append(box(.004,.055,.05,(s*(float(EW(z))*.80+.036),float(ET(z))-.16-.006*k,z),'Black',.001,rx=.5,rz=s*.5))
        L.append(tube([(0,.985,-1.50),(0,1.045,-1.50)],[.012,.010],'Black',8,1));L.append(box(.19,.036,.05,(0,1.06,-1.495),'TCam',.008))
    return K.add(L)
# ---- side pods: deep undercut, top that slopes to the floor
def pod(s=1):
    zs=np.linspace(-1.02,-3.15,q(12,36,120));n=q(14,26,64);a=np.linspace(0,2*np.pi,n,endpoint=False);G=[]
    X1=prof([(-1.02,.700),(-1.2,.735),(-1.6,.740),(-2.1,.66),(-2.6,.46),(-3.0,.28),(-3.15,.22)],.07);TP=prof([(-1.02,.575),(-1.2,.60),(-1.6,.585),(-2.1,.485),(-2.6,.345),(-3.0,.235),(-3.15,.20)],.07);UC=prof([(-1.02,.15),(-1.4,.175),(-2.0,.12),(-2.6,.04),(-3.15,.0)],.08)
    for z in zs:
        x1=float(X1(z));t=float(TP(z));x0=.10;b=.085;w=(x1-x0)/2;c=(x1+x0)/2;h=(t-b)/2;u=np.cos(a);v=np.sin(a);X=c+np.sign(u)*np.abs(u)**.62*w;Y=b+h+np.sign(v)*np.abs(v)**.62*h;lo=np.clip((t*.62-Y)/(t*.62-b),0,1);X=X-np.clip(u,0,1)*float(UC(z))*lo**.8*1.15;G.append(np.c_[X,Y,np.full(n,z)+np.clip((c-X)/w,-1,1)*.06*np.clip((z+1.3)/.28,0,1)])
    M=closed(np.array(G),'Paint1',False);L=[M]
    f=np.array(G)[0];c=f.mean(0);r1=c+(f-c)*.90+[0,0,.006];r2=c+(f-c)*.86+[0,0,-.03];r3=c+(f-c)*.80+[0,0,-.20];L.append(closed(np.array([f,r1,r2,r3]),'Carbon',False));L.append(fix(Mesh(np.concatenate([r3,c[None]+[0,0,-.2]]),np.repeat([[0,0,1.]],n+1,0),np.array([(n,j,(j+1)%n) for j in range(n)]),'MeshDark')))
    if DET:
        M.cut(M.V[:,1]-(.30+.02*np.sin(M.V[:,2]*2)-.13*np.clip((-1.9-M.V[:,2])/1.,0,1)),'Accent',(M.N[:,0]>.15),'Paint1')
        for k in range(q(0,0,7)):
            z0=-1.50-k*.085;x0=.34-.012*k;M.cut(sdf(rpoly([(x0,z0+.02),(x0+.20,z0-.005),(x0+.20,z0-.035),(x0,z0-.012)],.01),M.V[:,[0,2]]),'_l',M.N[:,1]>.4,'Paint1');M.recess('_l',to(y=-.035),'Black','Black')
    P=K.add(L);return P if s>0 else P.mirrored()
to=lambda x=0,y=0,z=0:(lambda V,N:np.broadcast_to([x,y,z],V.shape))
def floor():
    L=[];o=curve([(0,-.78),(.30,-.78),(.30,-.78),(.46,-.92),(.66,-1.15),(.78,-1.5),(.80,-2.1),(.79,-2.7),(.72,-2.86),(.60,-2.92),(.52,-3.05),(.50,-3.3),(.50,-3.3),(0,-3.3)],8);o=np.concatenate([o,(o*[-1,1])[::-1]]);L.append(plate(o,.022,'Carbon','y',.066))
    if DET:
        for s in(-1,1):
            e=foil(stations([(0,0,0,.03,0),(1,0,0,.03,0)],2),'Carbon') if 0 else None
            L.append(plate(curve([(-1.25,.07),(-1.35,.125),(-1.9,.14),(-2.5,.125),(-2.72,.07)],6),.008,'Carbon','x',s*.79))
            for k in range(q(0,1,4)):x=.34+k*.085;L.append(plate(curve([(-.80-k*.10,.075),(-.78-k*.10,.20),(-1.0-k*.10,.235),(-1.30-k*.06,.20),(-1.34-k*.06,.075)],6),.006,'Carbon','x',s*x))
        # diffuser
        G=[]
        for z,y in zip(np.linspace(-3.0,-3.78,10),.075+.24*np.linspace(0,1,10)**1.5):G.append([(x,y+.02*(1-abs(x)/.5),z) for x in np.linspace(-.50,.50,13)])
        M=Mesh.grid(np.array(G,float),'Carbon');M.N*=np.sign(M.N[:,1:2].mean());L.append(fix(M));B=Mesh(M.V-[0,.012,0],-M.N,M.F[:,::-1].copy(),'Black');L.append(B)
        for x in(-.5,-.25,.25,.5):L.append(plate(curve([(-3.0,.07),(-3.4,.14),(-3.78,.315),(-3.80,.17),(-3.5,.08)],5),.01,'Carbon','x',x))
    return K.add(L)
# ---- wings
def fwing():
    L=[];n=q(7,13,33)
    for i,(z,y,c,a,m) in enumerate(((1.34,.105,.20,5,'Carbon'),(1.185,.140,.145,14,'Paint1'),(1.075,.185,.125,23,'Paint1'),(.985,.240,.105,31,'Accent'))):
        if DET==0 and i in(2,):continue
        k=[(-.985,z-.16,y+.012,c*.80,a*.55),(-.80,z-.10,y+.030,c*.95,a*.9),(-.45,z-.03,y+.012,c*1.05,a*1.1),(-.14,z+.02,y+.0,c*1.0,a*.75),(0,z+.03,y+(.0 if i==0 else -.004),c*.98,a*.6)];k=k+[(-x,zz,yy,cc,aa) for x,zz,yy,cc,aa in k[:-1]][::-1];L.append(foil(stations(k,n*2-1),m,q(7,9,15),.07,.085))
    for s in(-1,1):
        e=curve([(1.24,.075),(1.20,.17),(1.02,.275),(.82,.315),(.74,.30),(.72,.16),(.76,.075),(1.0,.065)],8);P=plate(e,.012,'Carbon','x',0);P.V[:,0]+=s*(.985+.02*np.clip((1.0-P.V[:,2])/.25,0,1)**2);L.append(P)
        if DET:L.append(foil([(s*.985,.98,.20,.17,12),(s*1.06,.95,.215,.13,16)],'Carbon'));L.append(strut((s*.075,.20,1.06),(s*.10,.12,1.20),.16,.018,'Carbon'))
    return K.add(L)
def rwing():
    L=[];n=q(5,9,21);B=lambda x:-.05*np.clip((np.abs(x)-.30)/.2,0,1)**2
    for z,y,c,a,m in((-3.60,.845,.25,13,'Carbon'),(-3.825,.930,.165,38,'Accent')):
        xs=np.linspace(-.475,.475,n);L.append(foil([(x,z,y+B(x),c,a) for x in xs],m,q(7,11,17),.10,.10))
    xs=np.linspace(-.42,.42,n);L.append(foil([(x,-3.66,.42+.03*(1-(x/.42)**2),.15,22) for x in xs],'Carbon',q(7,9,13),.08,.09))
    for s in(-1,1):
        e=curve([(-3.52,.80),(-3.54,.90),(-3.62,.955),(-3.90,1.045),(-4.0,1.05),(-4.02,.98),(-3.98,.78),(-3.90,.55),(-3.82,.34),(-3.70,.33),(-3.66,.50),(-3.60,.68)],8);P=plate(e,.012,'Paint1','x',0);P.V[:,0]+=s*(.485-.045*np.clip((.60-P.V[:,1])/.3,0,1));P.m[:]='Paint1';L.append(P)
        if DET>1:
            for k in range(4):L.append(box(.016,.006,.16,(s*.486,.72-k*.035,-3.80),'Black',.001,rx=-.1))
    for s in(-1,1):L.append(tube([(s*.07,.44,-3.56),(s*.075,.70,-3.53),(s*.08,.91,-3.60),(s*.08,.885,-3.66)],[.016,.014,.013,.010],'Carbon',8,q(1,2,5)))
    if DET:L.append(box(.05,.045,.15,(0,.955,-3.74),'Carbon',.01,rx=-.3));L.append(box(.09,.11,.03,(0,.335,-3.80),'Rain',.008));L.append(ring(np.linspace(-3.55,-3.79,6),lambda z:(.075,.40,.25,3,3),'Carbon',20))
    L+=[box(.018,.16,.02,(s*.485,.86,-3.99),'Rain',.004,rx=.1) for s in(-1,1)];return K.add(L)
def halo():
    n=q(6,10,16);P=[(.262,.655,-1.52),(.30,.74,-1.38),(.315,.80,-1.15),(.27,.838,-.88),(.15,.842,-.72),(0,.838,-.675)];P=P+[(-x,y,z) for x,y,z in P[:-1]][::-1];L=[tube(P,[.030,.026,.024,.024,.025,.026,.025,.024,.024,.026,.030],'Carbon',n,q(1,3,8))];L.append(strut((0,.835,-.675),(0,.60,-.52),.07,.026,'Carbon',n))
    return K.add(L)
def links():
    L=[];c='Carbon'
    for s in(-1,1):
        for a,b in(((.13,.46,.16),(.70,.47,.0)),((.17,.47,-.30),(.70,.47,.0)),((.14,.22,.22),(.70,.24,.03)),((.19,.25,-.26),(.70,.24,.0)),((.15,.47,-.10),(.69,.27,.02)),((.16,.40,.20),(.68,.36,.10)),
          ((.16,.46,RA+.42),(.66,.48,RA)),((.13,.45,RA-.10),(.66,.48,RA)),((.20,.22,RA+.46),(.66,.23,RA)),((.13,.24,RA-.12),(.66,.23,RA-.02)),((.13,.36,RA),(.66,.36,RA)),((.18,.28,RA+.30),(.66,.46,RA+.02))):
            L.append(strut((s*a[0],a[1],a[2]),(s*b[0],b[1],b[2]),.052,.014,c,q(4,6,10)))
        # brake duct drums
        for z,x in((0,.70),(RA,.655)):L.append(lathe([(x-.02,.05),(x-.02,.16),(x-.02,.16),(x+.06,.17),(x+.06,.17)],'Black',q(10,18,36)).move((0,.36,z)) if s>0 else lathe([(x-.02,.05),(x-.02,.16),(x-.02,.16),(x+.06,.17),(x+.06,.17)],'Black',q(10,18,36)).move((0,.36,z)).mirrored())
    return K.add(L)
def bits():
    L=[]
    for s in(-1,1):
        # mirrors
        L.append(strut((s*.30,.60,-.83),(s*.50,.655,-.84),.035,.010,'Carbon'));L.append(strut((s*.52,.56,-1.03),(s*.53,.64,-.86),.025,.008,'Carbon'));m=ring(np.linspace(-.79,-.875,8),lambda z:(.085*min(1,.55+(-.79-z)*9),.655+.033*min(1,.5+(-.79-z)*9),.655-.033*min(1,.5+(-.79-z)*9),3.5,3.5),'Paint1',q(10,18,32),cx=lambda z:s*.535);L.append(m);L.append(box(.145,.052,.004,(s*.535,.655,-.877),'MirrorL' if s>0 else 'MirrorR',.001))
        # headrest pads either side, flank winglets
        if DET:L.append(ring(np.linspace(-1.02,-1.50,10),lambda z:(.045,.685,.56,3,3),'Liner',16,cx=lambda z:s*(.235-.02*np.clip((-1.2-z)/.3,0,1))));L.append(foil([(s*.27,-1.0,.40,.22,-6),(s*.48,-1.06,.43,.14,-4)],'Carbon'))
    if DET:L.append(ring(np.linspace(-1.44,-1.54,5),lambda z:(.15,.72,.50,3,3),'Liner',20));L.append(tube([(0,.50,-3.45),(0,.455,-3.62),(0,.455,-3.80)],[.045,.050,.050],'Steel',q(8,12,24),4,False));L.append(lathe([(-3.79,.0),(-3.79,.046)],'Black',20).rot('y',np.pi/2).move((0,.455,0)))if 0 else None
    return K.add([x for x in L if x is not None])
def exhaust():
    M=tube([(0,.47,-3.40),(0,.455,-3.62),(0,.455,-3.84)],[.045,.052,.055],'Steel',q(8,14,28),4,False);I=tube([(0,.455,-3.60),(0,.455,-3.838)],[.048,.050],'Black',q(8,14,28),1,False);I.N=-I.N;I.F=I.F[:,::-1];C=box(.07,.07,.004,(0,.455,-3.70),'Black',.001);return M+I+C
def build():return[tub(),cover(),pod(1),pod(-1),floor(),fwing(),rwing(),halo(),links(),bits(),exhaust()]
def wheel(rear=0):
    """18-inch wheel with an aero cover; outer face at +x"""
    h=.185 if rear else .155;n=q(20,40,84);R=.36;r=.232
    T=[(-h*.80,r),(-h*.97,r+.02),(-h,r+.055),(-h*.97,R-.035),(-h*.90,R-.010),(-h*.78,R),(h*.78,R),(h*.90,R-.010),(h*.97,R-.035),(h,r+.055),(h*.97,r+.02),(h*.80,r)];P=[];P=curve(T,q(1,2,6),False);L=[lathe(P,'Tyre',n)]
    for a,b in((r+.052,r+.066),):L.append(lathe([(h+.0012,a),(h+.0012,b)],'TyreMark',n));L[-1].N[:]=[1,0,0];fix(L[-1])
    L.append(lathe([(h*.80,r+.002),(h*.86,r-.006),(h*.84,r-.02),(h*.70,r-.03),(h*.62,.12),(h*.66,.06),(h*.66,.055)],'Rim',n));L.append(lathe([(-h*.80,r+.002),(-h*.84,r-.01),(-h*.6,r-.02),(-h*.5,.16),(-h*.5,.10)],'Trim0',n));L.append(lathe([(h*.66,.056),(h*.76,.050),(h*.80,.034),(h*.80,.034),(h*.80,0.0)],'Nut',q(8,16,32)))
    if DET>1:
        for k in range(10):
            a=k/10*2*np.pi;o=rpoly([(.085,-.010),(.190,-.020),(.198,.010),(.090,.008)],.006);P=plate(o,.006,'Black','z',0);P.V=np.c_[np.full(len(P.V),h*.655)+P.V[:,2]+ (P.V[:,0]-.1)*.10,P.V[:,0]*np.sin(a)+P.V[:,1]*np.cos(a),P.V[:,0]*np.cos(a)-P.V[:,1]*np.sin(a)];P.N=np.repeat([[1.,0,0]],len(P.N),0);fix(P);L.append(P)
    return K.add(L)
K.PACK.update({'Accent':('Accent',(1,1,1)),'TCam':('Trim',(.8,.55,.02)),'Trim0':('Trim',(.03,.03,.032))})
if __name__=='__main__':
    out=sys.argv[1]
    for d,nm in((2,'body'),(1,'body-lod'),(0,'body-far')):
        DET=d;e=K.weld(K.add(build()));print(nm,len(e.F),len(e.V));K.glb(out+f'/formula-{nm}.glb',[('Body',K.split(e,K.ao(e,K.OP(e),n=40 if d else 20)))])
    for d,nm in((2,'wheelF'),(1,'wheelF-lod')):
        DET=d;N=[]
        for r in(0,1):w=K.weld(wheel(r));N.append(('WheelR' if r else 'WheelF',K.split(w,.15+.85*K.ao(w,w,floor=False,far=.25))))
        K.glb(out+f'/{nm}.glb',N)
