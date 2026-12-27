"""Soft, warm and sparse. A: felt-muted low notes + hushed pulse. B: the hushed pulse alone. Beat = 28 frames, the pace at which pieces reach the front."""
import numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt,fftconvolve
from scipy.io import wavfile
SR=48000; D=30.; N=int(SR*D); B=28/30; T0=4/30
def filt(x,f,k='low',o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
def felt(m,d=2.6,v=1.,rng=None):
    """a felt-covered hammer on a string, played as quietly as possible"""
    f=440*2**((m-69)/12); n=int(d*SR); t=np.arange(n)/SR; y=np.zeros((n,2))
    for k,a in enumerate((1,.34,.10,.035,.010),1):
        fk=f*k*np.sqrt(1+.00025*k*k); q=(1.25+.55*k)*(f/260)**.45
        for c,dt in((0,-.00035),(1,.00035)):
            y[:,c]+=a*(np.sin(2*np.pi*fk*(1+dt)*t+.3*k)*np.exp(-t*q)*.75+.25*np.sin(2*np.pi*fk*t+.3*k)*np.exp(-t*q*.4))
    at=int(.022*SR); y[:at]*=(np.sin(np.linspace(0,np.pi/2,at))**2)[:,None]; r=int(.5*SR); y[-r:]*=(np.cos(np.linspace(0,np.pi/2,r))**2)[:,None]
    return y*v
def pulse(f0=62,v=1.):
    n=int(.55*SR); t=np.arange(n)/SR; y=np.sin(2*np.pi*(f0*t+.55*(1-np.exp(-t*26))))*np.exp(-t*9); a=int(.014*SR); y[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2; return np.stack([y,y],1)*v
def palm(f0,v,pan):
    """fingertips on a soft skin"""
    n=int(.32*SR); t=np.arange(n)/SR; y=np.sin(2*np.pi*(f0*t+.35*(1-np.exp(-t*40))))*np.exp(-t*19)+.25*np.sin(2*np.pi*f0*1.59*t)*np.exp(-t*30); a=int(.009*SR); y[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2; p=(pan+1)*np.pi/4; return np.stack([y*np.cos(p),y*np.sin(p)],1)*v*1.3
def pad(ms,d,v,rng):
    n=int(d*SR); t=np.arange(n)/SR; y=np.zeros((n,2))
    for m in ms:
        f=440*2**((m-69)/12)
        for c in(0,1):
            for dt in(-.0016,.0011): y[:,c]+=np.sin(2*np.pi*f*(1+dt*(1 if c else -1))*t+rng.random()*6)+.18*np.sin(4*np.pi*f*t+rng.random()*6)
    e=np.minimum(1,t/1.5)*np.minimum(1,(d-t)/1.7); return y*(np.sin(e*np.pi/2)**2)[:,None]*v
def make(name,notes):
    rng=np.random.default_rng(4); dry=np.zeros((N+SR*6,2)); wet=np.zeros_like(dry)
    def put(y,t,g,rev): i=int(max(t,0)*SR); e=min(i+len(y),len(dry)); dry[i:e]+=y[:e-i]*g; wet[i:e]+=y[:e-i]*g*rev
    P=lambda b:T0+b*B
    if notes: # D - Bm - G - A, open warm voicings, nothing above A4
        CH=[(50,57,62,66,69),(47,54,62,66,69),(43,55,59,62,69),(45,57,61,64,69)]
        PT=[(0,0,1.),(1,2,.62),(1.5,3,.50),(2.5,1,.52),(3,4,.44)]; P2=[(0,0,1.),(.5,2,.46),(1,3,.58),(2,1,.56),(2.5,3,.46),(3,2,.50)]
        for bar in range(8):
            c=CH[bar%4]; 
            if bar==7: c=(50,57,62,66,69)
            for b,i,v in ([(0,0,1.),(.5,2,.5),(1,3,.5),(1.5,1,.4)] if bar==7 else (PT if bar%2==0 else P2)):
                h=rng.uniform(-.008,.008); put(felt(c[i],4.2 if i==0 else 3.0,v*rng.uniform(.93,1.05)*(1.0 if i else .9)),P(bar*4+b)+h,.30,.55)
            put(pad([x+(12 if x<50 else 0) for x in c[:4]],4*B+1.9,.016,rng),P(bar*4)-.5,1.,.5)
    pg=.75 if notes else 1.
    for b in range(31):
        put(pulse(62,1. if b%2==0 else .5),P(b),.20*pg,.12)
        if b>=4 and b<29:
            put(palm(196,.55,.28),P(b+.5),.085*pg*(1 if notes else 1.7),.5)
            if b%4==3: put(palm(233,.42,-.3),P(b+.75),.085*pg*(1 if notes else 1.7),.5)
    n=int(3.6*SR); tt=np.arange(n)/SR; ir=np.stack([filt(filt(rng.standard_normal(n),2600),180,'high') for _ in(0,1)],1)*(np.exp(-tt*1.9)*np.minimum(1,tt/.03))[:,None]; ir/=np.sqrt((ir**2).sum(0))
    rv=np.stack([fftconvolve(wet[:,c],ir[:,c])[:len(wet)] for c in(0,1)],1); m=(dry+rv*.7)[:N]
    m=np.stack([filt(filt(m[:,c],3200),34,'high') for c in(0,1)],1); k=int(2.2*SR); m[-k:]*=(np.cos(np.linspace(0,np.pi/2,k))**2)[:,None]; m[:2400]*=np.linspace(0,1,2400)[:,None]; m*=.6/np.abs(m).max()
    wavfile.write(name,SR,(m*2**31*.98).astype(np.int32))
make('rawA.wav',True); make('rawB.wav',False)
