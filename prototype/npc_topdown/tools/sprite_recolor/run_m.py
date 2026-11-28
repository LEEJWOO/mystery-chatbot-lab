from make import *
r=row('varun'); f=frame(r,1); h,s,v=hsv(f); m=(f[...,3]>200)&(v>.3)&(v<.8)&(s>.15)&(s<.65)&((h<.1)|(h>.95)); m[:12]=False; m[21:]=False
DARK=ramp_from(f[m][:,:3])
M={'varun':dict(tee=(55,60,95),pants=(60,65,95),shorts_to=43,pant=(62,58,66),skin=DARK,half=5,hairmax=23),
   'justin':dict(face_skin=1,skin_smax=.3,tee=(125,40,45),pants=(55,65,95),pant=(78,58,52),half=5,hairmax=26),
   'freddie':dict(face_skin=1,tee=(236,230,224),pants=(42,38,46),pant=(55,50,60),half=5,hairmax=24),
   'killian':dict(face_skin=1,tee=(230,220,188),pants=(95,70,55),pant=(140,138,140),half=5,hairmax=27),
   'karim':dict(face_skin=1,tee=(78,75,78),pants=(36,33,39),pant=(42,40,44),half=5,hairmax=24)}
def all_m():
    L={k+'@light':build(k,c,'light') for k,c in M.items()}
    U={k+'@under':build(k,c,'under') for k,c in M.items()}
    return L,U
if __name__=='__main__':
    L,U=all_m(); rows=[]
    for k in M: rows+= [row(k), L[k+'@light'], U[k+'@under']]
    m=np.concatenate(rows,0); im=Image.fromarray(m.astype(np.uint8))
    bg=Image.new('RGBA',im.size,(90,140,90,255));bg.alpha_composite(im);bg.resize((im.width*2,im.height*2),Image.NEAREST).save('/tmp/m1.png')
