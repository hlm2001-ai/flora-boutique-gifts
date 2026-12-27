import numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt,fftconvolve
from scipy.io import wavfile
SR=48000; D=870/30; N=round(SR*D); rng=np.random.default_rng(11)
dry=np.zeros((N+SR*6,2)); wet=np.zeros_like(dry)
F=lambda f:f/30.
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def put(x,t,g=1.,pan=0.,rev=.4,pan2=None):
    i=int(max(t,0)*SR); n=len(x); p=np.full(n,pan) if pan2 is None else np.linspace(pan,pan2,n); a=(p+1)*np.pi/4
    s=np.stack([x*np.cos(a),x*np.sin(a)],1)*g; e=min(i+n,len(dry)); dry[i:e]+=s[:e-i]*(1-rev*.5); wet[i:e]+=s[:e-i]*rev
def whoosh(d,lo,hi,peak=.55):
    """air: noise through a moving band, soft both ends"""
    n=int(d*SR); x=rng.standard_normal(n); t=np.linspace(0,1,n); K=9; y=np.zeros(n)
    c=np.geomspace(lo,hi,K); pos=np.where(t<peak,t/peak,1-(t-peak)/(1-peak)); pos=np.sin(pos*np.pi/2)**2*(K-1)
    for k in range(K): y+=bp(x,c[k]*.75,min(c[k]*1.35,20000))*np.exp(-((pos-k)/1.1)**2)
    env=np.where(t<peak,(t/peak)**2.2,np.exp(-(t-peak)/(1-peak)*3.6)*(1-t)**.4); y*=env; return y/np.abs(y).max()
def chime(f,d=2.6,b=1.,soft=1.):
    """small crystal: slightly inharmonic partials, each pair beating very slowly"""
    n=int(d*SR); t=np.arange(n)/SR; y=0
    for r,a,q in((1,1,1.),(2.005,.36,1.6),(2.76,.22*b,2.3),(5.41,.10*b,4.2),(8.9,.035*b,7.)):
        if f*r<17000: y=y+a*(np.sin(2*np.pi*f*r*t+rng.random()*6)+.6*np.sin(2*np.pi*f*r*1.0011*t))*np.exp(-t*q*2.0/d*2.2)
    at=int(.004*soft*SR); y[:at]*=np.linspace(0,1,at)**.7; return 1.5*y/np.abs(y).max()*np.minimum(1,(n-np.arange(n))/(SR*.2))
def tick(f): # stone touching stone
    n=int(.22*SR); t=np.arange(n)/SR; y=sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*q) for r,a,q in((1,1,38),(1.73,.6,55),(2.41,.35,80))); y[:60]*=np.linspace(0,1,60); return 1.7*y/np.abs(y).max()
def jewels(t0,d,cnt,g,p0,p1): # handful of light contacts, like a necklace being lifted
    for u in np.sort(rng.random(cnt)): put(tick(rng.uniform(4200,9000)),t0+u*d,g*rng.uniform(.3,1),p0+(p1-p0)*u,.6)
def cloth(d): # silk: grainy high band with slow hand-like swells
    n=int(d*SR); x=bp(rng.standard_normal(n),1400,7500); m=lp(np.abs(rng.standard_normal(n)),9); m=(m-m.min())/np.ptp(m); t=np.linspace(0,1,n); y=x*(.25+m**2)*np.sin(np.pi*t)**1.2; return y/np.abs(y).max()
def thud(f0,d=.7): n=int(d*SR); t=np.arange(n)/SR; y=np.sin(2*np.pi*(f0*t+9*(1-np.exp(-t*22))/22))*np.exp(-t*7.5); y[:1400]*=np.sin(np.linspace(0,np.pi/2,1400))**2; return y*.40
def riser(d,lo,hi): n=int(d*SR); t=np.linspace(0,1,n); y=whoosh(d,lo,hi,.93)
# ---- effects only: air, silk, a soft touch of felt. No notes, no bells, no music.
def air(f,d,g,p): x=lp(whoosh(d,140,1500,.5),2200); put(x/np.abs(x).max(),F(f)-d*.5,g,p,.5,-p)
def silk(f,d,g,p): x=lp(cloth(d),4200); put(x/np.abs(x).max(),F(f),g,p,.45,-p)
def felt(f,g): put(lp(thud(70,.4),260),F(f),g,0,.25)
silk(2,2.2,.15,-.4); air(16,1.8,.30,-.4); felt(30,.30); air(102,1.6,.42,.3); felt(114,.30)
_F=F; F=lambda f:_F(f+46)
for f,p in((108,.4),(163,-.4)): air(f,1.3,.34,p); silk(f-8,1.0,.09,-p); felt(f+13,.30)
air(202,1.7,.46,-.3); felt(214,.30)
for k in range(4): air(244+48*k,1.2,.28,(-1)**k*.4); silk(238+48*k,.9,.08,(-1)**k*-.3); felt(257+48*k,.26)
air(432,1.7,.44,.3); air(486,2.4,.20,-.5); air(536,2.4,.18,.5)
air(570,1.6,.38,-.3); silk(582,2.0,.15,.3); felt(588,.30)
air(680,1.7,.42,.3); silk(696,1.6,.10,-.3); felt(722,.28)
# ---- hall: smooth stereo tail
n=int(3.4*SR); tt=np.arange(n)/SR; ir=np.stack([hp(lp(rng.standard_normal(n),6800),220) for _ in range(2)],1)*np.exp(-tt*2.1)[:,None]*np.minimum(1,tt/.018)[:,None]; ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,c],ir[:,c])[:len(wet)] for c in(0,1)],1)
rv=rv*.68+rv[:,::-1]*.32
m=(dry+rv*.55)[:N]; m=np.stack([hp(m[:,c],28) for c in(0,1)],1)
fo=np.ones(N); k=int(1.0*SR); fo[-k:]=np.cos(np.linspace(0,np.pi/2,k))**2; m*=fo[:,None]; m/=np.abs(m).max(); m=np.tanh(m*1.5)/np.tanh(1.5)*.8
wavfile.write('mix_raw.wav',SR,(m*2**31*.98).astype(np.int32))
