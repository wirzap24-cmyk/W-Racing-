import type { Ionicons } from '@expo/vector-icons';
import type { Frequency } from './lib/logic';

export type IconName = keyof typeof Ionicons.glyphMap;

/** Icônes proposées pour une habitude. */
export const HABIT_ICONS: IconName[] = [
  'leaf', 'water', 'walk', 'bicycle', 'barbell', 'book', 'moon', 'sunny',
  'cafe', 'nutrition', 'heart', 'happy', 'musical-notes', 'brush', 'pencil', 'code-slash',
  'language', 'school', 'call', 'people', 'home', 'bed', 'phone-portrait', 'wallet',
  'checkmark-done', 'flower', 'fitness', 'restaurant', 'trash', 'medkit', 'paw', 'star',
];

export type Suggestion = { name: string; icon: IconName; color: string; frequency: Frequency; why: string };

/** Habitudes populaires pour démarrer en un geste. */
export const SUGGESTIONS: { category: string; items: Suggestion[] }[] = [
  {
    category: 'Santé',
    items: [
      { name: 'Boire 1,5 L d’eau', icon: 'water', color: '#2F6FDB', frequency: { kind: 'daily' }, why: 'Plus d’énergie et moins de fatigue.' },
      { name: 'Marcher 30 minutes', icon: 'walk', color: '#1F7A5C', frequency: { kind: 'daily' }, why: 'Bouger chaque jour, sans salle de sport.' },
      { name: 'Faire du sport', icon: 'barbell', color: '#E0533A', frequency: { kind: 'weekly', times: 3 }, why: 'Être en forme et mieux dormir.' },
      { name: 'Se coucher avant 23 h', icon: 'moon', color: '#7A4FD6', frequency: { kind: 'daily' }, why: 'Des nuits plus longues, des journées plus claires.' },
      { name: 'Manger 5 fruits et légumes', icon: 'nutrition', color: '#F0922A', frequency: { kind: 'daily' }, why: 'Une alimentation plus équilibrée.' },
    ],
  },
  {
    category: 'Esprit',
    items: [
      { name: 'Méditer', icon: 'leaf', color: '#3A9E9E', frequency: { kind: 'daily' }, why: 'Moins de stress, plus de concentration.' },
      { name: 'Lire 20 pages', icon: 'book', color: '#8A5A3C', frequency: { kind: 'daily' }, why: 'Une vingtaine de livres par an.' },
      { name: 'Écrire 3 gratitudes', icon: 'heart', color: '#D6417A', frequency: { kind: 'daily' }, why: 'Voir le positif de chaque journée.' },
      { name: 'Pas d’écran au lit', icon: 'phone-portrait', color: '#5B6B7A', frequency: { kind: 'daily' }, why: 'S’endormir plus vite.' },
    ],
  },
  {
    category: 'Progrès',
    items: [
      { name: 'Apprendre une langue', icon: 'language', color: '#2F6FDB', frequency: { kind: 'weekdays', days: [1, 2, 3, 4, 5] }, why: '15 minutes par jour suffisent.' },
      { name: 'Pratiquer un instrument', icon: 'musical-notes', color: '#7A4FD6', frequency: { kind: 'weekly', times: 4 }, why: 'Progresser un peu à chaque séance.' },
      { name: 'Ranger 10 minutes', icon: 'home', color: '#C9A227', frequency: { kind: 'daily' }, why: 'Une maison en ordre sans grand ménage.' },
      { name: 'Appeler un proche', icon: 'call', color: '#1F7A5C', frequency: { kind: 'weekly', times: 2 }, why: 'Garder le lien avec ceux qu’on aime.' },
      { name: 'Noter ses dépenses', icon: 'wallet', color: '#5B6B7A', frequency: { kind: 'daily' }, why: 'Savoir où part l’argent.' },
    ],
  },
];

export type Program = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  icon: IconName;
  color: string;
  habitName: string;
  steps: string[];
};

/** Programmes guidés : une consigne par jour. */
export const PROGRAMS: Program[] = [
  {
    id: 'meditation-7',
    title: 'Débuter la méditation',
    tagline: '7 jours · 5 à 10 min par jour',
    description: 'Une initiation progressive : respiration, attention au corps, puis méditation libre. Aucun matériel, juste un endroit calme.',
    icon: 'leaf',
    color: '#3A9E9E',
    habitName: 'Méditer',
    steps: [
      'Asseyez-vous confortablement et comptez 10 respirations lentes. Recommencez pendant 3 minutes.',
      '5 minutes : suivez l’air qui entre et sort par le nez. Quand l’esprit s’égare, revenez au souffle, sans jugement.',
      '5 minutes de scan corporel : des pieds jusqu’au sommet du crâne, observez chaque zone sans rien changer.',
      '6 minutes : observez les sons autour de vous, comme s’ils venaient et repartaient.',
      '7 minutes : notez mentalement « pensée », « émotion » ou « sensation » à chaque distraction, puis revenez au souffle.',
      '8 minutes de bienveillance : souhaitez du bien à vous, puis à un proche, puis à quelqu’un que vous connaissez peu.',
      '10 minutes de méditation libre avec la technique que vous avez préférée. Bravo, vous avez une base !',
    ],
  },
  {
    id: 'lever-tot-14',
    title: 'Se lever plus tôt',
    tagline: '14 jours · avancer le réveil en douceur',
    description: 'Avancez votre réveil d’environ 5 minutes par jour, sans perdre de sommeil : le coucher avance aussi.',
    icon: 'sunny',
    color: '#F0922A',
    habitName: 'Se lever à l’heure prévue',
    steps: [
      'Notez votre heure de réveil habituelle et choisissez votre objectif. Ce soir, couchez-vous 5 minutes plus tôt.',
      'Réveil 5 minutes plus tôt. Ouvrez les rideaux dès le lever : la lumière règle l’horloge interne.',
      'Encore 5 minutes. Posez le téléphone loin du lit pour devoir vous lever.',
      'Encore 5 minutes. Buvez un grand verre d’eau en vous levant.',
      'Encore 5 minutes. Pas de caféine après 14 h aujourd’hui.',
      'Encore 5 minutes. Préparez la veille ce dont vous aurez besoin le matin.',
      'Maintenez l’horaire même le week-end : c’est la clé de la régularité.',
      'Encore 5 minutes. Ajoutez 2 minutes d’étirements au réveil.',
      'Encore 5 minutes. Écrans éteints 30 minutes avant le coucher.',
      'Encore 5 minutes. Sortez quelques minutes à la lumière du jour le matin.',
      'Encore 5 minutes. Décidez à quoi servira ce temps gagné.',
      'Encore 5 minutes. Utilisez ce temps pour votre activité choisie.',
      'Maintenez l’horaire. Comment vous sentez-vous par rapport au premier jour ?',
      'Objectif atteint : gardez ce rythme les jours suivants.',
    ],
  },
  {
    id: 'pompes-30',
    title: '30 jours de pompes',
    tagline: '30 jours · de 5 à 50 pompes',
    description: 'Une progression régulière avec des jours de repos actif. Faites les pompes en plusieurs séries si besoin, sur les genoux au début.',
    icon: 'barbell',
    color: '#E0533A',
    habitName: 'Faire mes pompes',
    steps: Array.from({ length: 30 }, (_, i) => {
      const day = i + 1;
      if (day % 7 === 0) return 'Repos actif : 10 minutes de marche et d’étirements des épaules.';
      const reps = Math.round(5 + (45 * i) / 29);
      return `${reps} pompes au total, en autant de séries que nécessaire. Dos droit, descente lente.`;
    }),
  },
  {
    id: 'gratitude-7',
    title: 'Journal de gratitude',
    tagline: '7 jours · 5 min le soir',
    description: 'Chaque soir, un thème différent pour noter ce qui a compté. Utilisez la note de validation pour écrire directement dans l’app.',
    icon: 'heart',
    color: '#D6417A',
    habitName: 'Écrire ma gratitude',
    steps: [
      'Notez trois choses agréables de la journée, même toutes petites.',
      'Une personne qui vous a aidé récemment : qu’a-t-elle fait ?',
      'Quelque chose que votre corps vous a permis de faire aujourd’hui.',
      'Un objet du quotidien que vous seriez triste de perdre, et pourquoi.',
      'Une difficulté passée qui vous a appris quelque chose.',
      'Un lieu où vous vous sentez bien. Décrivez-le en quelques mots.',
      'Relisez la semaine. Quel thème vous a le plus fait de bien ?',
    ],
  },
  {
    id: 'lecture-21',
    title: 'Reprendre la lecture',
    tagline: '21 jours · de 5 à 30 pages',
    description: 'Retrouvez le plaisir de lire en augmentant doucement le nombre de pages. Choisissez un livre qui vous fait vraiment envie.',
    icon: 'book',
    color: '#8A5A3C',
    habitName: 'Lire',
    steps: Array.from({ length: 21 }, (_, i) => {
      const pages = i < 7 ? 5 : i < 14 ? 15 : 30;
      const tips = [
        'Choisissez votre livre et un moment fixe de la journée.',
        'Lisez toujours au même endroit pour créer un rituel.',
        'Laissez le livre bien en vue.',
        'Mettez le téléphone dans une autre pièce pendant la lecture.',
        'Notez une phrase qui vous a marqué.',
        'Parlez du livre à quelqu’un.',
        'Un livre ne vous plaît pas ? Changez-en sans culpabiliser.',
      ];
      return `${pages} pages. ${tips[i % 7]}`;
    }),
  },
  {
    id: 'hydratation-10',
    title: 'Mieux s’hydrater',
    tagline: '10 jours · 1,5 L par jour',
    description: 'Des astuces simples pour atteindre 1,5 litre d’eau par jour sans y penser.',
    icon: 'water',
    color: '#2F6FDB',
    habitName: 'Boire 1,5 L d’eau',
    steps: [
      'Un grand verre d’eau au réveil, avant le café.',
      'Gardez une bouteille d’eau à portée de main toute la journée.',
      'Un verre d’eau avant chaque repas.',
      'Ajoutez du citron, de la menthe ou du concombre pour varier.',
      'Remplissez votre bouteille dès qu’elle est vide.',
      'Remplacez une boisson sucrée par de l’eau.',
      'Un verre d’eau à chaque pause.',
      'Vérifiez la couleur de vos urines : claire, c’est gagné.',
      'Tisane ou eau chaude le soir comptent aussi.',
      'Faites le bilan : quelle astuce garderez-vous ?',
    ],
  },
];

export function getProgram(id: string | null | undefined): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}
