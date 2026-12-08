from art4 import *
from art3 import subtle_ht
import os
OUT='/home/claude/watin/frontend/assets/characters'
def art(src,mode,W,H,seed,crop=None,radii=(30,16,9,5)):
    ph=brush_paint(tone(load_photo(src,W,H,crop=crop),mode),radii=radii,seed=seed)
    return subtle_ht(ph,seed=seed)
def save(a,p,q=86):
    Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(p,quality=q,optimize=True,progressive=True)
# portraits (no frame, no text) 4:5
for k,seed in [('shaheen',11),('hurr',21)]:
    a=art(f'{k}_src.png',k,1108,1408,seed)
    save(a,f'{OUT}/{k}-art.jpg')
    # posters with the calligraphy panels (same layout the user approved)
    from art import panel, paste
    ink='#1b2a57' if k=='shaheen' else '#5a1428'
    lay=(150,92,50,430,60) if k=='shaheen' else (250,84,70,560,-30)
    nm,tg=('txt/m0.png','txt/m1.png') if k=='shaheen' else ('txt/m2.png','txt/m3.png')
    p1=panel(nm,lay[0],pad=(36,14),seed=seed,ink=ink); p2=panel(tg,lay[1],pad=(26,12),seed=seed+1,ink=ink)
    b=a.copy(); x,y=lay[2],1408-lay[3]
    paste(b,p1[0],p1[1],x,y); paste(b,p2[0],p2[1],x+lay[4],y+p1[1].shape[0]-8)
    save(b,f'{OUT}/{k}-poster.jpg')
# circular avatars
S=480
for k,crop,seed in [('shaheen',(45,35,305,295),41),('hurr',(30,0,330,300),42)]:
    a=art(f'{k}_src.png',k,S,S,seed,crop=crop,radii=(18,10,6,3))
    yy,xx=np.mgrid[0:S,0:S]; d=np.hypot(xx-S/2+.5,yy-S/2+.5)
    al=np.clip(S/2-d,0,1)
    Image.fromarray(np.dstack([a*255,al*255]).astype('uint8'),'RGBA').save(f'{OUT}/{k}-avatar.png',optimize=True)
