from make import *
W={'ruoxi':dict(bra=(60,125,110),pant=(60,125,110),hairmax=34),
   'seoha':dict(bra=(236,236,240),pant=(236,236,240),hairmax=25),
   'odile':dict(bra=(150,125,205),pant=(150,125,205),hairmax=40,hair_vmin=.45),
   'clara':dict(bra=(48,42,54),pant=(48,42,54),hairmax=44,hair_vmin=.38,hue=(.68,.97,.12,.34))}
def all_w():
    return {k:(compose_clara(c) if k=='clara' else build(k+'@light',c,'under')) for k,c in W.items()}
if __name__=='__main__':
    R=all_w(); m=np.concatenate(list(R.values()),0); im=Image.fromarray(m.astype(np.uint8))
    bg=Image.new('RGBA',im.size,(90,140,90,255));bg.alpha_composite(im);bg.resize((im.width*3,im.height*3),Image.NEAREST).save('/tmp/u1.png')
