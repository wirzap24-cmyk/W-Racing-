# MAÉ BEAUTY — Boutique en ligne (Odoo 18)

Boutique e-commerce haut de gamme pour produits d'onglerie, construite sur **Odoo 18 Community** (gratuit, open source)
avec un module sur mesure : `website_mae_beauty`.

## 1. Architecture retenue

| Besoin | Solution |
|---|---|
| Site, catalogue, panier, commande, compte client, commande invité | Odoo eCommerce (`website_sale`), éprouvé sur des milliers de boutiques |
| Stock, « épuisé », numéros de suivi | Odoo Inventaire (`website_sale_stock`) |
| Paiement sécurisé | **Stripe** (`payment_stripe`) : la carte est saisie chez Stripe, le site ne voit ni ne stocke jamais les données bancaires |
| Codes promo, réductions, programme de fidélité | Odoo Fidélité (`website_sale_loyalty`) |
| Newsletter | Odoo Marketing (`website_mass_mailing`) |
| Base de données | PostgreSQL 16 |
| Identité MAÉ BEAUTY, accueil, pages légales, alertes de stock, popularité, menu d'administration | **Module `website_mae_beauty`** (ce dépôt) |
| Hébergement | Docker : Odoo + PostgreSQL + Caddy (HTTPS automatique) |

Pourquoi Odoo plutôt qu'un site codé de zéro : le panier, le paiement, les stocks, les comptes clients, les factures et la
sécurité sont maintenus et corrigés par l'éditeur. Vous gérez tout depuis une interface, sans toucher au code.

### Ce que le module ajoute

- **Identité visuelle** : vos 5 couleurs, polices *Cormorant Garamond* (titres) et *Jost* (textes) hébergées sur le site
  (aucun appel à Google Fonts), logo dans l'en-tête et favicon, boutons, cartes produits et animations douces
  (désactivées si le téléphone demande de réduire les animations).
- **Page d'accueil** : bannière « La beauté jusque dans les moindres détails. » + bouton « Découvrir la boutique »,
  catégories, nouveautés, meilleures ventes (calculées sur les **vraies** ventes), coups de cœur, univers de la marque,
  avantages (seulement des engagements vérifiables), avis clients (**uniquement de vrais avis** laissés sur les fiches),
  newsletter et pied de page complet. Une section sans données (ex. aucun avis) ne s'affiche pas.
- **Boutique** : 8 catégories créées, attributs de variantes Couleur / Contenance / Taille, tri par popularité, prix,
  nouveautés ; filtres par prix, catégorie et couleur ; recherche.
- **Fiche produit** : galerie, variantes, quantité, stock, prix barré, avis, « Vous aimerez aussi » (même catégorie),
  rappel livraison offerte / paiement sécurisé / CGV.
- **Panier** : barre « Plus que X € pour la livraison offerte ».
- **Livraison** : champ « délai indicatif » affiché à la commande ; page *Livraison & retours* générée automatiquement
  à partir des modes de livraison configurés.
- **Stock** : seuil d'alerte par produit, liste « Alertes de stock », tâche quotidienne qui crée un rappel « À faire »
  pour réapprovisionner (sans doublon). Par défaut, un produit épuisé ne peut plus être commandé.
- **Pages légales** : mentions légales, CGV, confidentialité (RGPD), cookies, droit de rétractation (avec le formulaire
  type officiel), livraison & retours. Elles se remplissent avec vos informations ; tant qu'une information manque, le
  site affiche **[à compléter]** en surbrillance. Bandeau de consentement aux cookies activé. Case « J'accepte les CGV »
  obligatoire avant paiement.
- **Menu d'administration « MAÉ BEAUTY »** : tableau de bord (chiffre d'affaires, statistiques), commandes, paniers
  abandonnés, clientes, produits (avec statut Disponible / Épuisé / Masqué), alertes de stock, catégories, variantes,
  avis, promotions et fidélité, abonnées newsletter, livraison, paiement, informations légales, paramètres.
- **Clés Stripe par variables d'environnement** (`.env`), recopiées au démarrage dans Odoo.

Rien n'a été inventé : aucun produit, prix, transporteur, tarif de livraison, avis ou chiffre de vente n'est livré avec
le module. Le mode « Livraison standard » gratuit qu'Odoo crée par défaut est dépublié, et le texte standard d'Odoo
(« retour 30 jours », « expédition 2-3 jours ») est retiré des fiches produits.

## 2. Mettre la boutique en ligne

### Option A : serveur VPS + Docker (recommandé, environ 10 à 20 €/mois)

Prérequis : un VPS Linux avec 2 vCPU et 4 Go de RAM (OVHcloud, Scaleway, Hetzner, Infomaniak…), Docker installé, et
un nom de domaine dont l'enregistrement DNS `A` pointe vers l'adresse IP du serveur.

```bash
git clone <ce-dépôt> && cd <ce-dépôt>/odoo/deploy
cp env.example .env && nano .env        # domaine, mots de passe, clés Stripe, SMTP

# 1re installation de la base (≈ 3 minutes)
docker compose run --rm odoo -i website_mae_beauty --load-language=fr_FR --stop-after-init

# Démarrage (HTTPS automatique)
docker compose up -d
```

Ouvrez ensuite `https://votre-domaine/web/login`. L'identifiant **et** le mot de passe sont `admin` :
**changez-les immédiatement** (en haut à droite > Mon profil > Sécurité).

Mise à jour du module après une modification du code :
```bash
git pull && docker compose run --rm odoo -u website_mae_beauty --stop-after-init && docker compose restart odoo
```

### Option B : Odoo.sh (hébergement géré par Odoo, payant)

Connectez ce dépôt GitHub à Odoo.sh : sauvegardes, mises à jour et HTTPS sont gérés pour vous.
⚠️ **Odoo Online** (l'offre standard sans hébergement) **n'accepte pas** les modules personnalisés.

### Tester sur votre ordinateur

Avec Docker Desktop : même procédure que l'option A, en mettant `MAE_DOMAINE=localhost` dans `.env`, puis ouvrez
`https://localhost`.

## 3. Configuration avant l'ouverture (dans MAÉ BEAUTY > …)

1. **Configuration > Informations légales** : raison sociale, forme juridique, SIRET, TVA, adresse, hébergeur,
   médiateur de la consommation (obligatoire), contact RGPD, adresse de retour.
2. **Configuration > Paiement (Stripe)** : vérifiez que les clés sont bien renseignées (ou saisissez-les ici), passez
   l'état sur « Activé », publiez-le, puis cliquez sur « Générer votre webhook ». Faites une commande de test avec les
   clés *test* avant de passer aux clés *live*.
3. **Configuration > Modes de livraison** : créez vos modes de livraison avec **vos** tarifs, le délai indicatif, les
   pays desservis (onglet *Destination*), la case « Livraison gratuite si la commande dépasse » et son montant, puis
   publiez-les. Le numéro de suivi se saisit sur le bon de livraison (champ *Référence de suivi*) ; la cliente le voit
   dans son espace.
4. **Catalogue > Produits** : « Nouveau », puis nom, photos (onglet *Ventes* > *Médias supplémentaires*), prix,
   *Prix barré* (prix promotionnel), référence interne, stock (bouton *Mettre à jour la quantité*), variantes (onglet
   *Attributs & variantes*), catégories du site, puis « Publié ». L'onglet **MAÉ BEAUTY** règle le seuil d'alerte et la
   mise en avant sur l'accueil.
5. **Catalogue > Catégories** : ajoutez une photo à chaque catégorie pour les vignettes de l'accueil.
6. **Configuration > Paramètres de la boutique** : réseaux sociaux (Instagram, TikTok, Facebook) affichés dans le pied
   de page, langue, comptes clients, relance des paniers abandonnés (activée : e-mail 4 h après abandon).
7. **E-mails** : renseignez le SMTP dans `.env` (ou dans *Paramètres > Serveurs de messagerie sortants*), sinon aucun
   e-mail (confirmation de commande, newsletter, relance de panier) ne partira.
8. **Photos de la bannière et de l'univers** : sur le site, cliquez sur **Modifier**, sélectionnez l'image, puis
   « Remplacer ». Les visuels actuels sont des décors temporaires : utilisez vos propres photos, ou des photos dont
   vous avez les droits.
9. **Marketing > Promotions, codes & fidélité** : codes promo, réductions automatiques, cartes de fidélité à points,
   cartes cadeaux.
10. Faites relire les **CGV, la politique de confidentialité et la page cookies** par un professionnel du droit : ce
    sont des modèles de travail, pas un conseil juridique. Complétez la date de version des CGV.

## 4. Sécurité

- Tous les secrets (mots de passe, clés Stripe, SMTP) sont dans `odoo/deploy/.env`, exclu de Git.
- Les données bancaires ne transitent jamais par le serveur (formulaire Stripe).
- Administration protégée par les droits d'accès Odoo. Activez la double authentification sur le compte administrateur
  (*Mon profil > Sécurité*).
- Le gestionnaire de bases de données d'Odoo est désactivé (`list_db = False`) et la base est verrouillée par `dbfilter`.
- HTTPS automatique et en-têtes de sécurité via Caddy.
- La newsletter est protégée des robots par un champ piège ; les e-mails sont validés côté serveur.

## 5. Sauvegardes

```bash
./sauvegarde.sh                       # base de données + photos, conservées 14 jours dans deploy/sauvegardes
crontab -e                            # tous les jours à 3 h 30 :
30 3 * * * /chemin/vers/odoo/deploy/sauvegarde.sh
./restauration.sh <fichier.dump> <fichier_fichiers.tar.gz>
```
Copiez régulièrement le dossier `sauvegardes/` **hors du serveur** (stockage externe, autre fournisseur).

## 6. Tests réalisés

Sur une base Odoo 18 neuve, avec des produits **[TEST]** créés uniquement dans la base de test :

- installation du module sans erreur, réinstallation à blanc validée ;
- toutes les pages du site (accueil, boutique, fiche produit, panier, 6 pages légales) sur ordinateur et iPhone, sans
  erreur JavaScript ;
- **parcours d'achat complet en invitée sur mobile** : choix de la variante, quantité, ajout au panier, code promo
  (−10 %), adresse, frais de livraison (4,90 €), acceptation des CGV, paiement (prestataire de démonstration),
  commande confirmée et bon de livraison créé ;
- produit épuisé : bouton « Ajouter au panier » masqué et mention « rupture de stock » ;
- newsletter : inscription enregistrée dans la liste « Newsletter MAÉ BEAUTY » ;
- création de compte cliente, espace client, page mot de passe ;
- popularité, meilleures ventes, alertes de stock (sans doublon), statuts produits, avis affichés sur l'accueil ;
- les 15 écrans du menu d'administration MAÉ BEAUTY s'ouvrent sans erreur.

Non testé ici : le paiement Stripe réel (il nécessite vos clés et l'accès aux serveurs de Stripe), l'envoi réel des
e-mails (il nécessite un serveur SMTP) et le déploiement Docker lui-même (Docker n'est pas disponible dans
l'environnement de développement ; les fichiers ont été vérifiés syntaxiquement).

## 7. Arborescence

```
odoo/
├── README-MAE-BEAUTY.md      ← ce guide
├── website_mae_beauty/       ← le module de la boutique
│   ├── models/               produits (stock, popularité), site, société (infos légales), livraison, Stripe (.env)
│   ├── controllers/          pages légales, inscription newsletter
│   ├── views/                accueil, pied de page, boutique, pages légales, administration
│   ├── data/                 réglages du site, catégories, variantes, tâches planifiées
│   └── static/               logo, polices, styles, animations
└── deploy/                   Docker Compose, Caddy (HTTPS), démarrage, sauvegarde, restauration, env.example
```

Remarque : le dossier `website_onglerie` (site vitrine de salon avec prise de rendez-vous) remplace lui aussi la page
d'accueil. N'installez pas les deux modules sur la même base.

## Configurateur d'ongles (« Créer mes ongles », page `/configurateur`)

La cliente choisit un style d'inspiration, puis ajuste la forme, la longueur, la teinte, la finition, le décor
et la taille du kit. L'aperçu se dessine en direct (visuel indicatif, généré par le site : aucune photo externe).
Le prix (prix de base + suppléments des options) est recalculé par le serveur, puis le kit est ajouté au panier
avec toute sa configuration, visible ensuite dans la commande (ex. « Forme : Ballerine, Teinte : Bordeaux… »).

**Avant d'ouvrir le configurateur au public** (MAÉ BEAUTY › Configurateur) :
1. *Produit sur mesure* : renseigner le **prix**, les taxes, puis **publier** le produit. Tant que ce n'est pas
   fait, les visiteuses voient « bientôt disponible » ; l'équipe du site voit un aperçu, sans ajout au panier.
2. *Options* : ajouter, retirer ou renommer formes, teintes, finitions, décors ; un **supplément** par option
   se règle sur la fiche produit (onglet Attributs et variantes › « Configurer »). Aucun supplément n'est prérempli.
3. *Styles d'inspiration* : 10 styles fournis, modifiables ou archivables.
4. Vérifier dans les CGV la mention sur les articles personnalisés (exclus du droit de rétractation,
   art. L221-28 du Code de la consommation) et le délai de fabrication à annoncer.

Les visuels de la fiche produit (`static/src/img/ongles/`) sont des illustrations générées ; remplacez-les par
de vraies photos de vos réalisations dès que possible.
