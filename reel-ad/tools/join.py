import json,cv2,numpy as np,sys
M=json.load(open('../cut/t/m.json')); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rd(p,s): t=cv2.imread(p,-1); t=t[...,3] if t.ndim==3 else t; return cv2.resize(t,s).astype(np.float32)/255
for n in 'daisy lace vee drop leafs three fringe royal'.split():
    im=cv2.imread(f'../cut/in/{n}.png'); H,W=im.shape[:2]; w=rd(f'../cut/w_{n}.png',(W,H)); T=[]
    for i in range(4):
        x0,y0,x1,y1,a,b,c,d=M[f'{n}{i}']; g=np.zeros((H,W),np.float32); g[y0:y1,x0:x1]=rd(f'../cut/t/{n}{i}_a.png',(x1-x0,y1-y0)); k=np.zeros_like(g); k[max(0,b-8):d+8,max(0,a-8):c+8]=1; T.append(g*k)
    small=np.maximum.reduce([ss(.25,.7,t) for t in T[1:]]); big=ss(.45,.85,w)
    # leftover wall between the stands: grey, flat, and doubted by the close-up matte
    hsv=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),2),cv2.COLOR_BGR2HSV).astype(np.float32); g=cv2.cvtColor(im,6).astype(np.float32); sd=np.sqrt(np.maximum(cv2.GaussianBlur(g*g,(0,0),5)-cv2.GaussianBlur(g,(0,0),5)**2,0))
    wall=((hsv[...,1]<42)&(hsv[...,2]>62)&(sd<13)&(T[0]<.6)&(np.maximum.reduce(T[1:])<.6)).astype(np.uint8)
    wall=cv2.morphologyEx(wall,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); c,l,s,_=cv2.connectedComponentsWithStats(wall); 
    for j in range(1,c):
        if s[j,4]<900: wall[l==j]=0
    wall=cv2.GaussianBlur(cv2.dilate(wall,np.ones((5,5),np.uint8)).astype(np.float32),(0,0),1.2)
    A=np.maximum(big*(1-wall),small); b=(A>.5).astype(np.uint8); c,l,s,_=cv2.connectedComponentsWithStats(b)   # drop stray islands
    for j in range(1,c):
        if s[j,4]<2500: A[cv2.dilate((l==j).astype(np.uint8),np.ones((5,5)))>0]=0
    inv=(A<.5).astype(np.uint8); c,l,s,_=cv2.connectedComponentsWithStats(inv)
    for j in range(1,c):
        if s[j,4]<500: A[cv2.dilate((l==j).astype(np.uint8),np.ones((5,5)))>0]=1
    A=np.clip(A,0,1); cv2.imwrite(f'../cut/out/{n}_a.png',(A*255).astype(np.uint8))
