import cv2,numpy as np
rim=lambda p,w:p+[(x-w,y) for x,y in p[::-1]]
ADD={'leafs':[[(700,900),(718,900),(735,1000),(750,1050),(765,1100),(785,1150),(797,1185),(783,1300),(781,1402),(764,1408),(690,1200),(680,1000)]],
'drop':[rim([(728,299),(750,320),(760,340),(771,363),(779,387),(784,410),(788,450),(786,500),(780,550),(768,600),(746,700),(714,800),(693,900),(682,1000),(685,1100),(702,1200),(708,1223)],45)],
'vee':[rim([(825,600),(816,650),(804,700),(783,750),(760,800),(738,850),(716,900),(698,950),(686,1000),(682,1050),(682,1100),(688,1150),(696,1200),(705,1250)],40)],
'royal':[[(640,1280),(800,1280),(790,1420),(662,1420)],[(800,1000),(905,1000),(905,1235),(820,1240)]],
'three':[[(690,1200),(740,1200),(800,1230),(808,1440),(790,1452),(690,1450)]]}
DEL={'leafs':[[(722,860),(722,900),(738,1000),(753,1050),(768,1100),(788,1150),(800,1180),(803,1150),(803,1095),(812,1060),(818,1000),(838,900),(845,860)],[(870,600),(1000,600),(1000,675),(960,677),(925,680),(900,692),(870,692)]],
'drop':[[(621,1290),(617,1400),(612,1480),(590,1530),(720,1540),(720,1290)],[(732,296),(753,320),(763,340),(774,363),(782,387),(787,410),(791,450),(789,500),(783,550),(771,600),(749,700),(730,760),(850,760),(850,296)],[(640,1264),(716,1246),(716,1300),(640,1300)]],
'vee':[[(305,745),(322,750),(350,800),(372,850),(388,900),(390,950),(382,1000),(369,1050),(358,1090),(349,1000),(331,900),(311,800)]]}
def m(P,s):
    k=np.zeros(s,np.uint8); [cv2.fillPoly(k,[np.array(p)],255,cv2.LINE_AA) for p in P]; return cv2.GaussianBlur(k,(0,0),1).astype(float)/255
for n in 'daisy lace vee drop leafs three royal'.split():
    a=cv2.imread(f'../cut/out/{n}_a.png',0)/255.; a=np.maximum(a*(1-m(DEL.get(n,[]),a.shape)),m(ADD.get(n,[]),a.shape)); im=cv2.imread(f'../cut/in/{n}.png')
    b=(a>.5).astype(np.uint8); c,l,s,_=cv2.connectedComponentsWithStats(b)
    for j in range(1,c):
        if s[j,4]<2500: a[cv2.dilate((l==j).astype(np.uint8),np.ones((5,5)))>0]=0
    ys,xs=np.where(a>.4); x0,x1,y0,y1=max(0,xs.min()-4),xs.max()+5,max(0,ys.min()-4),ys.max()+5
    # edge pixels keep the stand's own colour, not the old wall's: bleed interior colour outward
    solid=(a>.9).astype(np.uint8); col=im.astype(np.float32)*solid[...,None]; w=solid.astype(np.float32); cb=cv2.GaussianBlur(col,(0,0),2.2); wb=cv2.GaussianBlur(w,(0,0),2.2)[...,None]; bl=np.where(wb>1e-3,cb/np.maximum(wb,1e-3),im); out=np.where(solid[...,None]>0,im,bl)
    q=(a>.9); print(n,'solid pixels identical to the photo:',bool((np.round(out[q])==im[q]).all()))
    r=np.dstack([out,a*255]).clip(0,255).astype(np.uint8)[y0:y1,x0:x1]; cv2.imwrite(f'../proj/public/img/set_{n}.png',r); print(f"{n}: [{r.shape[1]}, {r.shape[0]}],")
b=cv2.imread('../cut/in/bridal.png'); a=cv2.imread('../cut/out/bridal_a.png',-1); a=a[...,3]; print(b.shape,a.shape)
a=np.clip((a/255.-.35)/.5,0,1); f=cv2.morphologyEx((a>.05).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)); cs,_=cv2.findContours(f,0,1); f=np.zeros_like(f); cv2.drawContours(f,[max(cs,key=cv2.contourArea)],-1,1,-1); f=cv2.erode(f,np.ones((31,31),np.uint8)); f[930:]=np.maximum(f[930:],0); a=np.maximum(a,cv2.GaussianBlur(f.astype(float),(0,0),2)); ys,xs=np.where(a>.4); r=np.dstack([b,a*255]).astype(np.uint8)[ys.min():ys.max()+1,xs.min():xs.max()+1]; cv2.imwrite('../proj/public/img/set_bridal.png',r); print('bridal',r.shape)
S=[]
for n in 'daisy lace vee drop leafs three royal bridal'.split():
    r=cv2.imread(f'../proj/public/img/set_{n}.png',-1).astype(float); A=r[...,3:]/255; o=r[...,:3]*A+np.array([79,19,91.])*(1-A); k=min(640/o.shape[1],840/o.shape[0]); o=cv2.resize(o,None,fx=k,fy=k,interpolation=3); c=np.zeros((848,640,3))+[79,19,91]; c[-o.shape[0]:,:o.shape[1]]=o; S.append(c)
cv2.imwrite('../sheets/cut.jpg',np.vstack([np.hstack(S[:4]),np.hstack(S[4:])]).astype(np.uint8))
