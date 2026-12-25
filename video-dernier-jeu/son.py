# Bande-son : voix off féminine (synthèse Kokoro, voix ff_siwis) + souffles de transition et moteur. Aucune musique.
import numpy as np,wave,sys,os
SR=44100;D=21.12;N=int(SR*D);rg=np.random.default_rng(3);fx=np.zeros(N);V=np.zeros(N)
T=lambda d:np.arange(int(SR*d))/SR
def lp(x,fc):
    X=np.fft.rfft(x,2*len(x));q=np.fft.rfftfreq(2*len(x),1/SR);return np.fft.irfft(X/(1+(q/fc)**4),2*len(x))[:len(x)]
hp=lambda x,fc:x-lp(x,fc)
nz=lambda d:rg.standard_normal(int(SR*d))
def put(b,t,s,g):
    i=int(t*SR);s=s[:N-i];b[i:i+len(s)]+=s*g
# montée moteur pendant les feux, coupée net au départ
t=T(2.56);r=np.where(t<1.6,60+14*np.sin(t*2*np.pi*1.5)**2,60+210*((t-1.6)/.96).clip(0)**1.4);ph=np.cumsum(r)/SR
e=np.tanh(3*((2*(ph%1)-1)+.6*np.sin(4*np.pi*ph+1))*(1+lp(nz(2.56),300)));put(fx,0,lp(e,2600)*np.interp(t,[0,.2,1.5,2.4,2.56],[0,.1,.14,.6,0]),.3)
for w in(5.12,7.04,10.24,13.44,17.28):
    x=nz(.5);n=len(x);m=np.linspace(0,1,n);put(fx,w-.28,(lp(x,900)*(1-m)*2+hp(x,1500)*m*.6)*np.sin(np.pi*m)**2,.2)
t=T(.3);put(fx,8.96,np.sign(np.sin(2*np.pi*100*t))*np.exp(-t*14)*hp(nz(.3),2000),.1)
d=os.path.dirname(os.path.abspath(__file__))
for i,t0 in enumerate([.08,2.66,5.3,7.2,10.5,13.6,17.6,18.95]):
    w=wave.open(f'{d}/voix/{i}.wav');x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768;put(V,t0,x,1);print(i,t0,'->',round(t0+len(x)/SR,2))
k=int(SR*.15);env=np.convolve(np.abs(V)>.01,np.ones(k)/k,'same').clip(0,1)
m=V+fx*(1-.75*env);m=np.tanh(m*1.15);m/=abs(m).max()/.93;m[-int(SR*.3):]*=np.linspace(1,0,int(SR*.3))
with wave.open(sys.argv[1],'wb')as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.stack([m,m],1)*32767).astype('<i2').tobytes())
