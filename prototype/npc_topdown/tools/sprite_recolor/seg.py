from common import *
def silhouette(f): return f[...,3]>40
def topy(f):
    ys=np.where(silhouette(f).any(1))[0]; return ys.min(), ys.max()
def neck_y(f):
    a=silhouette(f);t,b=topy(f);best=None
    for y in range(t+8,min(t+30,b)):
        w=a[y].sum()
        if best is None or w<best[1]: best=(y,w)
    return best[0]
def crotch_y(f):
    a=silhouette(f);t,b=topy(f);xs=np.where(a.any(0))[0];cx=int(round((xs.min()+xs.max())/2))
    h,s,v=hsv(f);cy=None
    for y in range(b-1,t,-1):
        seg=a[y,cx-1:cx+2];dark=(v[y,cx-1:cx+2]<.25)|~seg
        if dark.any() and a[y,:cx].any() and a[y,cx+1:].any(): cy=y
        else:
            if cy is not None and b-y>4: break
    return cy
def samples(r,vmin=.22):
    fb=frame(r,10); t,_=topy(fb); n=neck_y(frame(r,1))
    h,s,v=hsv(fb); hair=fb[t+1:n-2][(fb[t+1:n-2,...,3]>200)&(v[t+1:n-2]>vmin)][:,:3]
    ff=frame(r,1); h,s,v=hsv(ff)
    m=(ff[...,3]>200)&(v>.6)&(s>.06)&(s<.5)&((h<.12)|(h>.94)); m[:t+4]=False; m[n+1:]=False
    skin=ff[m][:,:3]
    return hair.astype(int), skin.astype(int), n
def classify(f,hair,skin,neck,hairmax,hue=None):
    a=f[...,3]>40; h,s,v=hsv(f); rgb=f[...,:3].astype(int)
    def md(S):
        if len(S)==0: return np.full(f.shape[:2],999.)
        d=np.abs(rgb[:,:,None,:]-S[None,None,:,:]).sum(-1); return d.min(-1)
    dh,ds=md(hair),md(skin)
    L=np.zeros(f.shape[:2],int)   # 0 bg 1 head 2 hair 3 skin 4 outline 5 cloth
    ys=np.arange(54)[:,None]*np.ones((1,36),int)
    L[a]=5
    L[a&(v<.22)]=4
    L[a&(ds<40)&(ds<=dh)&(v>=.22)]=3
    L[a&(dh<45)&(dh<ds)&(ys<=hairmax)&(v>=.22)]=2
    if hue:
        L[a&(h>=hue[0])&(h<=hue[1])&(s>hue[2])&(v>hue[3])&(ys<=hairmax)]=2
    L[a&(ys<neck)]=1
    return L
