import sys; sys.path.insert(0,'/tmp/claude-0/s/464699714264/scratchpad/tools')
from boxes import *
HY={'filigree':455,'leaf':405,'triple':400,'bow':690,'wrap':650}
def f(k):
    v,ref,a,b,c,s,t=B[k]; m=cv2.imread(P+f'sheets/sr_{k}.png').astype(np.float32)
    r=warp(v,ref,np.eye(3),c,s); r=cv2.bilateralFilter(np.clip(r,0,255).astype(np.uint8),9,14,7).astype(np.float32); r=sharp(r,.8,2)
    y=np.arange(m.shape[0]); w=np.clip((y-HY[k]-10)/40,0,1)[:,None,None]
    im=(m*w+r*(1-w)).astype(np.uint8); cv2.imwrite(P+f'sheets/fz_{k}.png',im); return k
if __name__=='__main__':
    with Pool(4) as p: p.map(f,HY)
    o=[]
    for k in HY:
        i=cv2.imread(P+f'sheets/fz_{k}.png'); i=np.clip(i.astype(float)*1.0,0,255).astype(np.uint8)
        for x in range(0,i.shape[1],100): cv2.line(i,(x,0),(x,i.shape[0]),(0,255,255) if x%500==0 else (0,120,0),1)
        for y in range(0,i.shape[0],100): cv2.line(i,(0,y),(i.shape[1],y),(0,255,255) if y%500==0 else (0,120,0),1)
        c=np.zeros((1530,i.shape[1]+20,3),np.uint8); c[:i.shape[0],:i.shape[1]]=i; o.append(c)
    cv2.imwrite(P+'sheets/h1.png',np.hstack(o[3:])); cv2.imwrite(P+'sheets/h2.png',np.hstack(o[:3])[:980])
