# Bande-son : voix off féminine (synthèse Kokoro, voix ff_siwis) + bruitages, sans musique.
import numpy as np,wave,sys
SR=44100;D=26.4;b=.4;N=int(SR*D);rg=np.random.default_rng(3)
mix=np.zeros((N,2));duck=np.zeros((N,2))
f=lambda n:440*2**((n-69)/12)
def put(bus,t,s,g,pan=0):
    i=int(t*SR);s=s[:max(0,N-i)];bus[i:i+len(s),0]+=s*g*(1-max(0,pan));bus[i:i+len(s),1]+=s*g*(1+min(0,pan))
T=lambda d:np.arange(int(SR*d))/SR
def lp(x,fc):
    X=np.fft.rfft(x,2*len(x));q=np.fft.rfftfreq(2*len(x),1/SR);return np.fft.irfft(X/(1+(q/fc)**4),2*len(x))[:len(x)]
hp=lambda x,fc:x-lp(x,fc)
nz=lambda d:rg.standard_normal(int(SR*d))
t=T(.32);kick=np.tanh(2.2*np.sin(2*np.pi*np.cumsum(48+130*np.exp(-t*32))/SR)*np.exp(-t*9))
t=T(.25);clap=hp(nz(.25),1200)*np.exp(-t*20)*.55+np.sin(2*np.pi*190*t)*np.exp(-t*30)*.4
t=T(.06);hat=hp(nz(.06),7000)*np.exp(-t*70)
t=T(.16);jing=hp(nz(.16),6000)*np.exp(-t*28)*.5+sum(np.sin(2*np.pi*q*t) for q in(5200,6350,7900))*np.exp(-t*26)*.12
def bell(n,d=1.3):
    t=T(d);w=f(n);return(np.sin(2*np.pi*w*t)+.5*np.sin(4*np.pi*w*t)*np.exp(-t*3)+.3*np.sin(2*np.pi*w*3.01*t)*np.exp(-t*6))*np.exp(-t*3.6)*np.minimum(1,t*400)
def saw(n,d,fc,det=.006):
    t=T(d);w=f(n);s=sum(2*((w*(1+k*det)*t+k*.31)%1)-1 for k in(-1,0,1))/3;return lp(s,fc)*np.minimum(1,t*200)*np.minimum(1,(d-t)*60)
def boom(tc,g=.9):
    t=T(1.1);put(mix,tc,np.sin(2*np.pi*np.cumsum(38+70*np.exp(-t*14))/SR)*np.exp(-t*3.6)+hp(nz(1.1),2500)*np.exp(-t*5)*.22,g)
def whoosh(tc,g=.55):
    d=.7;x=nz(d);n=len(x);e=np.sin(np.linspace(0,np.pi,n))**2;m=np.linspace(0,1,n);put(mix,tc-.38,(lp(x,900)*(1-m)*2+hp(x,1500)*m*.6)*e,g)
# --- feux de départ : 5 bips + moteur 2 temps qui monte
for i in range(5):
    t=T(.2);put(mix,i*.4,(np.sin(2*np.pi*740*t)+.3*np.sin(2*np.pi*1480*t))*np.minimum(1,t*300)*np.exp(-t*7),.34);put(mix,i*.4,kick,.55)
t=T(3.2);r=np.where(t<2,55+12*np.sin(t*2*np.pi*1.25)**2,55+190*((t-2)/1.2).clip(0)**1.4);ph=np.cumsum(r)/SR
eng=np.tanh(3*((2*(ph%1)-1)+.6*np.sin(4*np.pi*ph+1))*(1+.3*lp(nz(3.2),300)*4));eng=lp(eng,2600)*np.interp(t,[0,.3,2,3.05,3.2],[0,.12,.16,.6,0]);put(mix,0,eng,.55)
for h in(3.2,11.2,21.6):boom(h,.75)

for w in(6.4,8.8,12.8,16.8,21.6):whoosh(w)
# allumage du phare
t=T(.35);put(mix,11.2,np.sign(np.sin(2*np.pi*100*t))*np.exp(-t*12)*hp(nz(.35),2000),.3)
# --- voix off : (fichier, début en secondes) ; les bruitages baissent dessous
import os
V=np.zeros(N);d=os.path.dirname(os.path.abspath(__file__))
for i,t0 in enumerate([.1,3.55,6.6,9.1,13.25,17.1,22.0,23.35]):
    w=wave.open(f'{d}/voix/{i}.wav');x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768;j=int(t0*SR);V[j:j+len(x)]+=x;print(i,t0,'->',round(t0+len(x)/SR,2))
env=np.convolve(np.abs(V)>.01,np.ones(int(SR*.18))/int(SR*.18),'same').clip(0,1)
mix*=(.42*(1-.82*env))[:,None]
mix+=V[:,None]*1.0
mix=np.tanh(mix*1.1);mix/=abs(mix).max()/.93
L=int(SR*.5);mix[-L:]*=np.linspace(1,0,L)[:,None]
with wave.open(sys.argv[1],'wb')as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
