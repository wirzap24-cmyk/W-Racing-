import sherpa_onnx as s,numpy as np,wave,glob
L=["Il reste un dernier jeu !","Le dernier jeu du jour, spécial Noël !","Deux gagnants.","Deux cadeaux !","Le premier gagne un faisceau électrique...","offert par notre partenaire, Track Balou !","Et le deuxième gagne un pull personnalisé, spécial Noël !","À toi de jouer !","Bonne chance à tous, et joyeux Noël !"]
def save(p,x,r):
    with wave.open(p,'wb')as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(r);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
def trim(x,r):
    e=np.where(np.abs(x)>.012)[0];return x[max(0,e[0]-int(.02*r)):e[-1]+int(.08*r)]
def mk(k):
    if k=='kokoro':
        d='kokoro-multi-lang-v1_0/';m=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=d+'model.onnx',voices=d+'voices.bin',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data',lang='fr',lexicon=d+'lexicon-us-en.txt,'+d+'lexicon-zh.txt'),num_threads=4)
    else:
        d=f'vits-piper-fr_FR-{k}-medium/';m=s.OfflineTtsModelConfig(vits=s.OfflineTtsVitsModelConfig(model=glob.glob(d+'*.onnx')[0],tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data'),num_threads=4)
    return s.OfflineTts(s.OfflineTtsConfig(model=m))
if __name__=='__main__':
    a=s.OfflineRecognizer.from_whisper(encoder='w/small-encoder.int8.onnx',decoder='w/small-decoder.int8.onnx',tokens='w/small-tokens.txt',language='fr',num_threads=4)
    for k,sid in(('kokoro',30),('siwis',0),('upmc',0)):
        t=mk(k)
        for i,x in enumerate(L):
            g=t.generate(x,sid=sid,speed=1.0);r=g.sample_rate;y=trim(np.array(g.samples),r);save(f'{k}{i}.wav',y,r)
            q=a.create_stream();q.accept_waveform(r,np.concatenate([np.zeros(r//3),y,np.zeros(r//2)]).astype(np.float32));a.decode_stream(q)
            f0=np.abs(np.fft.rfft(y));print(k,i,round(len(y)/r,2),q.result.text)
