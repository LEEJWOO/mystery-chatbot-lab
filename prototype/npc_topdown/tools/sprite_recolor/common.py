from PIL import Image
import numpy as np, colorsys
S=Image.open('/tmp/pubcache/bef10ec518aa.webp').convert('RGBA')
IDS=["suzune","mei","ruoxi","seoha","clara","odile","varun","justin","freddie","killian","karim","clara@light","odile@light","suzune@light","mei@light","ruoxi@light","seoha@light"]
U=Image.open('/home/claude/local_assets/sprites_under.png').convert('RGBA')
def row(k):
    if k=='suzune@under': return np.array(U.crop((0,0,432,54)))
    if k=='mei@under': return np.array(U.crop((0,54,432,108)))
    i=IDS.index(k); return np.array(S.crop((0,i*54,432,i*54+54)))
def frame(r,f): return r[:,f*36:(f+1)*36].copy()
def hsv(a):
    rgb=a[...,:3].astype(float)/255
    mx=rgb.max(-1);mn=rgb.min(-1);v=mx;s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    d=np.maximum(mx-mn,1e-6);r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6
    h=np.where(mx==mn,0,h);return h,s,v
