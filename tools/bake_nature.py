"""Bakes the plants into src/assets: tree-color.webp, tree-normal.webp, trees.bin, tree-sizes.json.
Needs `npx vite --port 5199` running and leaves.webp (tools/bake_leaves.py). usage: python3 tools/bake_nature.py"""
import asyncio,base64,io,json,gzip,numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from playwright.async_api import async_playwright
OUT='src/assets/'
async def grab():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=await b.new_page();g.on('pageerror',lambda e:print(e));g.on('console',lambda m:print(m.text[:900]) if m.type=='error' else None);await g.goto('http://localhost:5199/tools/bake/trees.html');await g.wait_for_function('window.ready');r=await g.evaluate('run()');await b.close();return r
r=asyncio.run(grab());img=lambda s:np.array(Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGBA'))
def bleed(a,th=8):
    m=a[...,3]<th;i=distance_transform_edt(m,return_distances=False,return_indices=True);a[...,:3]=a[...,:3][i[0],i[1]];return a
C=bleed(img(r['color']));N=bleed(img(r['normal']))
Image.fromarray(C).save(OUT+'tree-color.webp',quality=80,method=6,exact=True);Image.fromarray(N[...,:3]).save(OUT+'tree-normal.webp',quality=70,method=6)
b=Image.new('RGBA',(2048,2048),(120,150,190,255));b.alpha_composite(Image.fromarray(C));b.convert('RGB').save('/tmp/trees.png')
hdr=[];buf=b''
def put(a,t):
    global buf
    while len(buf)%4:buf+=b'\0'
    o=len(buf);x=np.array(a,dtype=t);buf+=x.tobytes();return[o,x.size]
for t in r['near']:
    h={'name':t['name'],'leaf':t['leaf']}
    for k in('b','l'):
        g=t[k]
        if g:
            assert len(g['p'])//3<65536
            u=np.array(g['u']).reshape(-1,2)
            if k=='b':u=np.clip(u,None,15.9)
            h[k]={'p':put(np.clip(g['p'],-32768,32767),'<i2'),'n':put(np.clip(g['n'],-127,127),'i1'),'u':put(u.ravel()*2048,'<i2'),'a':put(g['a'],'u1'),'i':put(g['i'],'<u2')}
    print(t['name'],[(k,len(t[k]['i'])//3) for k in'bl' if t[k]],round(r['sizes'][t['name']][1],1),'m');hdr.append(h)
j=json.dumps(hdr,separators=(',',':')).encode();j+=b' '*(-len(j)%4);z=gzip.compress(np.uint32(len(j)).tobytes()+j+buf,9,mtime=0);open(OUT+'trees.bin','wb').write(z);print('trees.bin',len(z)//1024,'KB');json.dump(r['sizes'],open(OUT+'tree-sizes.json','w'))
