import sys; sys.path.insert(0,'/tmp/claude-0/s/464699714264/scratchpad/tools')
from stab import *
from multiprocessing import Pool
P='/tmp/claude-0/s/464699714264/scratchpad/'
B={'filigree':(7,75,72,79,(55,215,300,535),3,78),'leaf':(7,75,72,79,(310,215,545,540),3,78),'triple':(7,2,1,7,(325,275,545,585),3,78),
'bow':(6,227,222,232,(170,470,500,980),3,78),'wrap':(6,299,294,302,(225,480,525,955),3,78),
'shahd':(5,122,118,126,(165,575,560,960),3,95),'aisha':(7,75,71,80,(0,605,260,880),3,78),'hawra':(7,2,1,7,(315,675,560,915),3,78),'shahdtop':(7,75,71,80,(255,635,515,910),3,78),'wijdan':(5,122,118,126,(210,360,490,600),3,95)}
def run(k):
    v,ref,a,b,c,s,t=B[k]; x0,y0,x1,y1=c; poly=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    T=track(v,ref,list(range(a,b+1)),poly)
    m=np.stack([warp(v,i,H,c,s) for i,H in T.items()]).mean(0)
    base=warp(v,ref,np.eye(3),c,s)
    gr=cv2.GaussianBlur(m,(0,0),2).max(2); d=(gr<t).astype(np.uint8)
    d=cv2.morphologyEx(d,cv2.MORPH_OPEN,np.ones((9,9)))
    n,l,st,ce=cv2.connectedComponentsWithStats(d); h,w=d.shape
    j=l[int(h*.62),int(w*.5)] or 1+np.argmax(st[1:,4]); d=(l==j).astype(np.uint8)
    cs,_=cv2.findContours(d,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c0=max(cs,key=cv2.contourArea)
    f=np.zeros((h,w),np.uint8); cv2.drawContours(f,[c0],-1,255,-1)
    f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((61,61))); f=cv2.morphologyEx(f,cv2.MORPH_OPEN,np.ones((41,41)))
    c0=max(cv2.findContours(f,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)
    ap=cv2.approxPolyDP(c0,9,True)[:,0]
    im=sharp(m,1.0,2.0); cv2.imwrite(P+f'sheets/sr_{k}.png',im.astype(np.uint8))
    vis=im.astype(np.uint8).copy(); vis[f==0]=(255,0,255); cv2.polylines(vis,[ap],True,(0,255,0),2)
    cv2.imwrite(P+f'sheets/m_{k}.png',vis); return k,len(T),ap.tolist()
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.map(run,B): print(r)
    ims=[cv2.imread(P+f'sheets/m_{k}.png') for k in B]
    cv2.imwrite(P+'sheets/m.png',np.hstack([cv2.resize(i,None,fx=700/i.shape[0],fy=700/i.shape[0]) for i in ims]))
