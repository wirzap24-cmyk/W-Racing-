# WR Racing – Leboncoin Manager

Application mobile privée (iPhone & Android) de WR Racing pour préparer les annonces Leboncoin en quelques secondes, organiser les conversations avec les acheteurs et gérer le catalogue, les clients et les commandes.

> **Important – intégration Leboncoin.** Leboncoin ne propose pas d'API ouverte aux vendeurs et interdit les robots. L'app fonctionne donc en **mode assisté** : elle prépare tout (texte, photos, réponses) et ouvre la bonne page Leboncoin ; la validation finale se fait dans Leboncoin. Aucune connexion simulée, aucun mot de passe Leboncoin demandé. Détails : [`docs/INTEGRATION_LEBONCOIN.md`](docs/INTEGRATION_LEBONCOIN.md).

## Contenu du dépôt

```
mobile/   Application Expo (React Native, TypeScript, Expo Router)
server/   Serveur IA privé (Node, Hono) qui détient la clé d'API Claude
docs/     Étude d'intégration Leboncoin
```

## Fonctionnalités

| Écran | Ce qu'il fait |
|---|---|
| **Accueil** | Annonces en ligne, messages à traiter, ventes du mois, clients intéressés, commandes à préparer, annonces à remonter, dernières conversations. |
| **Nouvelle annonce** | Jusqu'à 10 photos (appareil photo ou galerie), sélection d'une pièce du catalogue, prix, état, catégorie, description, mots-clés, aperçu. **« Générer mon annonce »** : l'IA identifie la pièce (type, marque, modèle, niveau de confiance), rédige titre et description selon un modèle WR Racing, propose une fourchette de prix et des mots-clés. Bouton « Corriger les fautes ». |
| **Publication assistée** | 1) photos enregistrées dans la galerie, 2) ouverture du dépôt Leboncoin, 3) copie du titre / de la description / du prix, 4) « J'ai publié » + lien de l'annonce pour le suivi. Puis : remontée, vendue (décrémente le stock), retirée. |
| **Messages** | Conversations classées (nouveau, en cours, intéressé, négociation, vendu, archivé), messages à traiter, annonce liée, recherche, notes, fiche client. Réponses rapides WR Racing personnalisables. IA : compréhension de la demande, 2 à 3 propositions, reformulation (courtois, court, commercial, ferme sur le prix…), aide à la négociation avec prix plancher confidentiel, résumé de conversation. **Rien n'est envoyé sans validation** : l'app copie la réponse et ouvre la messagerie Leboncoin. Rappels de relance (notifications locales). |
| **Catalogue** | 12 catégories (faisceaux, kits 50cc, cylindres, pistons, vilebrequins, carburateurs, allumages, échappements, pièces électriques, accessoires, préparations moteur, divers). Nom, référence, photos, prix, description, stock, compatibilité. « Créer une annonce » depuis une pièce. |
| **Commandes** | Suivi complet des ventes Leboncoin : **À traiter, En retard, En transit, Terminées, Demandes, Annulées, Clients**, recherche par pièce / client / n° de suivi. Indicateurs : colis à expédier, retards, colis en transit, ventes et CA du mois, argent payé en attente de confirmation. |
| **Fiche commande** | Parcours guidé **Paiement → Préparation → Envoi → Terminée** (ou **Remise** en main propre) avec un bouton « prochaine étape ». Mode de vente (envoi Leboncoin, main propre, envoi hors Leboncoin), statut du paiement, **date limite d'envoi** (retards signalés, rappel local le jour J), liste de préparation du colis, transporteur + **numéro de suivi** (collage, page de suivi), frais de port et net, messages types pour l'acheteur (remerciement, colis expédié, confirmer réception, rendez-vous, petit retard) copiés + messagerie Leboncoin ouverte, historique horodaté, récapitulatif copiable, litige / annulation. Création depuis une annonce (« Vendue »), une conversation (« Créer la commande ») ou une fiche client. Le stock se décrémente à l'expédition et se **réintègre en cas d'annulation ou de suppression**. |
| **Réglages** | Intégration Leboncoin (ce qui est possible), délai d'envoi par défaut des commandes, réponses rapides, modèles de description, serveur IA, verrouillage Face ID / Touch ID, effacement des données. |

## Sécurité

- **Aucun identifiant Leboncoin** n'est demandé ni stocké. « Dissocier » oublie le lien de la page vendeur.
- **Base de données chiffrée** sur le téléphone (SQLite + SQLCipher). La clé, aléatoire, est stockée dans le trousseau sécurisé (Keychain / Keystore) et ne quitte pas l'appareil.
- **Clé d'API IA uniquement sur le serveur.** L'app ne détient qu'un jeton d'accès au serveur WR Racing, dans le trousseau sécurisé.
- Serveur : authentification par jeton, limitation de débit, taille de requête limitée, validation stricte des entrées, en-têtes de sécurité, **aucune donnée stockée ni journalisée**.
- Les données clients ne sont envoyées à l'IA **que lorsque l'utilisateur appuie sur un bouton IA**. Les messages des acheteurs sont traités comme des données (protection contre les instructions cachées).
- Verrouillage biométrique optionnel (à l'ouverture et après 1 minute en arrière-plan). Sauvegarde Android désactivée.
- Aucun message n'est jamais envoyé automatiquement.

## Démarrage

### 1. Serveur IA

```bash
cd server
cp .env.example .env          # renseigner ANTHROPIC_API_KEY et APP_TOKEN (openssl rand -hex 32)
npm install
npm run dev                   # http://localhost:8787
npm test                      # tests (authentification, validation, limites)
```

**Mise en ligne la plus simple : Render** (fichier `render.yaml` fourni, aucune commande à taper) → guide pas à pas : [`docs/SERVEUR_IA.md`](docs/SERVEUR_IA.md).

Autre option : `docker build -t wr-racing-ai server/` puis déployer derrière HTTPS (Render, Fly.io, Railway, VPS…) avec les variables `ANTHROPIC_API_KEY` et `APP_TOKEN`. Le modèle utilisé par défaut est Claude Opus 5.5 (`AI_MODEL` pour changer), avec repli automatique côté serveur si une requête est refusée.

### 2. Application mobile

```bash
cd mobile
npm install
npx expo run:ios        # ou : npx expo run:android  (build de développement local)
# ou dans le cloud, sans Xcode :
npx eas-cli@latest build --profile development --platform ios
```

L'app utilise SQLCipher et des modules natifs : elle nécessite un **build de développement** (Expo Go ne suffit pas pour le chiffrement). Ensuite, dans l'app : **Réglages → Assistant IA**, saisir l'adresse HTTPS du serveur et le jeton `APP_TOKEN`, puis « Tester ».

Distribution privée à l'équipe WR Racing : `eas build --profile preview` (Android APK / iOS ad hoc) ou TestFlight (`eas build --profile production` + `eas submit`).

### Logo

Le logo affiché est provisoire. Pour mettre le logo officiel : remplacer `mobile/assets/logo.png` (PNG carré 1024×1024, fond transparent) ainsi que `icon.png`, `splash-icon.png` et `android-icon-*.png`.

## Vérifications effectuées

- `mobile` : `npx tsc --noEmit` sans erreur ; bundle iOS (`expo export`) généré ; parcours testé dans un navigateur (création d'une pièce → annonce depuis le catalogue → modèle appliqué → aperçu → brouillon → déclaration de publication → conversation liée → classement → tableau de bord à jour).
- `server` : `tsc` sans erreur ; 6 tests passent (jeton obligatoire, requêtes invalides refusées sans appel IA, taille limite, routes inconnues).
- Commandes testées dans un navigateur : création (nouvel acheteur créé automatiquement) → paiement reçu → message de remerciement → préparation cochée → colis prêt → expédition Colissimo avec n° de suivi → message « colis expédié » → onglet « En transit » et statistiques à jour.
- Non testé ici : appels IA réels (aucune clé API dans l'environnement de développement), build natif sur iPhone/Android (photos, Face ID, galerie, notifications, chiffrement SQLCipher).
