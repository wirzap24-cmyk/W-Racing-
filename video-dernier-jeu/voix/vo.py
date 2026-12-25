from gen import *
t=mk('kokoro')
P=[("Il reste un dernier jeu !",.88),("Le dernier jeu du jour, spécial Noël !",.95),("Il y a deux gagnants, et deux cadeaux !",.85),("Le premier remporte un faisceau électrique !",.9),("offert par notre partenaire, Trak Balou !",.9),("Le deuxième remporte un pule personnalisé, spécial Noël !",.9),("À toi de jouer !",.95),("Bonne chance à tous, et joyeux Noël !",.95)]
for i,(x,v) in enumerate(P):
    g=t.generate(x,sid=30,speed=v);y=trim(np.array(g.samples),g.sample_rate);save(f'../voix{i}.wav',y*.9/abs(y).max(),g.sample_rate);print(i,round(len(y)/g.sample_rate,2))
