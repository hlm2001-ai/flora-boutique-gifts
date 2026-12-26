import sys; sys.path.insert(0,'/tmp/claude-0/s/464699714264/scratchpad/tools')
from stab import *
from multiprocessing import Pool
import os
P='/tmp/claude-0/s/464699714264/scratchpad/'; O=P+'proj/public/'
def lum(im): return cv2.GaussianBlur(im.max(2),(0,0),1.0)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def feather(shape,px):
    h,w=shape; x=np.minimum(np.arange(w),np.arange(w)[::-1])/px; y=np.minimum(np.arange(h),np.arange(h)[::-1])/px
    return ss(0,1,np.minimum.outer(y,x))[...,None]
def out(name,n,im): os.makedirs(O+'seq/'+name,exist_ok=True); cv2.imwrite(O+f'seq/{name}/{n:03d}.jpg',np.clip(im,0,255).astype(np.uint8),[1,93])
def key(im,lo,hi):
    a=ss(lo,hi,lum(im))[...,None]; return im*a
# necklace, stabilised
def neck(a):
    n,i,H=a; s=2.4; c=(165,525,695,1145); im=sharp(warp(3,i,H,c,s),.7,2.0)
    pg=((np.float32([(175,560),(330,548),(345,585),(480,585),(480,555),(610,585),(665,740),(672,880),(640,990),(540,1105),(450,1138),(360,1110),(240,1010),(180,880)])-[165,525])*s)
    m=np.zeros(im.shape[:2],np.uint8); cv2.fillPoly(m,[np.int32(pg)],255); m=cv2.GaussianBlur(cv2.dilate(m,np.ones((25,25))),(0,0),6)[...,None]/255.
    out('neck',n,key(np.clip((im-22)*1.12,0,255),14,52)*m)
def leafm(a): # iridescent macro
    n,i=a; im=rd(3,i)[405:1005].astype(np.float32); im=cv2.resize(im,None,fx=2.2,fy=2.2,interpolation=cv2.INTER_LANCZOS4)
    out('macro',n,key(sharp(np.clip((im-20)*1.12,0,255),.7,2),12,48)*feather(im.shape[:2],90))
def bust(a):
    n,i=a; im=rd(2,i); m=np.zeros(im.shape[:2],np.uint8)
    m[308:364,616:676]=255; m[372:408,508:676]=255
    im=cv2.inpaint(im,m,9,cv2.INPAINT_TELEA)
    bl=cv2.GaussianBlur(im,(0,0),7).astype(np.float32); mm=cv2.GaussianBlur(cv2.dilate(m,np.ones((9,9))),(0,0),4)[...,None]/255.
    im=im*(1-mm)+bl*mm
    im=im[90:1165].astype(np.float32); d=cv2.bilateralFilter(im.astype(np.uint8),9,16,9).astype(np.float32)
    w=ss(60,130,cv2.dilate(lum(im),np.ones((5,5))))[...,None]; d=cv2.GaussianBlur(d,(0,0),2.2)*(1-w)+im*w
    im=cv2.resize(d,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_LANCZOS4); out('bust',n,sharp(im,.6,1.8)*feather(im.shape[:2],110))
def fan(a):
    n,i,H=a; c=(0,300,720,1180); s=2.0; im=sharp(warp(1,i,H,c,s),.6,1.9)
    m=np.zeros(im.shape[:2],np.uint8); pg=np.float32([(-40,300),(290,340),(345,368),(560,520),(712,640),(712,690),(690,720),(205,1140),(-40,860)])-[0,300]
    cv2.fillPoly(m,[np.int32(pg*s)],255); m=cv2.GaussianBlur(cv2.erode(m,np.ones((9,9))),(0,0),5)[...,None]/255.
    x=np.arange(im.shape[1]); lf=ss(4,130,x)[None,:,None]
    out('fan',n,key(np.clip((im-14)*1.1,0,255),16,48)*m*lf)
def watch(a):
    n,i=a; c=(165,385,585,1012); s=2.0; im=sharp(warp(4,i,np.eye(3),c,s),.7,1.8)
    m=np.ones(im.shape[:2],np.float32); m[:int(30*s),int((515-165)*s):]=0; m[int((955-385)*s):,int((560-165)*s):]=0; m=cv2.GaussianBlur(m,(0,0),4)[...,None]
    w0=i
    if 190<=i<=262:
        k=(lum(im)>40).astype(np.uint8); nn,lb,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(k,np.ones((5,5))))
        for j in range(1,nn):
            if ce[j][0]<(385-165)*s and ce[j][1]>(670-385)*s and st[j,4]<9000: m[cv2.dilate((lb==j).astype(np.uint8),np.ones((15,15)))>0]=0
    out('watch',n,key(np.clip((im-24)*1.1,0,255),6,30)*feather(im.shape[:2],16)*m)
POLY={'filigree':[(62,57),(608,38),(681,360),(686,500),(656,914),(164,914),(138,871),(213,464),(43,176)],
'leaf':[(62,38),(653,40),(654,165),(590,408),(578,460),(567,938),(42,912),(35,859),(78,455),(50,165)],
'triple':[(48,39),(606,40),(588,180),(530,425),(531,500),(529,890),(30,866),(30,805),(56,418),(42,165)],
'bow':[(217,177),(956,196),(966,355),(916,720),(942,1400),(940,1449),(192,1386),(168,1320),(274,688),(187,322)],
'wrap':[(77,46),(815,34),(828,180),(824,675),(860,1310),(860,1389),(44,1336),(18,1240),(154,655),(40,165)]}
def box(k):
    im=cv2.imread(P+f'sheets/fz_{k}.png'); h,w=im.shape[:2]; m=np.zeros((h*4,w*4),np.uint8)
    cv2.fillPoly(m,[np.int32(np.float32(POLY[k])*4)],255); m=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA)
    m=cv2.GaussianBlur(cv2.erode(m,np.ones((5,5))),(0,0),1.3)
    # pull colour outward from inside so no marble bleeds into the edge
    ins=cv2.erode(m,np.ones((9,9)))>250; im2=im.copy(); bad=((m>0)&~ins).astype(np.uint8)*255; im2=cv2.inpaint(im2,((~ins)&(cv2.dilate(m,np.ones((9,9)))>0)).astype(np.uint8)*255,5,cv2.INPAINT_TELEA)
    lm=im.max(2); im2[lm*1.0<78]=np.where(ins[lm<78][:,None],im[lm<78],im2[lm<78])
    x,y,ww,hh=cv2.boundingRect(np.int32(POLY[k])); q=14; x0,y0=max(0,x-q),max(0,y-q)
    r=np.dstack([im2,m]); r=np.pad(r,((20,20),(20,20),(0,0))); x0+=20;y0+=20
    r=r[y0-0:y+20+hh+q,x0-0:x+20+ww+q]; cv2.imwrite(O+f'img/{k}.png',r); return k,r.shape
LID={'shahd':('shahdtop',[(95,38),(726,75),(743,766),(28,708)]),'hawra':('hawra',[(30,35),(617,28),(695,669),(44,672)]),'aisha':('aisha',[(135,47),(711,88),(612,752),(-6,676)]),'wijdan':('wijdan',[(75,67),(712,40),(785,506),(10,514)]),'shahdbig':('shahd',[(112,62),(950,50),(1098,893),(3,905)])}
def lid(k):
    f,q=LID[k]; im=cv2.imread(P+f'sheets/sr_{f}.png'); N=1024
    H=cv2.getPerspectiveTransform(np.float32(q),np.float32([(0,0),(N,0),(N,N),(0,N)])); r=cv2.warpPerspective(im,H,(N,N),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(O+f'img/lid_{k}.png',r)
def front(_):
    im=cv2.imread(P+'sheets/sr_shahd.png'); H=cv2.getPerspectiveTransform(np.float32([(8,912),(1092,900),(1050,1078),(76,1078)]),np.float32([(0,0),(1024,0),(1024,348),(0,348)]))
    cv2.imwrite(O+'img/front.png',cv2.warpPerspective(im,H,(1024,348),flags=cv2.INTER_CUBIC))
if __name__=='__main__':
    T=np.load(P+'sheets/neckT.npy',allow_pickle=True).item()
    TF={} if 'watch' in sys.argv else track(1,260,list(range(212,264)),[(0,360),(330,350),(700,640),(700,730),(205,1130),(0,900)]); print(len(TF))
    
    with Pool(4) as p:
        js=[p.map_async(watch,list(enumerate(range(60,248))))] if 'watch' in sys.argv else [p.map_async(neck,[(n,i,T[i]) for n,i in enumerate(range(170,214))]),p.map_async(leafm,list(enumerate(range(1,56)))),p.map_async(bust,list(enumerate(range(614,700)))),
        p.map_async(fan,[(n,i,TF[i]) for n,i in enumerate(range(212,264))]),p.map_async(watch,list(enumerate(range(60,248)))),p.map_async(box,POLY),p.map_async(lid,LID),p.map_async(front,[0])]
        for j in js: r=j.get()
