"""Builds the foliage atlas: dense sprays composed from single sprigs (EZ-Tree's MIT art), plus a drawn fern frond.
usage: python3 tools/bake_leaves.py <unpacked ez-tree package>"""
import sys,re,base64,io,math,numpy as np
from PIL import Image,ImageDraw,ImageEnhance,ImageFilter
from scipy.ndimage import distance_transform_edt
s=open(sys.argv[1]+'/build/ez-tree.es.js').read()
art=[Image.open(io.BytesIO(base64.b64decode(m[1]))).convert('RGBA') for m in re.finditer(r'"data:image/png;base64,([^"]+)"',s)]
ash,aspen,oak,needle=art[:4];R=np.random.default_rng(11);S=1024
def trim(im):
    a=np.array(im)[...,3]>40;y,x=np.where(a);return im.crop((x.min(),y.min(),x.max()+1,y.max()+1))
ash,aspen,oak,needle=map(trim,(ash,aspen,oak,needle))
def put(C,im,x,y,ang,h,lum):# sprig with its stem end at x,y pointing along ang (0 = up, clockwise), h pixels long
    w=max(4,int(im.width*h/im.height));q=im.resize((w,int(h)),Image.LANCZOS)
    if R.random()<.5:q=q.transpose(Image.FLIP_LEFT_RIGHT)
    a=np.array(q).astype(float);a[...,:3]*=lum;q=Image.fromarray(a.clip(0,255).astype('u1'));P=Image.new('RGBA',(int(h*2.4),)*2);c=P.width//2;P.paste(q,(c-w//2,c-int(h)));P=P.rotate(-ang,resample=Image.BICUBIC,center=(c,c));C.alpha_composite(P,(0,0)) if 0 else None
    T=Image.new('RGBA',C.size);T.paste(P,(int(x)-c,int(y)-c));C.alpha_composite(T)
def spray(im,rows,ln,fan,bend=.0,lo=.55):
    C=Image.new('RGBA',(S,S));d=ImageDraw.Draw(C);d.line([(S/2,S-4),(S/2,S*.25)],fill=(70,52,36,255),width=9)
    n=len(rows)
    for layer in(0,1):
        for k,(y,l) in enumerate(rows):
            for sg in(-1,1):
                f=k/max(1,n-1);a=sg*(fan*(1-.55*f)+R.normal(0,7));put(C,im,S/2+R.normal(0,8),S*(1-y)+R.normal(0,10),a,S*l*ln*R.uniform(.86,1.1),(lo+.1 if layer==0 else .86)+.2*f+R.uniform(-.06,.06))
    put(C,im,S/2,S*.42,R.normal(0,4),S*.4,1.06);return C
def fern():
    C=Image.new('RGBA',(S,S));d=ImageDraw.Draw(C);d.line([(S/2,S-2),(S/2,20)],fill=(96,110,48,255),width=8)
    for k in range(26):
        f=k/25;y=S*(.95-.91*f);L=S*.34*min(1,(f+.10)*3.2)**.7*(1-f)**.72+14
        for sg in(-1,1):
            g=np.array((84,134,44))*R.uniform(.82,1.12);n=15;ax=np.array((sg*.95,-.34));nn=np.array((-ax[1],ax[0]));o=np.array((S/2,y));up=[];dn=[]
            for j in range(n):# a pinna: toothed on both sides, tapering to a point
                u=j/(n-1);w=19*(1-u)**.8+1
                for du,k2 in((0,.55),(.045,1.)):
                    q=o+ax*L*min(1,u+du);up.append(tuple(q+nn*w*k2));dn.append(tuple(q-nn*w*k2))
            d.polygon([tuple(o)]+up+[tuple(o+ax*L)],fill=tuple(int(c*1.06) for c in g)+(255,));d.polygon([tuple(o)]+dn+[tuple(o+ax*L)],fill=tuple(int(c*.84) for c in g)+(255,))
    return C
r5=[(.10,.42),(.24,.5),(.38,.5),(.52,.44),(.64,.34)]
cells=[spray(ash,r5,.95,68),spray(aspen,[(.08,.36),(.2,.42),(.34,.44),(.48,.4),(.6,.34)],.95,66),spray(oak,r5,1.0,64),spray(needle,[(.04,.42),(.14,.52),(.25,.54),(.36,.5),(.47,.43),(.58,.35),(.68,.27)],.86,58),None,fern()]
T=Image.new('RGBA',(S,S))# a pine tuft: needles fanning from the end of a twig
for a in(-100,-74,-50,-28,-8,14,34,56,80,104,-62,-18,24,66):put(T,needle,S/2,S*.66,a+R.normal(0,5),S*.52*R.uniform(.82,1.05)*(1 if abs(a)<75 else .86),R.uniform(.72,1.05))
cells[4]=T
# every picture gets the same average brightness, so the season's tint decides the colour
def level(im,want):
    a=np.array(im).astype(float);m=a[...,3]>120;L=(a[...,:3]/255)**2.2@np.array((.32,.56,.12));k=(want/L[m].mean())**(1/2.2);print('level',round(L[m].mean(),3),round(k,2));a[...,:3]*=k;return Image.fromarray(a.clip(0,255).astype('u1'))
cells=[level(c,w) for c,w in zip(cells,(.112,.108,.112,.13,.13,.115))]
A=Image.new('RGBA',(1536,1024))
for i,c in enumerate(cells):A.paste(c.resize((504,504),Image.LANCZOS),(i%3*512+4,i//3*512+4))
a=np.array(A);m=a[...,3]<24;i=distance_transform_edt(m,return_distances=False,return_indices=True);a[...,:3]=a[...,:3][i[0],i[1]]
Image.fromarray(a).save('src/assets/leaves.webp',quality=72,method=6,exact=True)
b=Image.new('RGBA',A.size,(120,150,190,255));b.alpha_composite(A);b.convert('RGB').save('/tmp/leaf.png')
print(np.mean(a[...,3]>115))
