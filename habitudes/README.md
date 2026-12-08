# Élan – suivi d'habitudes

Application mobile (iPhone & Android, Expo) de suivi d'habitudes et de coaching, inspirée du fonctionnement de Lift / Coach.me : on choisit des habitudes, on les coche chaque jour, on fait grandir ses séries et on se laisse guider par des programmes.

## Fonctionnalités

| Écran | Ce qu'il fait |
|---|---|
| **Aujourd'hui** | Anneau de progression du jour, habitudes à faire avec bouton de validation (vibration + animation), série en cours, points de la semaine. Les habitudes non prévues ce jour-là sont regroupées à part. |
| **Nouvelle habitude** | Nom, motivation (« Pourquoi ? »), 14 idées populaires en un geste, fréquence (tous les jours, certains jours, X fois par semaine), couleur, icône, rappel à l'heure choisie. |
| **Fiche habitude** | Série en cours, meilleure série, nombre de validations, taux de réussite sur 30 jours, calendrier mensuel (touchez un jour passé pour le valider / l'annuler), journal de notes, étape du programme, archiver / supprimer. |
| **Programmes** | 6 programmes guidés avec une consigne par jour : méditation (7 j), lever plus tôt (14 j), 30 jours de pompes, journal de gratitude (7 j), reprise de la lecture (21 j), hydratation (10 j). |
| **Progrès** | Validations de la semaine, journées parfaites, plus longue série, carte de régularité sur 17 semaines, réussite par habitude. |
| **Réglages** | Ordre des habitudes, archives, export JSON, effacement complet. |

Les paliers de série (3, 7, 14, 21, 30, 66, 100 jours…) déclenchent une petite célébration.

## Données

Pas de compte, pas de serveur : tout est stocké sur le téléphone (SQLite). Les rappels sont des notifications locales.

## Démarrage

```bash
cd habitudes
npm install
npm test               # tests de la logique (séries, fréquences, taux)
npx tsc --noEmit       # vérification des types
npx expo start         # puis i (iOS), a (Android) ou w (navigateur)
```

Les rappels nécessitent un téléphone (pas disponibles dans le navigateur). Pour une installation durable : `npx eas-cli@latest build --profile preview --platform ios|android`.
