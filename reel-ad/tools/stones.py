"""find real stones in each product photo (small, white, high-contrast, surrounded by other stones) -> glint positions"""
import cv2,numpy as np,json
K=['set_daisy','set_lace','set_vee','set_drop','set_leafs','set_three','set_royal','set_bridal','wrap','filigree','bow','leaf','triple']
out={};S=[]
for k in K:
    r=cv2.imread(f'public/img/{k}.png',-1); a=r[...,3] if r.shape[2]==4 else np.full(r.shape[:2],255,np.uint8); b=r[...,:3].astype(np.float32); b[a<250]=0
    v=b.max(2); s=(v-b.min(2))/np.maximum(v,1); g=cv2.GaussianBlur(v,(0,0),1.2)
    th=g-cv2.morphologyEx(g,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(15,15)))
    tex=cv2.GaussianBlur(np.abs(v-cv2.GaussianBlur(v,(0,0),3)),(0,0),9)
    # keep clear of the cut-out rim (stand edges catch light too)
    inn=cv2.erode((a>250).astype(np.uint8),np.ones((3,3)),iterations=6)
    q=g/255*np.clip(th/60,0,1)*np.clip((tex-9)/14,0,1)*(s<.24)*inn
    warm=cv2.GaussianBlur(v*(b[...,2]-b[...,0]),(0,0),7)/(cv2.GaussianBlur(v,(0,0),7)+1); h,w=q.shape
    if k!='set_bridal': q*=np.clip((14-warm)/8,0,1) if k.startswith('set') else 1
    else: # stones are neutral on cream velvet: only inside the pieces themselves
        reg=np.zeros((h,w),np.float32)
        for x0,x1,y0,y1 in((.39,.78,.63,.835),(.15,.25,.61,.69),(.38,.47,.855,.93)): reg[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]=1
        q=np.clip(g/190,0,1)*np.clip(th/28,0,1)*np.clip((tex-7)/8,0,1)*np.clip((34-(b[...,2]-b[...,0]))/16,0,1)*reg
    pts=[]; q=q.copy(); h,w=q.shape; R=int(w*.026)
    for _ in range(70):
        _,m,_,(x,y)=cv2.minMaxLoc(q)
        if m<.30: break
        pts.append([round(x/w,4),round(1-y/h,4),round(float(m),2)]); cv2.circle(q,(x,y),R,0,-1)
    out[k]=pts; o=b.astype(np.uint8).copy()
    for x,y,m in pts: cv2.circle(o,(int(x*w),int((1-y)*h)),9,(60,60,255),3)
    S.append(cv2.resize(o,(int(w*620/h),620),interpolation=3))
open('src/stones.json','w').write(json.dumps(out)); print({k:len(v) for k,v in out.items()})
A=np.hstack(S[:7]); B=np.hstack(S[7:]); W=max(A.shape[1],B.shape[1]); p=lambda i:np.pad(i,((0,0),(0,W-i.shape[1]),(0,0))); cv2.imwrite('../sheets/z.jpg',np.vstack([p(A),p(B)]))
