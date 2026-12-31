"""Packs procedural-noise height (displacement) and roughness for the ground surfaces into one texture.
surface.webp: R = gravel height, G = soil height, B = asphalt roughness.  Heights are integrated from the normal maps so the three maps agree."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
D='src/assets/';N=1024;L=lambda f:np.array(Image.open(D+f).convert('RGB').resize((N,N),Image.LANCZOS)).astype(float)/255
def height(f):# Frankot-Chellappa on a tiling normal map
    n=L(f)*2-1;z=np.maximum(n[...,2],.2);p=n[...,0]/z;q=-n[...,1]/z;u=np.fft.fftfreq(N)*2*np.pi;U,V=np.meshgrid(u,u);d=U*U+V*V;d[0,0]=1
    F=(1j*U*np.fft.fft2(p)+1j*V*np.fft.fft2(q))/d;F[0,0]=0;h=np.real(np.fft.ifft2(F));h-=gaussian_filter(h,60,mode='wrap');a,b=np.percentile(h,[1,99]);return np.clip((h-a)/(b-a),0,1)
def noise(c,seed):
    r=np.random.default_rng(seed).standard_normal((N,N));x=gaussian_filter(r,c,mode='wrap');return (x-x.min())/(x.max()-x.min())
g=height('gravel-n.webp');s=height('dirt-n.webp');a=L('asphalt.webp').mean(2);a=(a-a.min())/(a.max()-a.min())
rough=np.clip(.98-.34*np.clip(a*1.5-.25,0,1)-.16*noise(26,1)+.06*noise(2,2),0,1)# polished stone tops, matt binder
Image.fromarray((np.dstack([g,s*.85+.15*noise(7,3),rough])*255).astype('u1')).save(D+'surface.webp',quality=88,method=6)
