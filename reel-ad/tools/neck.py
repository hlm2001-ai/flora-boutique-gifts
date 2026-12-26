import sys; sys.path.insert(0,'/tmp/claude-0/s/464699714264/scratchpad/tools')
from stab import *
poly=[(180,545),(660,545),(680,900),(560,1110),(440,1130),(300,1080),(190,900)]
T=track(3,205,list(range(170,312)),poly)
ok=[]
for i in sorted(T):
    q=cv2.perspectiveTransform(np.float32(poly)[None],np.linalg.inv(T[i]))[0]
    if q[:,0].min()>0 and q[:,0].max()<720 and q[:,1].max()<1275 and q[:,1].min()>405: ok.append(i)
print(sorted(T)[0],sorted(T)[-1],ok)
np.save('sheets/neckT.npy',T,allow_pickle=True)
s=2
fr=[warp(3,i,T[i],(170,530,690,1140),s) for i in ok[::max(1,len(ok)//4)][:4]]
cv2.imwrite('sheets/n.png',np.hstack(fr).clip(0,255).astype(np.uint8))
