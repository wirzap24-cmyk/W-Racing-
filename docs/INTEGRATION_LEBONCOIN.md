# Étude d'intégration Leboncoin – WR Racing

_Vérification réalisée en décembre 2026._

## 1. Ce qui a été vérifié

| Question | Résultat |
|---|---|
| API officielle accessible aux vendeurs ? | **Non.** Leboncoin ne publie pas d'API ouverte (pas de portail développeur, pas d'OAuth) permettant à un vendeur particulier ou à un Compte Pro « classique » de connecter un outil tiers. |
| Publication d'annonces par API ? | **Non pour WR Racing.** Les CGV Pro mentionnent la diffusion depuis un logiciel de gestion d'annonces pour les seuls abonnés **Pack Auto / Pack Immo** (concessionnaires, agences), via des partenaires agréés. Les pièces moto ne relèvent pas de ces packs. |
| Récupération des annonces ? | **Non** (pas d'API ouverte). |
| Lecture / envoi des messages ? | **Non** (aucune API de messagerie ouverte aux vendeurs). |
| Conditions d'utilisation | Le `robots.txt` indique que l'usage de robots ou de méthodes automatiques pour accéder au site est interdit sans autorisation spéciale de Leboncoin. Les CGU interdisent l'extraction ou la réutilisation de contenu sans accord écrit. Leboncoin a gagné en justice contre des extracteurs de données (Cour d'appel de Paris, 2021, droit des bases de données) et bloque des millions de requêtes automatisées chaque jour. |

**Conclusion :** toute « connexion » à un compte Leboncoin par identifiant/mot de passe, tout robot de publication ou toute lecture automatique des messages contournerait les protections de Leboncoin et violerait ses conditions. **L'application ne le fait pas.**

Les bibliothèques et « scrapers » non officiels qu'on trouve en ligne (paquets npm/PyPI, services Apify, etc.) ne sont **pas** des intégrations autorisées : ils ne sont pas utilisés.

## 2. Ce que fait l'application à la place (mode assisté, conforme)

| Besoin | Solution dans l'app |
|---|---|
| Connecter le compte | Pas de connexion : l'utilisateur reste connecté dans l'app Leboncoin officielle. Option : enregistrer le lien public de la page vendeur (simple raccourci, dissociable). |
| Publier une annonce | Annonce préparée dans l'app (photos, IA, modèles) puis **publication assistée** : photos enregistrées dans la galerie, titre / description / prix copiés champ par champ, ouverture directe de la page de dépôt Leboncoin. L'utilisateur valide dans Leboncoin, puis colle le lien de l'annonce dans l'app. |
| Suivre les annonces | Suivi interne : statut (brouillon, prête, en ligne, vendue, retirée), date de publication, rappel des annonces à remonter. |
| Actualiser / remonter | Rappel après N jours ; la remontée (option payante) se fait dans Leboncoin, puis l'utilisateur la note dans l'app. |
| Lire les messages | L'utilisateur copie le message reçu dans Leboncoin et le colle dans l'app (classement, recherche, statut, client intéressé, annonce liée). |
| Répondre | Réponses rapides et propositions IA ; l'utilisateur **valide**, l'app copie le texte et ouvre la messagerie Leboncoin ; l'envoi est fait par l'utilisateur. L'app demande ensuite s'il a bien été envoyé avant de l'enregistrer. |
| Notifications | Les notifications de l'app Leboncoin restent la source ; l'app WR Racing ajoute des **rappels locaux** (relancer un client). |

Aucun écran n'affiche de fausse synchronisation : les compteurs du tableau de bord proviennent du suivi saisi dans l'app, ce qui est indiqué à l'écran.

## 3. Pistes officielles pour aller plus loin

1. **Contacter Leboncoin (service Pro / partenariats)** et demander s'il existe un accès d'intégration pour éditeur de logiciel ou pour vendeur professionnel de pièces détachées.
2. **Vente e-commerce Leboncoin via le réseau Octopia (Cdiscount)** : des intégrateurs certifiés (ex. Lengow) diffusent un catalogue produits vers Leboncoin et centralisent les commandes. C'est un modèle « catalogue + commandes » (paiement sécurisé), différent des petites annonces classiques, avec ses propres conditions et coûts.
3. Si un accès officiel est obtenu : implémenter un connecteur **côté serveur** (jamais d'identifiants dans l'app), puis passer à `true` les capacités correspondantes dans `mobile/src/lib/leboncoin.ts` (`LBC_CAPABILITIES`).

## Sources

- CGV Pro Leboncoin : https://www.leboncoin.fr/dc/cgv_pro
- CGU / mentions légales : https://www.leboncoin.fr/dc/cgu
- robots.txt : https://www.leboncoin.fr/robots.txt
- Analyse de l'arrêt « Leboncoin » sur le web scraping (CMS Francis Lefebvre) : https://cms.law/en/fra/news-information/arret-leboncoin-web-scraping-droit-sui-generis-sur-les-bases-de-donnees
- Le Monde du Droit, protection du site leboncoin.fr : https://www.lemondedudroit.fr/decryptages/73843-protection-site-leboncoin-fr-web-scraping-donnees.html
- DataDome, blocage des requêtes automatisées sur Leboncoin : https://datadome.co/customers-stories/how-leboncoin-blocks-millions-of-malicious-requests-every-day/
- Lengow, intégration Leboncoin via Octopia : https://www.lengow.com/fr/integrations/leboncoin

_Ceci n'est pas un avis juridique. En cas de doute, demander confirmation écrite à Leboncoin._
