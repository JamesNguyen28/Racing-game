"""Kestrel RR 1000, an original superbike, and its rider. x left, y up, z forward, wheelbase centre at z=0 (axles at +-.72, wheel radius .32). usage: python moto.py <out dir>"""
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from kit import *
F,R,WR=.72,-.72,.32;DET=2
q=lambda a,b,c:[a,b,c][DET]
both=lambda M:M+M.mirrored()
def panel(xf,zr,yr,outline,m,nz,ny,inner='Black'):
    """side panel: surface x=xf(z,y) trimmed to a (z,y) outline"""
    z=np.linspace(*zr,nz);y=np.linspace(*yr,ny);Z,Y=np.meshgrid(z,y,indexing='ij');M=Mesh.grid(np.stack([xf(Z,Y),Y,Z],-1),m)
    if M.N[:,0].mean()<0:M.N=-M.N
    fix(M);M.cut(sdf(outline,M.V[:,[2,1]]),'_k');M.F=M.F[M.m=='_k'];M.m=np.array([m]*len(M.F),dtype=object);return M.compact()
# ---- nose and screen
NW=prof([(1.03,.030),(1.0,.060),(.93,.110),(.82,.155),(.68,.192),(.52,.218),(.38,.225)],.03);NT=prof([(1.03,.800),(1.0,.828),(.93,.872),(.82,.925),(.68,.965),(.52,.975),(.38,.965)],.03);NB=prof([(1.03,.765),(1.0,.735),(.93,.695),(.82,.655),(.68,.625),(.52,.60),(.38,.59)],.03)
def nose():
    M=ring(np.linspace(1.03,.38,q(10,26,90)),lambda z:(NW(z),NT(z),NB(z),2.0,2.3),'Paint1',q(14,30,84),cap=False);V=lambda:M.V
    # twin slit lamps and the ram-air mouth between them
    for s in(-1,1):
        o=curve([(s*.035,.800),(s*.085,.818),(s*.150,.842),(s*.158,.832),(s*.120,.797),(s*.065,.776),(s*.035,.780)],8);M.cut(sdf(o,V()[:,[0,1]]),'_h',(M.N[:,2]>.05)&(V()[:,2]>.66),'Paint1');M.recess('_h',lambda V,N:-N*.018,'Head','Black')
    M.cut(sdf(curve([(-.045,.752),(0,.768),(.045,.752),(.052,.715),(.030,.690),(0,.684),(-.030,.690),(-.052,.715)],8),V()[:,[0,1]]),'_i',(M.N[:,2]>.05)&(V()[:,2]>.7),'Paint1');M.recess('_i',lambda V,N:np.c_[0*V[:,0],0*V[:,0],-.07+0*V[:,0]],'MeshDark','Black')
    # opening above, behind the screen
    M.cut(np.maximum(np.abs(V()[:,0])-(NW(V()[:,2])*.66),V()[:,2]-.60),'_o',M.N[:,1]>.3);M.drop('_o')
    if DET:M.cut(V()[:,1]-(.688+.10*np.clip((.95-V()[:,2])/.5,0,1)),'Accent',None,'Paint1')
    # bubble screen
    SW=prof([(.84,.10),(.76,.150),(.64,.172),(.52,.176),(.42,.170)],.03);ST=prof([(.84,.925),(.76,1.0),(.64,1.078),(.52,1.125),(.42,1.15)],.03);zs=np.linspace(.84,.44,q(5,12,34));a=np.linspace(0,np.pi,q(7,15,37));G=[]
    for z in zs:w=float(SW(z));t=float(ST(z));b=float(NT(z))-.035;G.append(np.c_[np.cos(a)*w,b+(t-b)*np.sin(a)**.72,np.full(len(a),z)-.02*np.sin(a)])
    S=Mesh.grid(np.array(G),'Glass');c=S.V*[0,0,1]+[0,.9,0];S.N*=np.sign(((S.V-c)*S.N).sum(1).mean());fix(S);L=[sheet(M),S]
    if DET:L.append(tube([G[-1][i] for i in range(0,len(a),max(1,len(a)//12))],.0035,'Black',6,2))
    N_=K.add(L);k=N_.V[:,2]>.6;N_.V[k,2]=.6+(N_.V[k,2]-.6)*.74;return N_
# ---- side fairing, in two layers, with winglets and a belly pan
def fairing():
    L=[];w=prof([(.70,.185),(.55,.225),(.35,.240),(.1,.235),(-.15,.215),(-.35,.185)],.05)
    xf=lambda Z,Y:w(Z)*(1-.85*np.clip((.60-Y)/.45,0,1)**2.1)*(1-.28*np.clip((Y-.66)/.24,0,1)**1.6)
    up=rpoly([(.735,.665),(.62,.88),(.40,.905),(.315,.755),(.03,.695),(-.10,.560),(.10,.500),(.255,.560),(.43,.470),(.62,.520)],[.05,.06,.04,.05,.03,.02,.03,.04,.03,.06],8)
    lo=rpoly([(.545,.455),(.425,.430),(.262,.522),(.085,.462),(-.130,.505),(-.345,.262),(-.31,.20),(.30,.176),(.40,.235)],[.02,.03,.04,.03,.03,.03,.02,.06,.06],8)
    x2=lambda Z,Y:xf(Z,Y)-.016
    for o,m,f in((up,'Paint1',xf),(lo,'Accent',x2)):
        P=panel(f,(-.36,.78),(.16,.92),o,m,q(20,46,130),q(16,36,110));
        if m=='Paint1' and DET:
            P.cut(P.V[:,1]-(.585+.10*(P.V[:,2]+.06)),'Accent',None,'Paint1')
            for k in range(q(0,0,4)):P.cut(sdf(rpoly([(.30-.055*k,.64),(.36-.055*k,.78),(.335-.055*k,.78),(.275-.055*k,.64)],.008),P.V[:,[2,1]]),'_l');P.recess('_l',lambda V,N:-N*.02,'Black','Black')
        L.append(both(sheet(P)))
    # belly
    zs=np.linspace(.40,-.33,q(6,14,40));a=np.linspace(0,np.pi,q(7,13,31));G=[[(np.cos(t)*float(xf(z,.255))*.99,.262-np.sin(t)**.8*(.10-.02*np.clip((z-.1)/.3,0,1)),z) for t in a] for z in zs];B=Mesh.grid(np.array(G),'Accent');B.N*=-np.sign(B.N[:,1].mean());fix(B);L.append(sheet(B))
    if DET:
        for s in(-1,1):
            for y,sp in((.735,.105),(.655,.085)):L.append(foil([(s*.195,.72,y,.115,-7),(s*(.20+sp*.75),.695,y-.022,.095,-8),(s*(.20+sp),.68,y-.045,.075,-8)],'Carbon',q(7,9,15)))
            L.append(foil([(s*(.20+.105),.682,.692,.078,-8),(s*(.20+.088),.685,.61,.085,-8)],'Carbon',q(7,9,15)))
    return K.add(L)
# ---- tank, seat, tail
def topside():
    L=[];TW=prof([(.36,.115),(.25,.150),(.10,.160),(-.05,.135),(-.18,.095),(-.27,.075)],.04);TT=prof([(.36,.895),(.25,.965),(.12,.985),(-.02,.955),(-.14,.885),(-.27,.815)],.04)
    def sec(z):return(TW(z),TT(z),.66+.05*np.clip((-z)/.25,0,1),2.3,2.6)
    T=ring(np.linspace(.36,-.27,q(9,22,76)),sec,'Paint1',q(14,26,72));k=np.clip((.86-T.V[:,1])/.14,0,1)*np.exp(-((T.V[:,2]+.06)/.13)**2)*.030;T.V[:,0]-=np.sign(T.V[:,0])*k
    if DET:T.cut(np.abs(T.V[:,0])-(.022+.02*np.clip((.3-T.V[:,2])/.5,0,1)),'Accent',T.N[:,1]>.2);T.cut(np.maximum(np.abs(T.V[:,1]-.79)-.045,np.abs(T.V[:,2]+.09)-.075),'Black',np.abs(T.N[:,0])>.5)
    L.append(T);L.append(lathe([(.0,.034),(.006,.034),(.010,.028),(.010,.028),(.011,0)],'Steel',q(8,16,32)).rot('z',np.pi/2).move((0,.980,.14)))
    SW=prof([(-.24,.085),(-.36,.130),(-.50,.125),(-.60,.095)],.03);ST=prof([(-.24,.822),(-.36,.815),(-.50,.832),(-.60,.858)],.03);L.append(ring(np.linspace(-.24,-.60,q(6,12,30)),lambda z:(SW(z),ST(z),ST(z)-.05,3,3),'Suede',q(12,20,44)))
    CW=prof([(-.50,.120),(-.62,.115),(-.78,.088),(-.94,.052),(-1.04,.022)],.03);CT=prof([(-.50,.845),(-.58,.905),(-.68,.945),(-.82,.960),(-.96,.962),(-1.04,.955)],.03);CB=prof([(-.50,.745),(-.62,.790),(-.78,.855),(-.94,.905),(-1.04,.932)],.03)
    C=ring(np.linspace(-.50,-1.04,q(8,18,60)),lambda z:(CW(z),CT(z),CB(z),2.3,2.6),'Paint1',q(14,24,60))
    if DET:
        C.cut(C.V[:,1]-(.845+.14*np.clip((-.55-C.V[:,2])/.5,0,1)),'Accent',None,'Paint1')
        for s in(-1,1):C.cut(sdf(curve([(-.70,.895),(-.84,.925),(-.93,.938),(-.92,.926),(-.82,.902),(-.72,.880)],6),C.V[:,[2,1]]),'_s',np.sign(C.V[:,0])==s);C.recess('_s',to(x=-s*.02),'Black','Black')
    L.append(C);L.append(box(.075,.018,.02,(0,.943,-1.035),'Tail',.004));L.append(box(.05,.012,.012,(0,.918,-1.00),'Rain',.003));return K.add(L)
to=lambda x=0,y=0,z=0:(lambda V,N:np.broadcast_to([x,y,z],V.shape))
# ---- chassis, engine, exhaust
def chassis():
    L=[]
    for s in(-1,1):
        sp=curve([(.44,.845),(.36,.875),(.18,.80),(-.02,.70),(-.16,.60),(-.235,.48),(-.245,.37),(-.17,.345),(-.13,.43),(-.08,.53),(.08,.625),(.26,.70),(.40,.76)],6);P=plate(sp,.034,'Alu','x',0);P.V[:,0]+=s*(.085+.055*np.clip((.42-P.V[:,2])/.28,0,1));L.append(P)
        sw=curve([(-.16,.44),(-.30,.465),(-.50,.43),(-.72,.362),(-.795,.335),(-.795,.290),(-.70,.285),(-.52,.315),(-.34,.335),(-.17,.345)],6);P=plate(sw,.032,'Alu','x',0);P.V[:,0]+=s*(.095+.045*np.clip((-.3-P.V[:,2])/.25,0,1));L.append(P)
        L.append(tube([(s*.09,.64,-.17),(s*.085,.74,-.40),(s*.07,.80,-.62)],.013,'Alu',q(4,6,10),q(1,2,5)))
        # rearset, peg, lever
        if DET:L.append(plate(curve([(-.27,.50),(-.33,.47),(-.43,.375),(-.45,.33),(-.40,.335),(-.33,.40),(-.26,.46)],5),.010,'Alu','x',s*.165));L.append(tube([(s*.17,.355,-.415),(s*.25,.362,-.415)],.011,'Steel',8,1));L.append(tube([(s*.20,.34,-.40),(s*.205,.315,-.28),(s*.225,.315,-.265)],.006,'Alu',6,3))
    L.append(box(.20,.05,.07,(0,.43,-.30),'Alu',.015));L.append(tube([(0,.44,-.33),(0,.66,-.27)],.030,'SwY',q(6,10,20),1));
    for k in range(q(0,4,9)):L.append(lathe([(-.005,.040),(.005,.040)],'SwR',q(8,14,24)).rot('z',np.pi/2).rot('x',-.26,(0,0,0)).move((0,.47+k*.018,-.322+k*.0049)))
    # engine: crankcase, cylinders, covers, sump, radiator
    L+=[box(.27,.22,.34,(0,.385,.00),'EngC',.03),box(.30,.20,.20,(0,.56,.13),'EngC',.02,rx=-.45),box(.31,.07,.21,(0,.665,.165),'Black',.02,rx=-.45),box(.22,.10,.30,(0,.265,.02),'EngC',.03)]
    for s,r,z,y in((1,.082,-.05,.40),(-1,.094,-.03,.40),(1,.055,.12,.37),(-1,.045,.13,.37)):M=lathe([(.100,r*1.05),(.112,r),(.126,r*.92),(.130,r*.80),(.130,r*.55),(.125,r*.5),(.125,r*.5),(.125,0)],'Alu',q(10,18,40));L.append((M if s>0 else M.mirrored()).move((0,y,z)))
    L.append(box(.30,.28,.035,(0,.50,.375),'MeshDark',.006,rx=-.16));
    for k in range(q(0,0,12)):L.append(box(.285,.004,.008,(0,.385+k*.021,.393-.0035*k),'Steel',.001,rx=-.16))
    # headers curl under the engine into a short can on the right
    n=q(5,8,16)
    for k in range(q(1,4,4)):
        x=(-.096+.064*k);L.append(tube([(x,.585,.265),(x*1.02,.52,.335),(x*.9,.38,.335),(x*.6-.01,.235,.25),(-.02+x*.25,.205,.08),(-.05,.215,-.10)],.0185 if DET else .05,'Pipe',n,q(1,3,7)))
    L.append(tube([(-.05,.215,-.06),(-.085,.235,-.24),(-.16,.30,-.40),(-.205,.375,-.50)],[.040,.040,.034,.032],'Pipe',n,q(1,3,7)));C=ring(np.linspace(0,.30,q(5,9,26)),lambda z:(.050*min(1,.62+z*9,.8+(.30-z)*9),.068*min(1,.62+z*9,.8+(.30-z)*9),-.062*min(1,.62+z*9,.8+(.30-z)*9),2.6,2.6),'Can',q(10,18,40));C.rot('y',np.pi).rot('x',.44).move((-.212,.385,-.50));L.append(C)
    e=np.array([-.212,.385+.30*np.sin(.44),-.50-.30*np.cos(.44)]);d=np.array([0,np.sin(.44),-np.cos(.44)]);L.append(tube([e-d*.03,e+d*.022],[.030,.029],'Steel',n,1,False));I=tube([e-d*.02,e+d*.02],.0265,'Black',n,1);I.N=-I.N;I.F=I.F[:,::-1];L.append(I);L.append(box(.05,.05,.004,tuple(e-d*.01),'Black',.001))
    # chain, sprockets, hugger
    if DET:
        for y0,y1 in((.448,.418),(.352,.222)):L.append(strut((.118,y0,-.14),(.118,y1,-.72),.010,.014,'Chain',6))
        L.append(lathe([(.112,.098),(.124,.098),(.124,.098),(.124,.05)],'Chain',q(10,24,48)).move((0,WR,R)));h=np.linspace(.35,1.75,q(4,9,24));G=np.array([[(x*.085,WR+np.sin(t)*(WR+.022-.012*x*x),R+np.cos(t)*(WR+.022-.012*x*x)) for x in np.linspace(-1,1,7)] for t in h]);H=Mesh.grid(G,'Carbon');H.N*=np.sign(((H.V-[0,WR,R])*H.N).sum(1).mean());L.append(sheet(fix(H),t=.003))
    L.append(box(.014,.13,.16,(0,.83,-.985),'Black',.003,rx=.5)) if DET>1 else None
    return K.add([x for x in L if x is not None])
def bars():
    """clip-ons, levers, top yoke, dash: turn with the fork"""
    L=[]
    for s in(-1,1):
        L.append(tube([(s*.10,.855,.455),(s*.20,.862,.440),(s*.345,.845,.375)],.0115,'Black',q(5,8,14),q(1,2,5)));L.append(tube([(s*.235,.861,.425),(s*.345,.845,.375)],.0165,'Suede',q(5,10,18),1))
        if DET:L.append(tube([(s*.215,.860,.465),(s*.27,.852,.480),(s*.345,.838,.435)],[.007,.006,.005],'Alu',8,4));L.append(box(.035,.030,.045,(s*.20,.872,.462),'Black',.006));L.append(tube([(s*.17,.89,.485),(s*.17,.915,.485)],.016,'Black',10,1))
    L.append(plate(curve([(-.13,.43),(-.10,.395),(.10,.395),(.13,.43),(.12,.475),(.04,.49),(-.04,.49),(-.12,.475)],5),.022,'Alu','y',.862));return K.add(L)
def fork():
    L=[]
    for s in(-1,1):
        a=np.array([s*.108,.905,.425]);b=np.array([s*.108,.345,.705]);d=b-a;L.append(tube([a,a+d*.60],[.0265,.0285],'Gold',q(6,10,22),1));L.append(tube([a+d*.58,a+d*.92],.0205,'Steel',q(6,10,22),1));L.append(tube([a+d*.86,b+[0,-.03,.012]],[.026,.024],'Black',q(6,10,20),1))
        L.append(box(.034,.115,.060,(s*.098,.395,.595),'CalB',.010,rx=.48))
        if DET>1:
            for k in(-1,1):L.append(lathe([(0,.012),(.006,.012),(.006,.012),(.006,0)],'Steel',12).move((.114,.40+k*.028,.598-k*.014)) if s>0 else lathe([(0,.012),(.006,.012),(.006,.012),(.006,0)],'Steel',12).move((.114,.40+k*.028,.598-k*.014)).mirrored())
    L.append(plate(curve([(-.13,.40),(.13,.40),(.13,.47),(-.13,.47)],3),.028,'Alu','y',.75).rot('x',.0))
    h=np.linspace(.42,2.05,q(5,11,30));G=np.array([[(x*.066,WR+np.sin(t)*(WR+.026-.014*x*x),F+np.cos(t)*(WR+.026-.014*x*x)) for x in np.linspace(-1,1,9)] for t in h]);H=Mesh.grid(G,'Paint1');H.N*=np.sign(((H.V-[0,WR,F])*H.N).sum(1).mean());L.append(sheet(fix(H),t=.003));return K.add(L)
def wheel(rear=0):
    h=.098 if rear else .061;n=q(18,40,88);r=.222;a=np.linspace(-np.pi/2,np.pi/2,q(7,13,27));T=np.c_[np.sin(a)*h,(WR-h*.62)+np.cos(a)**.85*h*.62];P=np.concatenate([[(-h*.72,r)],T,[(h*.72,r)]]);L=[lathe(P,'Tyre',n)]
    w=h*.74;L.append(lathe([(-w,r+.008),(-w,r-.006),(-w*.8,r-.016),(0,r-.022),(w*.8,r-.016),(w,r-.006),(w,r+.008)],'Rim',n))
    for sg in(-1,1):b=lathe([(w+.002,r+.006),(w+.002,r+.013)],'TyreMark',n);b.N[:]=[1,0,0];fix(b);L.append(b if sg>0 else b.mirrored())
    for k in range(5):
        for s in(-1,1):
            a0=k/5*2*np.pi;a1=a0+s*.24;c=lambda t,R_,x:(x,np.sin(t)*R_,np.cos(t)*R_);L.append(closed(np.array([[np.array(c(a0+s*.10*u+(a1-a0)*u,.040+(r-.060)*u,0))+np.array([np.cos(g)*(w*.42 if u<.5 else w*.55),np.sin(a0+np.pi/2)*np.sin(g)*.010,np.cos(a0+np.pi/2)*np.sin(g)*.010]) for g in np.linspace(0,2*np.pi,q(6,8,12),endpoint=False)] for u in np.linspace(0,1,q(2,3,7))]),'Rim',False))
    L.append(lathe([(-h*.95,.030),(-h*.95,.045),(-h*.5,.050),(h*.5,.050),(h*.95,.045),(h*.95,.030),(h*.95,0)],'Rim',q(10,18,36)));return K.add(L)
def discs(rear=0):
    L=[]
    for x in((.055,) if rear else(.076,-.076)):
        rr=.108 if rear else .160;b=lathe([(x-.0025,rr*.72),(x-.0025,rr),(x-.0025,rr),(x+.0025,rr),(x+.0025,rr),(x+.0025,rr*.72)],'Disc',q(18,36,80));L.append(b);L.append(lathe([(x-.003,.045),(x-.003,rr*.74),(x+.003,rr*.74),(x+.003,.045)],'Gold2',q(10,24,48)))
    return K.add(L)
def bike():return[nose(),fairing(),topside(),chassis(),bars(),fork()]
# ---- rider: one blended skin, coloured by region
def rider():
    k=.030;S=lambda *v:np.array(v)
    def limbs(p,s):
        q_=p*[s,1,1];hip=S(.105,.965,-.47);kn=S(.262,.745,-.075);an=S(.205,.445,-.375);toe=S(.215,.385,-.235);sh=S(.185,1.205,.075);el=S(.345,.985,.145);wr_=S(.300,.905,.385)
        d=cap_(q_,hip,kn,.098,.066);d=smin(d,ell_(q_,(.255,.755,-.068),(.064,.078,.070)),.02);d=smin(d,cap_(q_,kn,an,.064,.046),.02);d=smin(d,ell_(q_,(.246,.625,-.235),(.058,.085,.060),.55),.03)
        boot=smin(cap_(q_,S(.220,.555,-.305),S(.208,.425,-.375),.062,.052),smin(cap_(q_,S(.208,.400,-.385),toe,.046,.036),ell_(q_,(.216,.375,-.215),(.042,.030,.060)),.02),.02)
        d=np.minimum(d,boot);arm=cap_(q_,sh,el,.073,.054);arm=smin(arm,ell_(q_,(.190,1.215,.072),(.078,.074,.080)),.03);arm=smin(arm,cap_(q_,el,wr_,.056,.037),.02)
        gl=smin(cap_(q_,S(.315,.935,.30),S(.302,.902,.372),.050,.042),ell_(q_,(.297,.872,.405),(.052,.034,.040)),.02)
        for i in range(4):gl=smin(gl,cap_(q_,S(.262+i*.024,.884,.428),S(.264+i*.024,.846,.424),.0135,.0125),.006)
        gl=smin(gl,cap_(q_,S(.258,.872,.395),S(.240,.848,.385),.015,.012),.01);return d,np.minimum(arm,gl)
    def f(p):
        b=ell_(p,(0,.965,-.485),(.170,.120,.140));b=smin(b,ell_(p,(0,1.035,-.33),(.150,.118,.19),-.28),.06);b=smin(b,ell_(p,(0,1.145,-.10),(.188,.125,.20),-.30),.07);b=smin(b,ell_(p,(0,1.215,.07),(.150,.095,.11)),.05);b=smin(b,cap_(p,S(0,1.215,.10),S(0,1.235,.20),.066,.060),.03)
        h=ell_(p,(0,1.300,-.10),(.072,.070,.175),-.24);b=smin(b,h,.035)
        for s in(-1,1):l,a=limbs(p,s);b=smin(b,l,k);b=smin(b,a,k)
        return b
    M=solid(f,(-.44,.33,-.66),(.44,1.42,.48),q(.030,.016,.0085),'SuitP');V=lambda:M.V;ax=lambda:np.abs(M.V[:,0])
    sd=lambda a,b,r:cap_(M.V*[1,1,1]*np.where(M.V[:,0:1]<0,[-1,1,1],[1,1,1]),a,b,r,r)
    M.cut(np.minimum(sd((.220,.560,-.300),(.205,.40,-.40),.085),sd((.208,.39,-.385),(.216,.37,-.18),.08)),'Boot')
    M.cut(np.minimum(sd((.315,.94,.31),(.30,.86,.43),.088),.12-V()[:,2]+.2),'GloveS',None,'SuitP')
    # white shoulders and hump, black flanks, knee sliders
    M.cut(ell_(V(),(0,1.33,-.13),(.085,.085,.21),-.24),'SuitW',None,'SuitP')
    M.cut(sd((.345,.985,.145),(.302,.91,.36),.078),'SuitW',None,'SuitP')
    M.cut(np.maximum(sd((.235,1.06,-.03),(.215,.94,-.36),.078),.085-ax()),'SuitK',None,'SuitP')
    M.cut(ell_(np.c_[ax(),V()[:,1:]],(.300,.735,-.085),(.050,.066,.064)),'SuitK',None,'SuitP')
    L=[M]
    if DET:
        for s in(-1,1):L.append(ring(np.linspace(-.135,-.045,8),lambda z:(.014,.775,.690,3,3),'Slider',q(8,12,20),cx=lambda z:s*(.326)));L.append(box(.016,.05,.10,(s*.262,.385,-.24),'Slider',.006))
    return K.add(L)
def helmet():
    """full-face lid, its own node so it can turn; origin at the neck"""
    n=q(14,28,72);a=np.linspace(0,2*np.pi,n,endpoint=False);zs=np.linspace(-1,1,q(9,20,64));G=[]
    for t in zs:
        r=np.sqrt(max(0,1-abs(t)**2.35));z=t*.158;c=.012+.018*np.clip(t,0,1);x=np.cos(a)*.122*r;y=np.sin(a);y=np.where(y>0,y*.128,y*(.128+.022*np.clip(t,0,1)))*r+c-.02*np.clip(t,0,1);G.append(np.c_[x,y,np.full(n,z)])
    M=closed(np.array(G),'HelP');V=lambda:M.V;fr=lambda:M.N[:,2]>-.15;vz=np.maximum(np.abs(V()[:,1]-.022-.035*np.abs(V()[:,0])/.12)-(.046-.018*(np.abs(V()[:,0])/.12)**2),.035-V()[:,2]);M.cut(vz-.006,'Black',fr(),'HelP');vz=np.maximum(np.abs(V()[:,1]-.022-.035*np.abs(V()[:,0])/.12)-(.046-.018*(np.abs(V()[:,0])/.12)**2),.035-V()[:,2]);M.cut(vz,'Visor',fr(),'Black')
    if DET:M.cut(np.abs(V()[:,0])-.020-.02*np.clip(-V()[:,2]/.15,0,1),'HelW',V()[:,1]>.055,'HelP');M.cut(V()[:,1]+.062+.25*np.clip(V()[:,2]-.02,0,1),'HelW',None,'HelP')
    L=[M]
    if DET:
        L.append(foil([(x,-.115,.105-.25*abs(x),.085,-16) for x in np.linspace(-.07,.07,7)],'HelP',9))
        for s in(-1,1):L.append(lathe([(0,.016),(.006,.015),(.008,.010),(.008,0)],'Black',q(8,12,20)).move((.113,.035,.045)) if s>0 else lathe([(0,.016),(.006,.015),(.008,.010),(.008,0)],'Black',q(8,12,20)).move((.113,.035,.045)).mirrored())
        L.append(box(.05,.014,.01,(0,-.058,.166),'Black',.004))
    M=K.add(L);M.V*=.93;return M.rot('x',-.06)
T=lambda r,g=None,b=None:('Trim',(r,g if g is not None else r,b if b is not None else r))
K.PACK.update({'Accent':('Accent',(1,1,1)),'Alu':('Metal',(.30,.305,.32)),'EngC':('Metal',(.055,.057,.06)),'Pipe':('Metal',(.42,.33,.27)),'Can':('Metal',(.30,.31,.34)),'Gold':('Metal',(.72,.45,.11)),'Gold2':('Metal',(.05,.05,.055)),'Chain':('Metal',(.34,.27,.13)),'CalB':T(.50,.03,.015),'SuitP':('Suit',(1,1,1)),'SuitW':T(.62,.62,.60),'SuitK':T(.016),'Boot':T(.020),'GloveS':T(.022),'Slider':T(.55,.42,.03),'HelP':('Paint',(1,1,1)),'HelW':('Accent',(1,1,1)),'Visor':('Visor',(1,1,1))})
if __name__=='__main__':
    out=sys.argv[1]
    for d,nm in((2,''),(1,'-lod')):
        DET=d;b=K.weld(K.add(bike()));r=K.weld(rider());h=K.weld(helmet());hp=Mesh(h.V+[0,1.325,.235],h.N,h.F,h.m);al=b+r+hp;S=K.OP(al);n=40 if d>1 else 24;print(nm,len(b.F),len(r.F),len(h.F))
        K.glb(out+f'/bike{nm}.glb',[('Bike',K.split(b,K.ao(b,S,n=n,far=.35))),('Rider',K.split(r,.1+.9*K.ao(r,S,n=n,far=.35))),('Helmet',K.split(h,np.clip(.15+.85*K.ao(h,K.OP(h),n=n,far=.3,floor=False),0,1)))]+[x for i in(0,1) for x in((('WheelR' if i else 'WheelF'),K.split(*(lambda w:(w,.15+.85*K.ao(w,w,n=n,floor=False,far=.2)))(K.weld(wheel(i))))),(('DiscR' if i else 'DiscF'),K.split(*(lambda w:(w,np.ones(len(w.V))))(K.weld(discs(i))))))])
