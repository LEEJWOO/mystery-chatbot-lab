from seg import *
def ramp_from(cols,n=4):
    cols=np.array(cols,float); lum=cols@[.3,.59,.11]; o=np.argsort(lum); cols=cols[o]
    return [cols[int(p*(len(cols)-1))] for p in np.linspace(.08,.95,n)]
def shade(base,n=4):
    b=np.array(base,float); return [np.clip(b*k,0,255) for k in np.linspace(.62,1.12,n)]
def lumn(f,m):
    lum=f[...,:3].astype(float)@[.3,.59,.11]
    if m.sum()==0: return lum*0
    lo,hi=np.percentile(lum[m],5),np.percentile(lum[m],95); return np.clip((lum-lo)/max(hi-lo,1),0,1)
def paint(out,f,m,ramp):
    if m.sum()==0: return
    t=lumn(f,m); n=len(ramp); idx=np.clip((1+t*(n-2)+.5).astype(int),0,n-1)
    R=np.array(ramp); out[m,:3]=R[idx[m]]
def torso_cols(sil,y,half):
    xs=np.where(sil[y])[0]
    if len(xs)==0: return np.zeros(36,bool)
    cx=(xs.min()+xs.max())/2; c=np.zeros(36,bool); c[max(0,int(round(cx-half))):int(round(cx+half))+1]=True; return c&sil[y]
_su=row('suzune@under'); _h,_s,_v=hsv(_su); _m=(_su[...,3]>200)&(_v>.55)&(_s>.05)&(_s<.32)&((_h<.1)|(_h>.97)); _m[:30]=False
PALE=ramp_from(_su[_m][:,:3])
def face_skin(r,smax=.45):
    f=frame(r,1); h,s,v=hsv(f); m=(f[...,3]>200)&(v>.62)&(s>.07)&(s<smax)&((h<.11)|(h>.96)); m[:11]=False; m[22:]=False
    xs=np.where(f[...,3].any(0))[0]; cx=int((xs.min()+xs.max())/2); m[:,:cx-6]=False; m[:,cx+7:]=False
    return ramp_from(f[m][:,:3]) if m.sum()>12 else PALE
def build(k, cfg, mode):
    r=row(k); hair,skin,_=samples(r,cfg.get('hair_vmin',.22)); neck=cfg.get('neck',23); crotch=cfg.get('crotch',38)
    skinR=cfg.get('skin') or (face_skin(r,cfg.get('skin_smax',.45)) if cfg.get('face_skin') else PALE)
    OUT=[]
    for fi in range(12):
        f=frame(r,fi); L=classify(f,hair,skin,neck,cfg.get('hairmax',neck),cfg.get('hue')); out=f.copy(); sil=f[...,3]>40
        side = fi in (3,4,5,6,7,8); half=cfg.get('half',4)-(1 if side else 0)
        ys=np.arange(54)[:,None]*np.ones((1,36),int)
        from scipy import ndimage as nd
        edge=sil&~nd.binary_erosion(sil,structure=np.ones((3,3)))
        gap=np.zeros((54,36),bool); h_,s_,v_=hsv(f)
        for y in range(crotch-1,54):
            xs=np.where(sil[y])[0]
            if len(xs)==0: continue
            cx=int(round((xs.min()+xs.max())/2)); seg=v_[y,cx-1:cx+2]; gx=cx-1+int(np.argmin(seg))
            if seg.min()<.3: gap[y,gx]=True
        xs0=np.where(sil.any(0))[0]; cxx=(xs0.min()+xs0.max())/2; XX=np.arange(36)[None,:]*np.ones((54,1))
        armline=(L==4)&(np.abs(XX-cxx)>=3.5)&(ys>=neck+2)&(ys<crotch)
        keep_ol=((L==4)&edge)|gap|armline
        body=sil&~keep_ol&(L!=2)&(ys>=neck)
        if mode=='under':
            band=lambda y0,y1: np.array([torso_cols(sil,y,half) if y0<=y<=y1 else np.zeros(36,bool) for y in range(54)])
            uw=np.zeros((54,36),bool)
            if cfg.get('bra'):
                b0,b1=cfg.get('bra_rows',(neck+3,neck+6)); uw|=band(b0,b1)&body
            p0,p1=cfg.get('pant_rows',(crotch-3,crotch)); pm=band(p0,p1)&body
            sk=body&~uw&~pm
            paint(out,f,sk,skinR)
            if cfg.get('bra'): paint(out,f,uw,shade(cfg['bra']))
            paint(out,f,pm,shade(cfg['pant']))
            # 외곽선은 피부 쪽 어두운 색으로
            ol=keep_ol&(ys>=neck); out[ol,:3]=(out[ol,:3]*.4+np.array([70,40,38])*.6)
        else:  # light: 상의/하의 색 바꾸기
            xsall=np.where(sil.any(0))[0]; cx=(xsall.min()+xsall.max())/2; xx=np.arange(36)[None,:]*np.ones((54,1))
            hands=(L==3)&(ys>=crotch-6)&(np.abs(xx-cx)>=4.5); necks=(L==3)&(ys<neck+2)
            top=body&(ys<crotch-2)&~hands&~necks; bot=body&(ys>=crotch-2)&(L==5)
            if cfg.get('shorts_to'): 
                legskin=bot&(ys>cfg['shorts_to']); bot=bot&~legskin; paint(out,f,legskin,skinR)
            paint(out,f,top,shade(cfg['tee'])); paint(out,f,bot,shade(cfg['pants']))
        OUT.append(out)
    return np.concatenate(OUT,1)
def compose_clara(cfg):
    a=build('clara@light',cfg,'under'); b=build('seoha@light',dict(cfg,hairmax=26),'under')
    # 30행 아래는 서하 몸(다리)으로, 클라라 머리카락은 다시 얹는다
    r=row('clara@light'); hair,skin,_=samples(r,cfg.get('hair_vmin',.22)); out=a.copy()
    for fi in range(12):
        fa=frame(r,fi); L=classify(fa,hair,skin,23,cfg['hairmax'],cfg.get('hue'))
        sl=slice(fi*36,(fi+1)*36); seg=out[30:,sl]; seg[:]=b[30:,sl]
        hm=(L==2); hm[:30]=False
        seg[hm[30:]]=fa[30:][hm[30:]]
    out=clean_hair(out,r,cfg)
    return out

def clean_hair(out,r,cfg):
    """머리카락/몸 경계의 점 노이즈 정리: 3x3 다수결(머리카락 우세 칸은 원본 머리색, 몸 우세 칸은 몸 색)."""
    from scipy import ndimage as nd
    hair,skin,_=samples(r,cfg.get('hair_vmin',.22)); o=out.copy()
    for fi in range(12):
        sl=slice(fi*36,(fi+1)*36); fa=frame(r,fi); L=classify(fa,hair,skin,23,cfg['hairmax'],cfg.get('hue'))
        hm=(L==2).astype(int); hm[:23]=0; sil=o[:,sl,3]>40
        cnt=nd.convolve(hm,np.ones((3,3),int),mode='constant')
        cur=o[:,sl]
        # 고립된 머리카락 점 → 주변 몸 색 평균
        iso=(hm==1)&(cnt<=2)&sil
        for y,x in zip(*np.where(iso)):
            nb=[cur[yy,xx] for yy in range(max(0,y-1),min(54,y+2)) for xx in range(max(0,x-1),min(36,x+2)) if hm[yy,xx]==0 and cur[yy,xx,3]>40]
            if nb: cur[y,x]=np.median(np.array(nb),0)
        # 머리카락에 둘러싸인 몸 점 → 원본 머리카락 색
        hole=(hm==0)&(cnt>=6)&sil; hole[:23]=False
        cur[hole]=fa[hole]
        o[:,sl]=cur
    return o
