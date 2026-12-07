# Mettre en ligne le serveur IA WR Racing (Render)

Durée : environ 15 minutes. Aucune ligne de commande nécessaire.

## 1. Créer la clé Anthropic (Claude)
1. Aller sur https://platform.claude.com et créer un compte (ou se connecter).
2. **Billing** : ajouter un moyen de paiement et un petit crédit (ex. 10 €). Une génération d'annonce coûte de l'ordre de quelques centimes.
3. **API Keys → Create Key**, nommée par ex. `wr-racing-serveur`. Copier la clé (`sk-ant-…`) : elle n'est affichée qu'une fois.
4. Conseillé : dans **Limits**, fixer une limite de dépense mensuelle.

Ne jamais envoyer cette clé par message ni la mettre dans l'application.

## 2. Déployer sur Render
1. Créer un compte sur https://render.com avec **« Sign in with GitHub »**, et autoriser l'accès au dépôt `W-Racing-`.
2. Menu **New + → Blueprint**, choisir le dépôt `W-Racing-` et la branche du projet.
3. Render lit le fichier `render.yaml` et propose le service **wr-racing-ia** :
   - `ANTHROPIC_API_KEY` : coller la clé de l'étape 1.
   - `APP_TOKEN` : rien à faire, Render le génère.
4. **Apply** et attendre le statut **Live** (2 à 4 minutes).

Offre : `starter` (payante, toujours allumée) est configurée par défaut. Pour tester gratuitement, choisir `free` : le serveur s'endort après 15 minutes d'inactivité et le premier appel suivant peut prendre environ 1 minute.

## 3. Récupérer l'adresse et le jeton
- **Adresse** : en haut de la page du service, du type `https://wr-racing-ia.onrender.com`.
  Vérification : ouvrir `https://…onrender.com/health` dans un navigateur → `{"ok":true}`.
- **Jeton** : onglet **Environment** → `APP_TOKEN` → afficher / copier.

## 4. Dans l'application
Accueil → ⚙️ **Réglages** → **Assistant IA** : coller l'adresse et le jeton → **Enregistrer** → « Serveur IA connecté ».
Puis faire un essai réel avec **Nouvelle annonce → photo → Générer mon annonce**.

## En cas de problème
| Symptôme | Cause probable |
|---|---|
| Déploiement en échec | Consulter l'onglet **Logs** de Render |
| « Jeton refusé » dans l'app | `APP_TOKEN` mal recopié |
| « Serveur IA mal configuré » | `ANTHROPIC_API_KEY` absente ou invalide (modifier dans **Environment**, le service redémarre seul) |
| « Service IA saturé » | Limite ou crédit Anthropic atteint |
