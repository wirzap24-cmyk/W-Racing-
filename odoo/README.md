# Site Odoo pour onglerie (module `website_onglerie`)

Module Odoo 18 qui transforme le site web Odoo en vitrine pour un salon de manucure.

## Contenu
- **Accueil** : grande bannière, atouts du salon, prestations phares, avis, horaires et adresse.
- **/prestations** : carte des prestations et des tarifs, classées par catégorie.
- **/galerie** : galerie des styles (à remplacer par vos photos avec le bouton « Modifier » du site).
- **/reservation** : formulaire de demande de rendez-vous.
- **Côté gestion**, dans l'application *Onglerie* :
  - *Rendez-vous* : liste et calendrier des demandes, avec les boutons Confirmer, Terminé et Annuler.
  - *Configuration > Prestations & tarifs* : changez les prix, les durées et les prestations mises en avant sans toucher au code.

## Installation
> Odoo Online (l'offre SaaS standard) n'accepte pas les modules personnalisés.
> Il faut **Odoo.sh** ou un Odoo 18 **installé sur votre propre serveur**.

1. Copiez le dossier `website_onglerie` dans votre dossier d'addons.
2. Redémarrez Odoo, activez le mode développeur et cliquez sur *Applications > Mettre à jour la liste des applications*.
3. Recherchez « Onglerie » et cliquez sur **Installer**. L'application Site web s'installe en même temps.

## Personnaliser
- **Nom, adresse, téléphone, e-mail, logo** : *Paramètres > Sociétés*. La page d'accueil les reprend automatiquement.
- **Couleurs** : les 4 variables en haut de `static/src/scss/onglerie.scss`.
- **Horaires, textes, avis** : `views/templates.xml`, ou directement sur le site avec le bouton *Modifier*.
