import cv2,numpy as np,glob,os
from multiprocessing import Pool
os.makedirs('proj/public/seq/watchc',exist_ok=True)
def go(p):
    im=cv2.imread(p); l=im.max(2)
    k=np.clip((l/255.-.03)/.19,0,1); k=k*k*(3-2*k)
    b=(l>70).astype(np.uint8); b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(17,17)))
    cs,_=cv2.findContours(b,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); f=np.zeros_like(b); cv2.drawContours(f,[max(cs,key=cv2.contourArea)],-1,1,-1)
    f=cv2.morphologyEx(f,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(281,281)))  # drops the strap, keeps case+dial
    f=cv2.erode(f,cv2.getStructuringElement(2,(61,61))).astype(np.float32); f=cv2.GaussianBlur(f,(0,0),2)
    a=np.maximum(k,f); cv2.imwrite(p.replace('/watch/','/watchc/').replace('.jpg','.webp'),np.dstack([im,(a*255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,96]); return f.mean()
if __name__=='__main__':
    with Pool(4) as q: r=q.map(go,sorted(glob.glob('proj/public/seq/watch/*.jpg')))
    print(min(r),max(r)); S=[]
    for i in (0,60,120,187):
        x=cv2.imread('proj/public/seq/watchc/%03d.webp'%i,-1).astype(float);a=x[...,3:]/255;S.append(cv2.resize(x[...,:3]*a+np.array([79,19,91])*(1-a),None,fx=.55,fy=.55))
    cv2.imwrite('sheets/wc.png',np.hstack(S))
