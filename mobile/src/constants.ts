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
  a_preparer: { label: 'À préparer', tone: 'warning' },
  prete: { label: 'Prête', tone: 'info' },
  expediee: { label: 'Expédiée', tone: 'success' },
  livree: { label: 'Livrée', tone: 'success' },
  annulee: { label: 'Annulée', tone: 'mute' },
} as const;
export type OrderStatus = keyof typeof ORDER_STATUS;

export const ORDER_KINDS = {
  commande: 'Commande',
  demande: 'Demande particulière',
} as const;
export type OrderKind = keyof typeof ORDER_KINDS;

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
