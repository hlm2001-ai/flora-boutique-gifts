import cv2,numpy as np,sys
F='/tmp/claude-0/s/464699714264/scratchpad/f'
def rd(v,i): return cv2.imread(f'{F}/v{v}/{i:04d}.png')
def g(im): return cv2.createCLAHE(3,(8,8)).apply(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY))
def track(v,ref,frames,poly,model='h'):
    """homography img->ref for each frame, chaining optical flow outward from ref on points inside poly"""
    R=g(rd(v,ref)); m=np.zeros_like(R); cv2.fillPoly(m,[np.int32(poly)],255)
    p0=cv2.goodFeaturesToTrack(R,900,0.004,5,mask=m)
    out={ref:np.eye(3)}
    for seq in ([i for i in range(ref+1,max(frames)+1)],[i for i in range(ref-1,min(frames)-1,-1)]):
        prev,pp,rr=R,p0.copy(),p0.copy()
        for i in seq:
            c=g(rd(v,i)); q,st,_=cv2.calcOpticalFlowPyrLK(prev,c,pp,None,winSize=(25,25),maxLevel=4)
            b,sb,_=cv2.calcOpticalFlowPyrLK(c,prev,q,None,winSize=(25,25),maxLevel=4)
            ok=(st[:,0]==1)&(np.abs(b-pp).max((1,2))<1.0)
            q,rr2=q[ok],rr[ok]
            if len(q)<25: break
            H,_=cv2.findHomography(q,rr2,cv2.RANSAC,2.0)
            if H is None: break
            out[i]=H
            # reseed points from the reference so drift never accumulates
            pp=cv2.perspectiveTransform(p0,np.linalg.inv(H)).astype(np.float32); rr=p0.copy()
            h,w=c.shape; ins=((pp[:,0,0]>6)&(pp[:,0,0]<w-6)&(pp[:,0,1]>6)&(pp[:,0,1]<h-6)); pp,rr=pp[ins],rr[ins]
            # measure directly ref->cur to kill drift
            q2,st2,_=cv2.calcOpticalFlowPyrLK(R,c,rr,pp.copy(),winSize=(21,21),maxLevel=1,flags=cv2.OPTFLOW_USE_INITIAL_FLOW)
            o2=(st2[:,0]==1)&(np.abs(q2-pp).max((1,2))<4)
            if o2.sum()>40:
                H2,_=cv2.findHomography(q2[o2],rr[o2],cv2.RANSAC,1.2)
                if H2 is not None: out[i]=H2; pp=cv2.perspectiveTransform(rr,np.linalg.inv(H2)).astype(np.float32)
            prev=c
            if len(pp)<25: break
    return {k:x for k,x in out.items() if k in frames}
def warp(v,i,H,crop,s,border=0):
    x0,y0,x1,y1=crop; A=np.array([[s,0,-x0*s],[0,s,-y0*s],[0,0,1.]])
    return cv2.warpPerspective(rd(v,i).astype(np.float32),A@H,(int((x1-x0)*s),int((y1-y0)*s)),flags=cv2.INTER_LANCZOS4,borderValue=(border,)*3)
def sharp(im,a=.8,r=1.6): return np.clip(im+a*(im-cv2.GaussianBlur(im,(0,0),r)),0,255)
