import numpy as np,wave
from scipy.signal import butter,sosfilt,fftconvolve
S=48000;rg=np.random.default_rng(7)
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=S,output='sos'),x)
def lp(x,a,o=2):return sosfilt(butter(o,a,'low',fs=S,output='sos'),x)
def hp(x,a,o=2):return sosfilt(butter(o,a,'high',fs=S,output='sos'),x)
def add(m,x,t,g=1):
    i=int(t*S);n=min(len(x),len(m)-i)
    if n>0:m[i:i+n]+=x[:n]*g
tt=lambda d:np.arange(int(d*S))/S
ns=lambda d:rg.standard_normal(int(d*S))
def rev(m,d=1.6,g=.2,br=5000):
    ir=ns(d)*np.exp(-tt(d)*5/d);ir=hp(lp(ir,br),180);ir/=np.sqrt((ir**2).sum());return m+g*fftconvolve(m,ir)[:len(m)]
def boom(d=1.8,f0=130,f1=38):
    t=tt(d);f=f1+(f0-f1)*np.exp(-t*18);x=np.sin(2*np.pi*np.cumsum(f)/S)*np.exp(-t*2.6);x=np.tanh(2.2*x)
    c=bp(ns(d),200,5000)*np.exp(-t*16)*.6;return x+c
def kick(d=.35):
    t=tt(d);f=48+130*np.exp(-t*38);return np.tanh(2*np.sin(2*np.pi*np.cumsum(f)/S)*np.exp(-t*11))
def whoosh(d,up=True):
    t=tt(d);k=t/d;x=ns(d);y=np.zeros_like(x);
    for a,b,c in((200,700,.2),(700,2000,.5),(2000,7000,.8)):y+=bp(x,a,b)*np.exp(-((k-c)/.28)**2)
    e=k**2.2 if up else np.sin(np.pi*k)**1.5;return y*e
def click(f=2400,d=.09):
    t=tt(d);return (np.sin(2*np.pi*f*t)*np.exp(-t*130)+np.sin(2*np.pi*f*.37*t)*np.exp(-t*70)*.8+hp(ns(d),2500)*np.exp(-t*260)*.9)
def relay():
    m=np.zeros(int(.2*S));add(m,click(1900),0);add(m,click(2700),.034,.6);return m
def zap(d=.35):
    t=tt(d);b=np.sign(np.sin(2*np.pi*100*t))*.4;n=hp(ns(d),1800)*(rg.random(int(d*200)+1)>.45).repeat(S//200+1)[:len(t)];return (n+bp(b*1.,300,4000)*.8)*np.exp(-t*8)
def hum(d,f=100):
    t=tt(d);x=sum(np.sin(2*np.pi*f*k*t+k)/k**1.1 for k in(1,2,3,4,6,8));return x*np.minimum(1,t*30)*np.minimum(1,(d-t)*30)*.3
def snare(d=.22):
    t=tt(d);return bp(ns(d),900,8000)*np.exp(-t*22)+np.sin(2*np.pi*190*t)*np.exp(-t*30)*.6
def hat():return hp(ns(.05),7000)*np.exp(-tt(.05)*80)
def bass(f,d):
    t=tt(d);x=sum(np.sin(2*np.pi*f*k*t)/k for k in range(1,12));return np.tanh(lp(x,420)*1.4)*np.minimum(1,t*200)*np.minimum(1,(d-t)*60)
def engine(T,rpm,gate):
    n=int(T*S);t=np.arange(n)/S;r=rpm(t)
    r=r*(1+.012*lp(rg.standard_normal(n),12)*60)
    f=np.maximum(r,.01)*1000/60       # 2 temps : une explosion par tour
    ph=np.cumsum(f)/S;fr=ph%1
    cyc=np.floor(ph).astype(int);amp=(.75+.5*rg.random(cyc.max()+2))[cyc]
    p=np.exp(-fr*9)*amp-.12
    x=p+.35*np.sin(2*np.pi*ph)+.25*np.sin(4*np.pi*ph)+.12*np.sin(2*np.pi*ph*3.02)
    x+=.35*rg.standard_normal(n)*np.exp(-fr*5)
    y=lp(x,350)*.9+bp(x,350,900)*1.5+bp(x,900,2600)*1.2*(.3+r/13)+bp(x,2600,6500)*.55*(r/13)
    y=np.tanh(1.7*y);g=lp(gate(t).astype(float),60);return y*g*(.38+.62*(r/13)**.8)
def save(m,name,T):
    m=m[:int(T*S)];m=hp(m,28);m=np.tanh(m*1.15/np.percentile(np.abs(m),99.7)*.8);m/=np.abs(m).max();m*=.89;f=int(.35*S);m[-f:]*=np.linspace(1,0,f)
    d=int(.011*S);st=np.stack([m,np.r_[np.zeros(d),m[:-d]]*.25+m*.75],1)
    w=wave.open(name,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(S);w.writeframes((st*32767).astype('<i2').tobytes());w.close()
# A
T=14;m=np.zeros(T*S)
P=[(1.25,0),(1.3,.8),(1.45,3.2),(1.8,1.6),(2.55,1.6),(3.7,10),(3.75,10),(4.35,5),(5.2,10.8),(5.85,5.6),(6.6,11.6),(7.25,6),(8.7,13),(9.7,13),(14,13)]
def rpm(t):
    r=np.interp(t,*zip(*P));k=(t>1.8)&(t<2.55);return np.where(k,1.6+.12*np.sin(t*40),r)
def gate(t):
    g=(t>1.28)&(t<9.7);cut=(t>8.7)&((t*11)%1>.52);return g&~cut
e=engine(T,rpm,gate);m+=rev(e,.7,.25,3500)*.8
add(m,relay(),.5,1);add(m,whoosh(.7,False),.55,.12);s=tt(.32);add(m,np.tanh(3*bp(ns(.32),200,1500))*(.5+.5*np.sign(np.sin(2*np.pi*13*s)))*.4,.98)
for a in(3.7,5.2,6.6):add(m,boom(.9),a,.9);add(m,snare(),a,.6)
add(m,whoosh(1.4),7.3,.35)
h=np.zeros(T*S);add(h,boom(2.6,150,34),10.15,1.5);add(h,snare(.4),10.15,.7);add(h,kick(),10.6,.8);add(h,whoosh(.4),11.5,.3);add(h,boom(1.8),11.9,1.1)
for i,f in enumerate((55,55,65.4,49)):add(h,bass(f,.42),10.6+i*.44+(0 if i<3 else 0),.35)
add(h,bass(55,1.6),12.35,.3);m+=rev(h,2.2,.35);save(m,'A.wav',T)
# B
T=15.5;m=np.zeros(int(T*S))
d=tt(T);add(m,lp(ns(T),160)*.35,0,.35)
add(m,relay(),1.55,1.3)
for a,b,f in((2,4,100),(4.1,6,120),(6.1,8.2,90),(8.3,9.64,110)):add(m,relay(),a,1.5);add(m,zap(.3),a,.4);add(m,hum(b-a,f),a+.02,.28);add(m,boom(1.2,90,42),a,.55)
for j in range(6):add(m,click(1200+260*j),4.1+j*.13,.9);add(m,np.sin(2*np.pi*(220*2**(j*2/12*1.0))*tt(.5))*np.exp(-tt(.5)*7),4.1+j*.13,.3)
add(m,boom(1.4,120,40),6.95,1);add(m,zap(.3),6.95,.5);add(m,boom(),8.3,1)
for a in(9.1,9.28,9.46,9.64):add(m,snare(),a,.8);add(m,kick(),a,1);add(m,relay(),a,1)
add(m,whoosh(1.9),8.2,.55)
add(m,boom(2.6,150,33),10.6,1.6);add(m,zap(.4),10.6,.5)
for k,c in enumerate((55,82.4,110,164.8,220)):x=tt(2.3);add(m,sum(np.sin(2*np.pi*c*z*x+k) for z in(1,1.004,2.003))*np.minimum(1,x*3)*np.exp(-x*.9),10.6,.16)
add(m,relay(),13.05,1.4);add(m,boom(2.2),13.05,1.3)
for k,c in enumerate((55,110,130.8,164.8)):x=tt(2.3);add(m,np.sin(2*np.pi*c*x)*np.exp(-x*1.2)*np.minimum(1,x*20),13.05,.2)
save(rev(m,2.4,.3),'B.wav',T)
# C : beat 120 bpm, une station = 4 temps
T=15;m=np.zeros(T*S);b=.5
nt=[55,55,65.4,55,73.4,55,82.4,49]
for i in range(1,22):
    t=i*b
    if t>=10.9:break
    if t<8.5 or t>=8.99:
        add(m,kick(),t,1 if t>=2.5 else .7)
        if t>=2.5:
            if i%2==0:add(m,snare(),t,.55)
            for q in(0,.25):add(m,hat(),t+q,.45);
            add(m,hat(),t+.375,.2)
            add(m,bass(nt[i%8],.2),t,.42);add(m,bass(nt[i%8]*(2 if i%3==0 else 1),.14),t+.25,.34)
        else:add(m,hat(),t+.25,.4)
for a in(2.5,4.5,6.5):add(m,relay(),a,1.6);add(m,zap(.35),a,.6);add(m,whoosh(.5),a-.5,.4)
add(m,whoosh(1.2,False),7.9,.5);add(m,whoosh(1.7),9.2,.5)
add(m,relay(),10.95,2);add(m,zap(.7),10.97,.9);add(m,boom(2.2,150,36),10.95,1.5)
add(m,whoosh(.4),12.15,.35);add(m,boom(1.8),12.5,1.1);add(m,snare(.3),12.5,.5)
for i,q in enumerate((0,.5,.75,1.0,1.5)):add(m,kick(),12.5+q,.7);add(m,bass((55,55,65.4,73.4,55)[i],.3 if i<4 else .8),12.5+q,.4)
save(rev(m,1.1,.15),'C.wav',T)
