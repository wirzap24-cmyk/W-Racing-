import numpy as np, wave, sys
SR=44100; D=float(sys.argv[2]) if len(sys.argv)>2 else 18.0; bpm=150; b=60/bpm
N=lambda n: 440*2**((n-69)/12)
E,F,G,A,B,C,D5=76,77,79,81,83,72+12,74
C5,D5_=72,74
mel=[(E,1),(E,1),(E,2),(E,1),(E,1),(E,2),(E,1),(G,1),(C5,1.5),(D5_,.5),(E,4),
     (F,1),(F,1),(F,1.5),(F,.5),(F,1),(E,1),(E,1),(E,.5),(E,.5),(E,1),(D5_,1),(D5_,1),(E,1),(D5_,2),(G,2),
     (E,1),(E,1),(E,2),(E,1),(E,1),(E,2),(E,1),(G,1),(C5,1.5),(D5_,.5),(E,4),
     (F,1),(F,1),(F,1.5),(F,.5),(F,1),(E,1),(E,1),(E,.5),(E,.5),(G,1),(G,1),(F,1),(D5_,1),(C5,4)]
out=np.zeros(int(SR*(D+1)))
def add(t0,f,dur,amp,kind):
    n=int(SR*dur); t=np.arange(n)/SR; i=int(t0*SR)
    if kind=='bell':
        s=(np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*2*f*t)+.25*np.sin(2*np.pi*3.01*f*t))*np.exp(-t*3.5)
    else:
        s=np.sin(2*np.pi*f*t)*np.exp(-t*2.5)
    s*=np.minimum(1,t*200)
    j=min(len(out),i+n); out[i:j]+=amp*s[:j-i]
t=0.3
for n,l in mel:
    if t>D-1: break
    add(t,N(n),l*b+0.8,.28,'bell'); t+=l*b
# basse
bass=[48,48,53,55]; k=0; t=0.3
while t<D-1.2: add(t,N(bass[(k//2)%4]),2*b,.35,'bass'); t+=2*b; k+=1
# grelots
rng=np.random.default_rng(1); t=0.3
while t<D-1:
    n=int(SR*.12); s=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*40)
    s=np.diff(s,prepend=0); i=int(t*SR); out[i:i+n]+=.06*s; t+=b/2

# --- bruitages motion design ---
WIPES=[3.5,5.1,10.7,18.5]; HITS=[0.42,3.9,7.3,11.1,14.3,15.6,18.7,19.1,19.5,21.1]
def whoosh(tc):
    n=int(SR*.8); x=rng.standard_normal(n); env=np.sin(np.linspace(0,np.pi,n))**2
    # filtre passe-bas glissant simple
    y=np.zeros(n); a=0.0; cut=np.concatenate([np.linspace(.02,.35,n//2),np.linspace(.35,.03,n-n//2)])
    for k in range(n): a+=cut[k]*(x[k]-a); y[k]=a
    i=int((tc-.4)*SR); j=min(len(out),i+n); out[max(0,i):j]+=.9*(y*env)[max(0,-i):j-i]
def hit(tc):
    n=int(SR*.5); tt=np.arange(n)/SR; f=55+90*np.exp(-tt*25)
    s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*7)+.3*rng.standard_normal(n)*np.exp(-tt*40)
    i=int(tc*SR); j=min(len(out),i+n); out[i:j]+=.55*s[:j-i]
for w in WIPES: whoosh(w)
for h in HITS: hit(h)
out=out[:int(SR*D)]
fade=np.ones_like(out); L=int(SR*1.5); fade[-L:]=np.linspace(1,0,L); fade[:int(SR*.2)]=np.linspace(0,1,int(SR*.2))
out*=fade; out/=np.abs(out).max()*1.15
st=np.stack([out,out],1)
with wave.open(sys.argv[1],'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype('<i2').tobytes())
