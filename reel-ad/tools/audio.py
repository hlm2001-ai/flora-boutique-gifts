"""A whisper: a silky, slowly breathing veil and three feather-light harp notes when a piece comes to rest. No beat, no drum, no bell, no hiss."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; FR=1086; D=FR/30; N=int(SR*D); rng=np.random.default_rng(8)
def filt(x,f,k='low',o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
hz=lambda m:440*2**((m-69)/12)
dry=np.zeros((N+SR*7,2)); wet=np.zeros_like(dry)
def put(y,t,g,rev): i=int(max(t,0)*SR); e=min(i+len(y),len(dry)); dry[i:e]+=y[:e-i]*g; wet[i:e]+=y[:e-i]*g*rev
def harp(m,v,pan):
    """fingertip on a soft string: rounded start, short warm tail"""
    f=hz(m); n=int(2.4*SR); t=np.arange(n)/SR; y=sum(a*np.sin(2*np.pi*f*k*t+.4*k)*np.exp(-t*(2.0+1.5*k)) for k,a in((1,1.),(2,.22),(3,.05)))
    at=int(.030*SR); y[:at]*=np.sin(np.linspace(0,np.pi/2,at))**2; y*=np.minimum(1,(2.4-t)/.4); p=(pan+1)*np.pi/4; return np.stack([y*np.cos(p),y*np.sin(p)],1)*v
def veil(ms,d):
    n=int(d*SR); t=np.arange(n)/SR; y=np.zeros((n,2))
    for j,m in enumerate(ms):
        f=hz(m); br=.72+.28*np.sin(2*np.pi*t/(5.3+j)+rng.random()*6)
        for c in(0,1):
            for dt in(-.0021,.0004,.0017): y[:,c]+=br*np.sin(2*np.pi*f*(1+(dt if c else -dt))*t+.0025*f/5*np.sin(2*np.pi*(.17+.03*j)*t+c)+rng.random()*6)/(1+.35*j)
    e=np.clip(np.minimum(t/2.4,(d-t)/2.6),0,1); return y*(np.sin(e*np.pi/2)**2)[:,None]
F=lambda f:f/30
E9=(63,67,70,74); C9=(63,67,70,72); A9=(63,68,70,72); B9=(62,65,70,72)
sc=[(0,116,E9),(82,284,C9),(250,420,A9),(400,602,E9),(568,730,C9),(710,874,A9),(840,964,B9),(930,1086,E9)]
for a,b,c in sc: put(veil(c,F(b-a)+2.2),F(a)-.9,.030,.6)
# where the turntable rests: names, sets, boxes, case, logo
rest=[(10,E9)]+[(116+62*i,C9) for i in range(3)]+[(280+68*i,A9 if i<2 else E9) for i in range(5)]+[(600+58*i,C9 if i<2 else A9) for i in range(5)]+[(886,B9),(972,E9)]
SH=[(0,1,3),(1,2,3),(0,2,3),(1,3,2)]
for i,(f,c) in enumerate(rest):
    for j,x in enumerate(SH[i%4]): put(harp(c[x]+(12 if (i%3==1 and j==2) else 0),(.62,.52,.42)[j]*(.6 if (i%3==1 and j==2) else 1),(-.35,.05,.4)[j]*(-1)**i),F(f)-.30+j*.27+rng.uniform(-.015,.015),.15,1.1)
n=int(4.6*SR); tt=np.arange(n)/SR; ir=np.stack([filt(filt(rng.standard_normal(n),3000),260,'high') for _ in(0,1)],1)*(np.exp(-tt*1.35)*np.minimum(1,tt/.06))[:,None]; ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,c],ir[:,c])[:len(wet)] for c in(0,1)],1); m=(dry*.8+rv*.8)[:N]
m=np.stack([filt(filt(m[:,c],2600),150,'high') for c in(0,1)],1)
k=int(1.2*SR); m[:k]*=(np.sin(np.linspace(0,np.pi/2,k))**2)[:,None]; k=int(2.6*SR); m[-k:]*=(np.cos(np.linspace(0,np.pi/2,k))**2)[:,None]
wavfile.write('raw7.wav',SR,(m*.6/np.abs(m).max()*2**31).astype(np.int32))
