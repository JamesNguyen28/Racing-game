"""Builds the Corvane Halcyon GT and writes raw GLBs; bake.mjs then simplifies and packs them.
usage: python build.py <out dir>; CAR=proto python build.py <out dir>   (needs the `bpy` and `numpy` packages)"""
import sys,os,json,struct,numpy as np;sys.path.insert(0,os.path.dirname(__file__))
import bpy;bpy.ops.wm.read_factory_settings(use_empty=True)
import body,parts as Q
from surf import Mesh
from mathutils.bvhtree import BVHTree;from mathutils import Vector
KIND=body.KIND;out=sys.argv[1];os.makedirs(out,exist_ok=True)
# source material -> (packed material, linear albedo)
T=lambda r,g=None,b=None:('Trim',(r,g if g is not None else r,b if b is not None else r))
PACK={'Paint1':('Paint',(1,1,1)),'Carbon':('Carbon',(1,1,1)),'Glass':('Glass',(1,1,1)),'Lens':('Lens',(1,1,1)),'Head':('Head',(1,1,1)),'Tail':('Tail',(1,1,1)),'Rain':('Rain',(1,1,1)),'MirrorL':('MirrorL',(1,1,1)),'MirrorR':('MirrorR',(1,1,1)),'MirrorC':('MirrorC',(1,1,1)),
'Black':T(.012),'Gap':T(.003),'MeshDark':T(.014),'Interior':T(.045,.045,.048),'Suede':T(.028,.028,.031),'Liner':T(.040,.040,.044),'Belt':T(.42,.02,.02),'Cage':T(.30,.31,.33),'SwR':T(.6,.03,.02),'SwG':T(.04,.42,.1),'SwB':T(.05,.18,.62),'SwY':T(.7,.48,.03),'SwW':T(.75),'Glove':T(.05,.055,.068),'Cuff':T(.42,.02,.02),
'Frit':('Gloss',(.006,.006,.007)),'Steel':('Metal',(.62,.62,.64)),'LightBed':('Metal',(.05,.052,.056)),'Rim':('Rim',(1,1,1)),'Nut':('Metal',(.6,.02,.02)),'Disc':('Disc',(1,1,1)),'Caliper':('Caliper',(1,1,1)),'Tyre':('Tyre',(1,1,1)),'TyreMark':('TyreMark',(1,1,1))}
def add(L):
    M=L[0]
    for q in L[1:]:M=M+q
    return M
def weld(M):
    k=np.round(np.c_[M.V*2e4,M.N*60]).astype(np.int64);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);M.V=M.V[i];M.N=M.N[i];M.F=inv.ravel()[M.F];f=M.F;ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]);M.F=f[ok];M.m=M.m[ok];return M
rng=np.random.default_rng(3)
def ao(M,scene,n=40,far=.55,floor=True):
    b=BVHTree.FromPolygons([tuple(v) for v in scene.V],[tuple(int(k) for k in f) for f in scene.F]);u=(np.arange(n)+.5)/n;ph=np.arange(n)*2.39996;r=np.sqrt(u);D=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-u)];o=np.empty(len(M.V))
    for i,(p,nn) in enumerate(zip(M.V,M.N)):
        a=np.array([0,1.,0]) if abs(nn[1])<.9 else np.array([1.,0,0]);t=np.cross(a,nn);t/=np.linalg.norm(t)+1e-12;bt=np.cross(nn,t);d=D[:,:1]*t+D[:,1:2]*bt+D[:,2:]*nn;q=Vector(p+nn*.003);s=0.
        for k in range(n):
            h=b.ray_cast(q,Vector(d[k]),far)
            if h[0] is None:
                s+=1. if not floor or d[k][1]>=0 else min(1.,.45+.55*min(1,-p[1]/d[k][1]/1.2))
            else:s+=.75*(h[3]/far)**1.2
        o[i]=s/n
    return np.clip(o,0,1)
def split(M,A):
    """-> {packed material: (pos,normal,uv,colour,index)}"""
    o={}
    for name in sorted(set(PACK[m][0] for m in set(M.m))):
        sel=np.array([PACK[m][0]==name for m in M.m]);F=M.F[sel];mm=M.m[sel];src=sorted(set(mm));V=[];N=[];C=[];I=[];b=0
        for s in src:
            f=F[mm==s];u,i=np.unique(f,return_inverse=True);c=np.array(PACK[s][1]);V.append(M.V[u]);N.append(M.N[u]);C.append(A[u][:,None]*c[None]);I.append(i.reshape(-1,3)+b);b+=len(u)
        V,N,C,I=map(np.concatenate,(V,N,C,I));uv=np.c_[(V[:,2]+4)/5.2,(np.abs(V[:,0])-V[:,1]+1.5)/3];o[name]=(V,N,uv,np.c_[C,np.ones(len(C))],I)
    return o
def glb(path,nodes):
    buf=bytearray();bv=[];ac=[];ms=[];mats=[];nd=[]
    def push(a,t,ty,tgt,mm=False):
        while len(buf)%4:buf.append(0)
        bv.append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes,target=tgt));buf.extend(a.tobytes());d=dict(bufferView=len(bv)-1,componentType=t,count=len(a) if ty!='SCALAR' else a.size,type=ty)
        if mm:d['min']=[float(x) for x in a.min(0)];d['max']=[float(x) for x in a.max(0)]
        ac.append(d);return len(ac)-1
    for name,o in nodes:
        pr=[]
        for m,(V,N,U,C,I) in o.items():
            if m not in mats:mats.append(m)
            pr.append(dict(attributes=dict(POSITION=push(V.astype('f4'),5126,'VEC3',34962,True),NORMAL=push(N.astype('f4'),5126,'VEC3',34962),TEXCOORD_0=push(U.astype('f4'),5126,'VEC2',34962),COLOR_0=push(np.round(C*65535).astype('u2'),5123,'VEC4',34962)),indices=push(I.ravel().astype('u4'),5125,'SCALAR',34963),material=mats.index(m)));ac[pr[-1]['attributes']['COLOR_0']]['normalized']=True
        ms.append(dict(name=name,primitives=pr));nd.append(dict(name=name,mesh=len(ms)-1))
    j=dict(asset=dict(version='2.0',generator='wetline tools/car'),scene=0,scenes=[dict(nodes=list(range(len(nd))))],nodes=nd,meshes=ms,materials=[dict(name=m) for m in mats],accessors=ac,bufferViews=bv)
    while len(buf)%4:buf.append(0)
    j['buffers']=[dict(byteLength=len(buf))];s=json.dumps(j).encode();s+=b' '*(-len(s)%4);open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(s)+len(buf))+struct.pack('<II',len(s),0x4E4F534A)+s+struct.pack('<II',len(buf),0x004E4942)+bytes(buf));print(path,len(buf)>>20,'MB')
OP=lambda M:Mesh(M.V,M.N,M.F[~np.isin(M.m,['Glass','Lens'])],'x')
if __name__=='__main__':
    for det,name in((1,'body-lod'),(0,'body-far')):
        body.DET=det;shell,raw,C=body.build();e=weld(add([q for q in shell+Q.aero(raw)+Q.lights(raw)+Q.mirrors() if q is not None]));e.F=e.F[e.m!='Lens'];e.m=e.m[e.m!='Lens'];print(name,len(e.F));glb(out+f'/{KIND}-{name}.glb',[('Body',split(e,ao(e,OP(e))))])
    if KIND=='gt':
     body.DET=1;w=weld(add(Q.wheel()));print('wheel lod',len(w.F));glb(out+'/wheel-lod.glb',[('Wheel',split(w,.1+.9*ao(w,w,floor=False,far=.3)))])
    body.DET=2
    shell,raw,C=body.build();ext=weld(add(shell+Q.aero(raw)+Q.lights(raw)+Q.mirrors()));inn=weld(add(Q.interior(C)+Q.cmirror()));all_=ext+inn
    print('ext',len(ext.F),len(ext.V),'int',len(inn.F),len(inn.V));a=ao(ext,OP(all_));b=ao(inn,OP(all_),far=.7,floor=False);b=.10+.90*b**.8
    glb(out+f'/{KIND}-body.glb',[('Body',split(ext,a)),('Interior',split(inn,b))])
    if KIND!='gt':sys.exit()
    st=weld(add(Q.steer()));h=weld(add([Q.hand(1),Q.hand(-1)]));sc=st+h;glb(out+'/steer.glb',[('Steer',split(st,.25+.75*ao(st,sc,floor=False,far=.12))),('Hands',split(h,.2+.8*ao(h,sc,floor=False,far=.10)))])
    w=weld(add(Q.wheel()));k=weld(add(Q.caliper()));glb(out+'/wheel.glb',[('Wheel',split(w,.1+.9*ao(w,w+k,floor=False,far=.3))),('Caliper',split(k,np.ones(len(k.V))*.9))])
