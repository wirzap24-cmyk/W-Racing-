export const PRODUCT_CATEGORIES = [
  'Faisceaux électriques',
  'Kits moteur 50cc',
  'Cylindres',
  'Pistons',
  'Vilebrequins',
  'Carburateurs',
  'Allumages',
  'Échappements',
  'Pièces électriques',
  'Accessoires moto',
  'Préparations moteur',
  'Pièces diverses',
] as const;

// États proposés par Leboncoin pour les objets d'occasion.
// À vérifier dans le formulaire de dépôt Leboncoin : la liste peut évoluer.
export const CONDITIONS = [
  'État neuf',
  'Très bon état',
  'Bon état',
  'État satisfaisant',
  'Pour pièces',
] as const;

// Catégories Leboncoin les plus proches pour des pièces moto.
// Le choix final se fait dans le formulaire Leboncoin.
export const LBC_CATEGORIES = ['Équipement moto', 'Équipement auto', 'Autres'] as const;

export const LISTING_STATUS = {
  brouillon: { label: 'Brouillon', tone: 'mute' },
  pret: { label: 'Prête à publier', tone: 'info' },
  publie: { label: 'En ligne', tone: 'success' },
  vendu: { label: 'Vendue', tone: 'red' },
  retire: { label: 'Retirée', tone: 'mute' },
} as const;
export type ListingStatus = keyof typeof LISTING_STATUS;

export const CONVERSATION_STATUS = {
  nouveau: { label: 'Nouveau', tone: 'info' },
  en_cours: { label: 'En cours', tone: 'mute' },
  interesse: { label: 'Intéressé', tone: 'success' },
  negociation: { label: 'Négociation', tone: 'warning' },
  vendu: { label: 'Vendu', tone: 'red' },
  archive: { label: 'Archivé', tone: 'mute' },
} as const;
export type ConversationStatus = keyof typeof CONVERSATION_STATUS;

export const ORDER_STATUS = {
  demande: { label: 'Demande', tone: 'info' },
  attente_paiement: { label: 'Attente paiement', tone: 'warning' },
  a_preparer: { label: 'À préparer', tone: 'red' },
  prete: { label: 'Prête', tone: 'info' },
  expediee: { label: 'Expédiée', tone: 'success' },
  livree: { label: 'Terminée', tone: 'success' },
  litige: { label: 'Litige', tone: 'red' },
  annulee: { label: 'Annulée', tone: 'mute' },
} as const;
export type OrderStatus = keyof typeof ORDER_STATUS;

/** Statuts pour lesquels la commande reste « à traiter ». */
export const OPEN_ORDER_STATUSES: OrderStatus[] = ['demande', 'attente_paiement', 'a_preparer', 'prete', 'litige'];
/** Statuts qui comptent comme vente (stock décrémenté, chiffre d'affaires). */
export const SOLD_ORDER_STATUSES: OrderStatus[] = ['expediee', 'livree'];

export const ORDER_KINDS = {
  commande: 'Commande',
  demande: 'Demande particulière',
} as const;
export type OrderKind = keyof typeof ORDER_KINDS;

/**
 * Mode de vente d'une commande.
 * - lbc_envoi : paiement sécurisé + envoi via Leboncoin (bordereau fourni par Leboncoin).
 * - main_propre : remise en main propre (paiement en main propre ou paiement sécurisé Leboncoin).
 * - direct : vente conclue via Leboncoin mais payée / expédiée hors Leboncoin.
 */
export const ORDER_CHANNELS = {
  lbc_envoi: 'Envoi Leboncoin',
  main_propre: 'Main propre',
  direct: 'Envoi hors Leboncoin',
} as const;
export type OrderChannel = keyof typeof ORDER_CHANNELS;

export const PAYMENT_STATUS = {
  attente: { label: 'En attente', tone: 'warning' },
  paye: { label: 'Payé (bloqué)', tone: 'info' },
  verse: { label: 'Argent reçu', tone: 'success' },
  rembourse: { label: 'Remboursé', tone: 'mute' },
} as const;
export type PaymentStatus = keyof typeof PAYMENT_STATUS;

// Transporteurs courants. `track` : page de suivi publique ({n} = numéro de suivi), à vérifier si le transporteur la modifie.
export const CARRIERS: { name: string; track: string }[] = [
  { name: 'Mondial Relay', track: 'https://www.mondialrelay.fr/suivi-de-colis/' },
  { name: 'Colissimo', track: 'https://www.laposte.fr/outils/suivre-vos-envois?code={n}' },
  { name: 'Relais Colis', track: 'https://www.relaiscolis.com/suivi-de-colis/' },
  { name: 'Chronopost', track: 'https://www.chronopost.fr/tracking-no-cms/suivi-page?listeNumerosLT={n}' },
  { name: 'Lettre suivie', track: 'https://www.laposte.fr/outils/suivre-vos-envois?code={n}' },
  { name: 'Autre', track: '' },
];

/** Étapes de préparation d'un colis (cochées dans la fiche commande). */
export const PACKING_CHECKLIST: { key: string; label: string }[] = [
  { key: 'piece', label: 'Pièce retrouvée et contrôlée' },
  { key: 'photo', label: 'Photo de la pièce avant emballage' },
  { key: 'emballage', label: 'Colis emballé et protégé' },
  { key: 'bordereau', label: 'Bordereau imprimé et collé' },
  { key: 'pesee', label: 'Poids vérifié' },
];

/** Messages pour l'acheteur. Variables : {client} {titre} {transporteur} {suivi} {date} */
export const ORDER_MESSAGES: { key: string; label: string; body: string }[] = [
  {
    key: 'merci',
    label: 'Remerciement',
    body: 'Bonjour {client}, merci pour votre achat ! Votre commande « {titre} » est en préparation, elle sera expédiée au plus tard le {date}. – WR Racing',
  },
  {
    key: 'expedie',
    label: 'Colis expédié',
    body: 'Bonjour {client}, votre colis « {titre} » vient de partir avec {transporteur}. Numéro de suivi : {suivi}. Merci pour votre confiance ! – WR Racing',
  },
  {
    key: 'reception',
    label: 'Confirmer réception',
    body: 'Bonjour {client}, avez-vous bien reçu votre pièce « {titre} » ? Si tout est en ordre, pensez à confirmer la réception sur Leboncoin et à nous laisser un avis 🙏 – WR Racing',
  },
  {
    key: 'rdv',
    label: 'Rendez-vous',
    body: 'Bonjour {client}, je vous confirme le rendez-vous pour la remise de « {titre} » le {date}. À bientôt ! – WR Racing',
  },
  {
    key: 'retard',
    label: 'Petit retard',
    body: 'Bonjour {client}, petit contretemps : votre commande « {titre} » partira le {date}. Désolé pour l’attente, merci de votre compréhension. – WR Racing',
  },
];

export const DEFAULT_QUICK_REPLIES: { label: string; body: string }[] = [
  { label: 'Disponible', body: 'Bonjour, oui la pièce est disponible.' },
  { label: 'Merci', body: 'Bonjour, merci pour votre intérêt !' },
  { label: 'Autres pièces', body: 'Nous proposons également d’autres pièces pour ce modèle.' },
  { label: 'Faisceau perso', body: 'Nous pouvons vous proposer un faisceau personnalisé.' },
  { label: 'Préparation rapide', body: 'Votre commande peut être préparée rapidement.' },
  { label: 'Questions', body: 'N’hésitez pas si vous avez des questions.' },
];

// Variables disponibles dans les modèles : {titre} {reference} {compatibilite} {etat} {description} {prix}
export const DEFAULT_TEMPLATES: { name: string; category: string | null; body: string }[] = [
  {
    name: 'Standard WR Racing',
    category: null,
    body:
      '🏁 WR RACING – {titre}\n\n{description}\n\n✅ État : {etat}\n🏍️ Compatibilité : {compatibilite}\n🔖 Référence : {reference}\n\n📦 Envoi rapide et soigné.\n💬 Spécialiste pièces moto & 50cc : n’hésitez pas à nous demander d’autres pièces pour votre modèle.',
  },
  {
    name: 'Faisceau électrique',
    category: 'Faisceaux électriques',
    body:
      '⚡ WR RACING – {titre}\n\n{description}\n\n🔌 Faisceau contrôlé avant envoi.\n🏍️ Compatibilité : {compatibilite}\n🔖 Référence : {reference}\n✅ État : {etat}\n\n🛠️ Faisceau personnalisé possible sur demande (simplifié, racing, sans antidémarrage…).',
  },
  {
    name: 'Kit moteur / préparation',
    category: 'Kits moteur 50cc',
    body:
      '🔥 WR RACING – {titre}\n\n{description}\n\n🏍️ Compatibilité : {compatibilite}\n🔖 Référence : {reference}\n✅ État : {etat}\n\n🔧 Conseils de montage et de rodage fournis.\n⚙️ Préparation moteur sur mesure : contactez-nous.',
  },
];

export const DEFAULT_LBC_LINKS = {
  deposit: 'https://www.leboncoin.fr/deposer-une-annonce',
  messages: 'https://www.leboncoin.fr/messages',
  account: 'https://www.leboncoin.fr/compte',
};
