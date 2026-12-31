"""Spectators: seven poses in three levels of detail. Vertex colour R holds the body part (0-8)/8, G the baked occlusion.
parts: 0 skin 1 shirt 2 trousers 3 hair 4 cap 5 shoes 6 lower leg (skin or trousers) 7 forearm (skin or sleeve) 8 flag 9 dark prop. usage: python people.py <out dir>"""
import os,sys;sys.path.insert(0,os.path.dirname(__file__))
from surf import *
import build as K,struct,json
LV=2
def limb(P,r,m):
    n=[3,5,9][LV];s=[1,1,3][LV];P=np.array(P,float)
    if LV==0:P=P[[0,-1]];r=[r[0],r[-1]]
    return tube(P,r,m,n,s,LV>0)
def blob(c,r,m,p=2.,n=None):
    n=n or[2,5,9][LV];a=np.linspace(-np.pi/2,np.pi/2,n+1);b=np.linspace(0,2*np.pi,(2*n if LV else 4)+1);G=np.stack([np.stack([r[0]*np.cos(u)*np.cos(b),np.full(len(b),r[1]*np.sin(u)),r[2]*np.cos(u)*np.sin(b)],1) for u in a]);M=Mesh.grid(G,m);M.N=M.V/np.array(r)**2;M.N/=np.linalg.norm(M.N,axis=1,keepdims=True)+1e-12;return fixw(M).move(c)
def fixw(M):
    T=np.cross(M.V[M.F[:,1]]-M.V[M.F[:,0]],M.V[M.F[:,2]]-M.V[M.F[:,0]]);b=(T*M.N[M.F].mean(1)).sum(1)<0;M.F[b]=M.F[b][:,::-1];return M
def loftz(S,m):
    """stacked super-ellipse sections (y, half width, half depth, z offset)"""
    k=[5,9,17][LV];b=np.linspace(0,2*np.pi,k);S=np.array(S,float)
    if LV==0:S=S[[0,len(S)//2,-1]]
    f=lambda q:np.sign(q)*np.abs(q)**.8;G=np.stack([np.stack([w*f(np.cos(b)),np.full(k,y),d*f(np.sin(b))+z],1) for y,w,d,z in S]);M=Mesh.grid(G,m);c=np.array([0,1.,0]);o=M.V-np.stack([0*M.V[:,0],M.V[:,1],np.interp(M.V[:,1],S[:,0],S[:,3])],1)
    if (M.N*o).sum()<0:M.N=-M.N
    return fixw(M)
def head(c,kind,look=0.):
    P=[blob((0,.0,.0),(.078,.112,.092),'0'),limb([(0,-.16,-.012),(0,-.07,-.006)],[.052,.050],'0')]
    if LV==2:
        P+=[blob((0,-.012,.090),(.014,.022,.018),'0',n=3),blob((0,-.062,.030),(.050,.045,.052),'0',n=5)]
        for s in(-1,1):P+=[blob((s*.030,.018,.081),(.013,.008,.008),'9',n=3),blob((s*.080,-.005,-.005),(.012,.026,.018),'0',n=3)]
    if kind=='cap':P+=[blob((0,.042,-.006),(.088,.082,.101),'4')]+([box(.13,.012,.095,(0,.052,.125),'4',.005,rx=.18)] if LV else[])
    elif kind=='long':P+=[blob((0,.030,-.020),(.090,.100,.098),'3')]+([loftz([(-.20,.070,.035,-.075),(-.10,.088,.050,-.055),(.03,.088,.060,-.035)],'3')] if LV else[])
    else:P+=[blob((0,.036,-.018),(.085,.090,.096),'3')]
    M=K.add(P);
    if look:M.rot('y',look)
    return M.move(c)
def arm(s,el,ha,sh=(.168,1.392,-.002)):
    """shoulder -> elbow -> hand"""
    a=np.array([s*sh[0],sh[1],sh[2]]);e=np.array([s*el[0],el[1],el[2]]);h=np.array([s*ha[0],ha[1],ha[2]]);d=(h-e)/np.linalg.norm(h-e)
    if LV==0:return[limb([a,(a+h)/2,h],[.058,.05,.034],'1')]
    P=[limb([a,(a+e)/2+[s*.008,0,0],e],[.060,.053,.047],'1'),limb([e,(e+h)/2,h],[.041,.036,.027],'7')]
    if LV:P.append(blob(h+d*.045,(.034,.050,.026) if abs(d[1])>.6 else(.032,.032,.048),'0',n=[3,3,5][LV]))
    if LV==2:P.append(blob(a+[0,0,0],(.062,.060,.062),'1',n=6))
    return P
def legs(st=.09,bend=0.,sit=False):
    P=[]
    for s in(-1,1):
        if sit:hip=(s*.09,.50,-.02);kn=(s*.115,.50,.40);an=(s*.115,.09,.42)
        else:hip=(s*.085,.92,0);kn=(s*(st+.01),.50,.03+bend*s);an=(s*(st+.015),.085,-.02+bend*s*.6)
        if LV==0 and not sit:P.append(limb([hip,kn,an],[.088,.07,.042],'2'));continue
        P+=[limb([hip,[(hip[i]+kn[i])/2 for i in range(3)],kn],[.088,.074,.058],'2'),limb([kn,[(kn[i]+an[i])/2+[0,0,-.012][i] for i in range(3)],an],[.056,.052,.038],'6')]
        if LV:P.append(blob((an[0],.045,an[2]+.05),(.046,.045,.120),'5',n=[3,4,6][LV]))
    return P
def torso(f=0,dy=0.):
    return[loftz([(.83+dy,.180+.004*f,.119,0),(.92+dy,.176+.006*f,.120,0),(1.03+dy,.158-.016*f,.108,.004),(1.16+dy,.163-.010*f,.112,.008),(1.30+dy,.180-.014*f,.114+.012*f,.004),(1.39+dy,.183-.014*f,.094,-.002),(1.445+dy,.140-.010*f,.078,-.006),(1.485+dy,.080,.062,-.010),(1.50+dy,.055,.052,-.012)],'1')]
def pose(k):
    if k==0:return torso()+legs()+arm(1,(.235,1.14,-.02),(.215,.90,.06))+arm(-1,(.235,1.14,-.02),(.215,.90,.06))+[head((0,1.63,.01),'short',.25)]
    if k==1:return torso()+legs(.13)+arm(1,(.33,1.62,.02),(.27,1.90,.04))+arm(-1,(.33,1.60,.02),(.26,1.88,.05))+[head((0,1.63,.01),'cap')]
    if k==2:return torso(1)+legs(.09,.05)+arm(1,(.31,1.60,.04),(.36,1.88,.06))+arm(-1,(.24,1.15,.03),(.13,1.05,.23))+[head((0,1.62,.01),'long',-.15)]
    if k==3:return torso()+legs(.10)+arm(1,(.24,1.26,.20),(.07,1.50,.33))+arm(-1,(.24,1.26,.20),(.07,1.50,.33))+[head((0,1.63,.01),'short'),box(.15,.078,.012,(0,1.56,.355),'9',.003)]
    if k==4:return[q.move((0,-.42,-.02)) for q in torso()+arm(1,(.24,1.17,.10),(.15,1.02,.32))+arm(-1,(.24,1.17,.10),(.15,1.02,.32))+[head((0,1.63,.02),'cap',-.3)]]+legs(sit=True)
    if k==5:return[q.move((0,-.42,-.02)) for q in torso(1)+arm(1,(.25,1.20,.12),(.045,1.27,.32))+arm(-1,(.25,1.20,.12),(.045,1.27,.32))+[head((0,1.62,.02),'long',.2)]]+legs(sit=True)
    P=torso()+legs(.12)+arm(1,(.30,1.55,.10),(.20,1.82,.20))+arm(-1,(.24,1.14,0),(.22,.90,.08))+[head((0,1.63,.01),'cap',.1),tube([(.20,1.62,.21),(.20,2.75,.24)],.011,'9',[3,4,6][LV],1)]
    g=[2,5,13][LV];G=np.stack([np.stack([np.array([.20+u*1.05,2.72-v*.70-.02*u,.24]) for v in np.linspace(0,1,[2,3,7][LV])]) for u in np.linspace(0,1,g)]);A=Mesh.grid(G,'8');A.N[:]=[0,0,1];fixw(A);B=Mesh(A.V.copy(),-A.N,A.F[:,::-1].copy(),A.m.copy());return P+[A,B]
nodes=[]
for LV in(2,1,0):
    for k in range(7):
        M=K.weld(K.add(pose(k)));part=np.zeros(len(M.V));a=K.ao(M,M,n=24,far=.5) if LV else np.full(len(M.V),.85)
        # vertices are split by part so the ids never blend
        V=[];N=[];C=[];I=[];b=0
        for m in sorted(set(M.m)):
            f=M.F[M.m==m];u,i=np.unique(f,return_inverse=True);V.append(M.V[u]);N.append(M.N[u]);C.append(np.c_[np.full(len(u),(int(m)+.0)/16),a[u],np.zeros(len(u)),np.ones(len(u))]);I.append(i.reshape(-1,3)+b);b+=len(u)
        V,N,C,I=map(np.concatenate,(V,N,C,I));nodes.append((f'p{k}_{2-LV}',{'P':(V,N,np.zeros((len(V),2)),C,I)}));print(k,2-LV,len(I),len(V))
if __name__=='__main__':
    import gzip
    # [u32 header length][json][int16 xyz /10000, part, ao | int8 normals | uint16 indices], gzipped
    H=[];B=b''
    for n,d in nodes:
        V,N,_,C,I=d['P'];A=np.zeros((len(V),4),np.int16);A[:,:3]=np.round(V*10000).clip(-32767,32767);A[:,3]=np.round(C[:,0]*16)*256+np.round(C[:,1]*255);M=np.zeros((len(V),4),np.int8);M[:,:3]=np.round(N*127)
        H.append([n,len(V),I.size,len(B)]);B+=A.tobytes()+M.tobytes()+I.astype(np.uint16).tobytes();B+=b'\0'*(-len(B)%4)
    h=json.dumps(H).encode();h+=b' '*(-len(h)%4);open(sys.argv[1]+'/people.pack','wb').write(gzip.compress(struct.pack('<I',len(h))+h+B,9,mtime=0))
