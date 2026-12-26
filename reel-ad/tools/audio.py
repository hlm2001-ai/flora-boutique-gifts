import numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt,fftconvolve
from scipy.io import wavfile
SR=48000; D=28.0; N=int(SR*D); rng=np.random.default_rng(11)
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
# ---- bed: air + very quiet glass pad (D · A · E · F#) that never forms a tune
t=np.arange(N+SR*6)/SR; amb=lp(rng.standard_normal(len(t)),420)*.5+bp(rng.standard_normal(len(t)),2500,6000)*.05; e=np.interp(t,[0,.8,26,28],[0,1,1,0]); dry+=(amb*e*.020)[:,None]*np.array([1,.94])
def pad(fs,a,b,g):
    k=(t>=a)&(t<b); u=t[k]-a; L=b-a; en=np.sin(np.pi*np.clip(u/L,0,1))**.8; y=np.zeros((k.sum(),2))
    for i,f in enumerate(fs):
        for dt,ch in((-.10,0),(.13,1)): y[:,ch]+=(np.sin(2*np.pi*(f+dt)*u+i)+.25*np.sin(2*np.pi*2*(f-dt)*u))*(1+.25*np.sin(2*np.pi*(.11+.03*i)*u+i))
    wet[k]+=y*en[:,None]*g*.6; dry[k]+=y*en[:,None]*g*.4
pad([73.42,146.83,220.0],0,8.2,.016); pad([110,164.81,277.18,329.63],6.6,13.8,.013); pad([98,146.83,246.94,369.99],12.4,20,.013); pad([73.42,185,220,329.63],18.4,24,.015); pad([146.83,220,369.99,440],22.6,28.4,.015)
n_={'D5':587.33,'E5':659.26,'F#5':739.99,'A5':880,'B5':987.77,'D6':1174.66,'E6':1318.5,'F#6':1479.98,'A6':1760,'B6':1975.5,'D7':2349.3,'E7':2637,'F#7':2960,'A7':3520}
def C(nm,f,g,pan=0,d=2.8,b=1.): put(chime(n_[nm],d,b),F(f),g,pan,.75)
# S1 flower-light sweeps in, finds the name
put(thud(46,1.3),.02,.34,0,.3); put(whoosh(1.7,180,2600,.62),0.,.20,-.8,.45,.35); put(cloth(2.4),.2,.045,-.5,.3,.3)
C('D6',26,.10,-.1); C('A6',33,.075,.12); C('F#7',41,.035,.25)
# S2 lift and glide; each name answers the light
put(whoosh(1.5,160,1900,.55),F(96),.17,-.3,.45,.3); C('E6',138,.095,.1); C('B6',146,.05,.25); put(cloth(1.5),F(122),.045,.4,.35,-.3)
put(whoosh(1.2,170,2100,.55),F(154),.15,.35,.45,-.25); C('F#6',182,.095,-.12); C('A6',190,.05,-.25)
# lid opens: catch, hinge air, velvet, bloom
put(tick(1900),F(200),.10,0,.3); put(thud(92,.35),F(200),.20,0,.25)
nh=int(.55*SR); h=bp(rng.standard_normal(nh),300,1300)*np.sin(np.pi*np.linspace(0,1,nh))**2; put(h/np.abs(h).max(),F(201),.060,0,.35)
put(whoosh(1.25,300,7200,.72),F(200),.22,-.15,.5,.15); put(thud(44,1.5),F(222),.36,0,.35)
for k,(nm,g) in enumerate((('D6',.075),('F#6',.07),('A6',.065),('D7',.05),('F#7',.03))): C(nm,222+k*2.6,g,-.5+k*.25,3.2)
# S3
jewels(F(232),1.7,13,.030,-.5,.5); put(whoosh(.95,350,5200,.55),F(276),.19,.7,.4,-.7); C('B6',290,.05,-.2); jewels(F(288),1.4,14,.032,.4,-.4)
put(whoosh(1.0,220,3000,.5),F(326),.13,-.5,.4,.4); C('E7',344,.035,.3); jewels(F(342),1.5,12,.028,-.3,.5); C('A6',362,.045,-.1)
# S4 stage
put(whoosh(1.35,170,5200,.62),F(374),.22,-.4,.5,.4); put(thud(48,1.4),F(398),.32,0,.35); C('A5',400,.09,0,3.6); C('E6',406,.065,.3,3.2); C('A6',412,.05,-.3)
for i,f in enumerate((444,474,504,534)): put(whoosh(1.5,140,1100,.5),F(f-14),.060,-.7,.5,.7)
C('B6',448,.045,.3); C('F#6',478,.05,-.3); C('E7',506,.03,.2); C('D6',530,.055,-.1)
for i in range(11): put(tick(2600+180*(i%2)),F(420)+i*.5,.010,.08,.35)   # the watch, barely there
# S5 breath, then the necklace
put(whoosh(1.9,130,1500,.6),F(548),.17,.3,.5,-.3); put(thud(41,1.8),F(580),.30,0,.4); C('D6',588,.085,-.1,3.6); C('A6',594,.055,.2,3.2); C('F#6',618,.075,.12,3.4); C('D7',625,.04,-.25)
jewels(F(590),2.4,15,.024,-.4,.4); put(cloth(2.2),F(600),.030,-.3,.35,.3)
# S6 ivory
put(whoosh(1.35,260,8200,.70),F(668),.24,-.3,.55,.3); put(thud(55,1.4),F(697),.28,0,.35)
for k,(nm,g) in enumerate((('D5',.09),('A5',.075),('D6',.075),('F#6',.06),('A6',.045),('D7',.03))): C(nm,698+k*3,g,-.4+k*.16,4.)
put(cloth(1.4),F(704),.035,-.2,.3,.2); put(thud(80,.4),F(726),.10,-.4,.3); put(thud(84,.4),F(726+8),.09,.4,.3); put(thud(74,.45),F(718),.13,0,.3)
C('F#6',728,.05,0); put(tick(2400),F(750),.05,0,.4); C('A6',751,.07,0,3.2); C('D7',757,.05,.15,3.4); put(whoosh(1.0,900,7000,.5),F(778),.045,-.4,.5,.4); C('F#7',790,.028,.25,3.)
# ---- hall: smooth stereo tail
n=int(3.4*SR); tt=np.arange(n)/SR; ir=np.stack([hp(lp(rng.standard_normal(n),6800),220) for _ in range(2)],1)*np.exp(-tt*2.1)[:,None]*np.minimum(1,tt/.018)[:,None]; ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,c],ir[:,c])[:len(wet)] for c in(0,1)],1)
rv=rv*.68+rv[:,::-1]*.32
m=(dry+rv*.55)[:N]; m=np.stack([hp(m[:,c],28) for c in(0,1)],1)
fo=np.ones(N); k=int(1.0*SR); fo[-k:]=np.cos(np.linspace(0,np.pi/2,k))**2; m*=fo[:,None]; m/=np.abs(m).max(); m=np.tanh(m*1.5)/np.tanh(1.5)*.8
wavfile.write('mix_raw.wav',SR,(m*2**31*.98).astype(np.int32))
