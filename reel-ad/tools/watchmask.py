import cv2,numpy as np,glob
from multiprocessing import Pool
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
X0,X1,Y0,Y1=110,590,372,1024
def go(p):
    im=cv2.imread(p).copy(); im[:425,500:]=0; im[:372]=0; im[945:,560:]=0
    c=im[Y0:Y1,X0:X1]; up=np.clip(cv2.resize(c,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4).astype(np.float32),0,255)
    l=up.max(2)/255; k=ss(.035,.20,cv2.GaussianBlur(l,(0,0),.8))
    b=(l>.27).astype(np.uint8); b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(21,21))); cs,_=cv2.findContours(b,0,1); f=np.zeros_like(b)
    if cs: cv2.drawContours(f,[max(cs,key=cv2.contourArea)],-1,1,-1)
    f=cv2.morphologyEx(cv2.resize(f,None,fx=.25,fy=.25,interpolation=0),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(71,71))); f=cv2.erode(f,cv2.getStructuringElement(2,(11,11))); f=cv2.GaussianBlur(cv2.resize(f.astype(np.float32),l.shape[::-1]),(0,0),4)
    h,w=l.shape; yy,xx=np.mgrid[0:h,0:w]; e=ss(0,40,xx)*ss(0,40,w-1-xx)*ss(0,24,yy)*ss(0,24,h-1-yy)
    a=np.maximum(k,f)*e; col=up/np.maximum(a,.02)[...,None]**(1/2.2)*(e[...,None]**(1/2.2))
    cv2.imwrite('proj/public/seq/w8/'+p[-7:-4]+'.webp',np.dstack([np.clip(col,0,255),a*255]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,97]); return up.mean(),f.mean()
if __name__=='__main__':
    with Pool(4) as q: r=q.map(go,sorted(glob.glob('f/w8/*.png')))
    print([(i+1,round(float(a),1),round(float(b),2)) for i,(a,b) in enumerate(r) if i%10==0]); S=[]
    for i in (30,60,100,160,230):
        x=cv2.imread(f'proj/public/seq/w8/{i:03d}.webp',-1).astype(float);a=x[...,3:]/255;S.append((((x[...,:3]/255)**2.2*a+(np.array([26,6,34.])/255)**2.2*(1-a))**(1/2.2)*255)[:,120:840])
    cv2.imwrite('sheets/wc.jpg',np.hstack(S))
