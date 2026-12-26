# Vidéos d'annonce 2027

Trois propositions verticales (1080×1920, 30 i/s) : A = Rupteur, B = Lumière, C = Le Fil.
Les MP4 ne sont pas versionnés (trop lourds) ; pour les régénérer depuis `source/` :

```bash
python3 audio.py                 # A.wav, B.wav, C.wav (numpy, scipy)
node render.js f A               # images dans frA/ (playwright)
ffmpeg -framerate 30 -i frA/%04d.jpg -i A.wav -af loudnorm=I=-14:TP=-1.5 \
  -c:v libx264 -crf 21 -pix_fmt yuv420p -c:a aac -movflags +faststart -shortest rupteur.mp4
```

Textes, durées et animations : fonctions `vA`, `vB`, `vC` de `source/v.html`.
