"""Reconstructs the Hanoi Street Circuit from its published facts (no surveyed data is public).
Facts used: 5.613 km, 23 turns, anticlockwise, tight left T1, 1.5 km straight with a T10 kink into the
T11/12 hairpin, T12-15 after Monaco's climb to Massenet, T16-19 after Suzuka's esses, last three after Sepang.
A turtle path is solved so the lap closes at the right length without crossing itself."""
import numpy as np
from scipy.optimize import least_squares
# (kind, length | radius, angle_deg left+)
SEG=[('S',330),('C',26,118),('S',30),('C',42,-92),('S',210),('C',150,38),('S',190),('C',130,-34),('S',130),
 ('C',34,84),('S',70),('C',46,-62),('S',80),('C',80,48),('S',230),('C',58,-70),('S',90),('C',48,78),
 ('S',820),('C',600,9),('S',560),('C',20,138),('S',28),('C',24,-52),('S',330),('C',110,24),('S',120),('C',62,72),
 ('S',35),('C',72,-58),('S',22),('C',72,72),('S',22),('C',76,-70),('S',24),('C',84,56),('S',210),
 ('C',120,-42),('S',40),('C',95,60),('S',150),('C',40,74),('S',260)]
NAMES=['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12','T13–14','T15','T16','T17','T18','T19','T20','T21','T22–23']
S=[i for i,s in enumerate(SEG) if s[0]=='S'];C=[i for i,s in enumerate(SEG) if s[0]=='C']
L0=np.array([SEG[i][1] for i in S],float);A0=np.array([SEG[i][2] for i in C],float);R=np.array([SEG[i][1] for i in C],float)
def path(L,A,ds=4,h0=0):
    x=y=0.;h=h0;P=[];marks=[];si=ci=0;s=0
    for g in SEG:
        if g[0]=='S':l=L[si];si+=1;k=0
        else:
            a=np.radians(A[ci]);l=abs(a)*R[ci];k=a/l;marks.append(s+l/2);ci+=1
        n=max(1,int(np.ceil(l/ds)));d=l/n
        for _ in range(n):
            P.append((x,y));x+=np.cos(h+k*d/2)*d;y+=np.sin(h+k*d/2)*d;h+=k*d
        s+=l
    return np.array(P),(x,y,h-h0),s,marks
def res(v,seed):
    L=L0*np.exp(v[:len(S)]);A=A0+v[len(S):]*20
    P,(x,y,h),s,_=path(L,A,12)
    r=[x/5,y/5,(h-2*np.pi)*40,(s-5613)/10,(L[9]+L[10]+94-1500)/60]
    D=np.hypot(*(P[:,None]-P[None]).transpose(2,0,1));n=len(P);I=np.arange(n);g=np.abs(I[:,None]-I);g=np.minimum(g,n-g)
    D[g<16]=1e3
    pen=np.array([b.sum() for b in np.array_split(np.clip(75-D.min(1),0,None)/25,60)])/3
    return np.concatenate([r,v*.35-seed,pen])
def solve():
    best=None;rng=np.random.default_rng(3)
    for t in range(14):
        seed=rng.normal(0,.12 if t else 0,len(S)+len(C))
        o=least_squares(res,seed*2,args=(seed,),max_nfev=60)
        L=L0*np.exp(o.x[:len(S)]);A=A0+o.x[len(S):]*20
        P,e,s,m=path(L,A);D=np.hypot(*(P[:,None]-P[None]).transpose(2,0,1));n=len(P);I=np.arange(n);g=np.abs(I[:,None]-I);g=np.minimum(g,n-g);D[g<50]=1e3
        c=np.hypot(e[0],e[1]);q=o.cost+c+max(0,45-D.min())*2
        print(t,'cost%.2f close%.1f len%.0f sep%.0f'%(o.cost,c,s,D.min()))
        if best is None or q<best[0]:best=(q,P,s,m,e)
    return best
if __name__=='__main__':
    import json
    q,P,s,m,e=solve();P=P-np.linspace(0,1,len(P))[:,None]*np.array(e[:2])
    json.dump({'P':P.tolist(),'len':s,'marks':m,'names':NAMES},open('tools/hanoi.json','w'))
