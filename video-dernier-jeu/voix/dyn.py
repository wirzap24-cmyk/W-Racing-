import sys,pyworld as pw
from gen import *
def punch(x,r,wide=1.45,up=1.07):
    """intonation élargie autour de la médiane + voix légèrement plus haute"""
    x=x.astype(np.float64);f,t=pw.harvest(x,r,f0_floor=90,f0_ceil=450);sp=pw.cheaptrick(x,f,t,r);ap=pw.d4c(x,f,t,r)
    v=f>0;m=np.exp(np.median(np.log(f[v])));g=f.copy();g[v]=np.clip(m*up*(f[v]/m)**wide,120,430)
    y=pw.synthesize(g,sp,ap,r);return y,(np.percentile(f[v],[10,50,90]).round(),np.percentile(g[v],[10,50,90]).round())
if __name__=='__main__':
    a=s.OfflineRecognizer.from_whisper(encoder='w/small-encoder.int8.onnx',decoder='w/small-decoder.int8.onnx',tokens='w/small-tokens.txt',language='fr',num_threads=2)
    t=mk('kokoro')
    G=[["Il reste un dernier jeu !"],["Le tout dernier jeu du jour ! Spécial Noël !","Le dernier jeu du jour, spécial Noël !"],["Deux gagnants, deux cadeaux !"],["Le premier remporte un faisceau électrique !"],["Et il est offert par notre partenaire, Trak Balou !","C'est offert par notre partenaire, Trak Balou !","Un cadeau de notre partenaire, Trak Balou !"],["Et le deuxième, un pule de Noël personnalisé !","Le deuxième remporte un pule de Noël personnalisé !"],["Alors, à toi de jouer !"],["Bonne chance, et joyeux Noël !"]]
    k,n=int(sys.argv[1]),int(sys.argv[2]);J=[(i,j,x,v) for i,g in enumerate(G) for j,x in enumerate(g) for v in(1.05,1.18)]
    for i,j,x,v in J[k::n]:
        z=t.generate(x,sid=30,speed=v);r=z.sample_rate;y,F=punch(trim(np.array(z.samples),r),r);y=y*.9/abs(y).max();save(f'p{i}{j}_{v}.wav',y,r)
        q=a.create_stream();q.accept_waveform(r,np.concatenate([np.zeros(r//3),y,np.zeros(r//2)]).astype(np.float32));a.decode_stream(q);print('>>',i,j,v,round(len(y)/r,2),q.result.text,'|',*F)
