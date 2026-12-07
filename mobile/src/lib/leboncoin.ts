import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import type { SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_LBC_LINKS } from '../constants';
import { getSetting, setSetting } from '../db/repo';
import { euros } from './format';

/**
 * ÉTAT RÉEL DE L'INTÉGRATION LEBONCOIN (vérifié en décembre 2026)
 *
 * Leboncoin ne publie aucune API ouverte permettant à un vendeur (particulier ou Compte Pro
 * hors Pack Auto/Immo) de connecter un outil tiers à son compte. Son robots.txt et ses CGU
 * interdisent l'accès automatisé (robots, scraping) sans autorisation écrite.
 *
 * Conséquence : cette application ne se connecte PAS au compte Leboncoin, ne stocke aucun
 * identifiant Leboncoin et ne simule aucune synchronisation. Toutes les actions côté
 * Leboncoin sont réalisées par l'utilisateur dans l'app ou le site officiel, avec l'aide
 * de l'application (texte copié, photos enregistrées, ouverture de la bonne page).
 *
 * Si WR Racing obtient un accès partenaire officiel (voir docs/INTEGRATION_LEBONCOIN.md),
 * il suffira d'implémenter un connecteur et de passer les capacités ci-dessous à `true`.
 */
export const LBC_CAPABILITIES = {
  connectAccount: false,
  publishListing: false,
  fetchListings: false,
  fetchMessages: false,
  sendMessages: false,
  refreshListing: false,
  pushNotifications: false,
} as const;

export const LBC_CAPABILITY_ROWS: { key: keyof typeof LBC_CAPABILITIES; label: string; alternative: string }[] = [
  {
    key: 'connectAccount',
    label: 'Connexion au compte Leboncoin',
    alternative: "Aucune connexion par l'app : vous restez connecté dans l'app Leboncoin officielle. Aucun mot de passe n'est demandé ni stocké.",
  },
  {
    key: 'publishListing',
    label: 'Publication automatique',
    alternative: 'Publication assistée : titre, description et prix copiés en un geste, photos enregistrées dans la galerie, ouverture directe de la page de dépôt.',
  },
  {
    key: 'fetchListings',
    label: 'Récupération des annonces',
    alternative: "Suivi interne : vous collez le lien de l'annonce une fois publiée ; l'app suit son statut, son ancienneté et la date de remontée.",
  },
  {
    key: 'fetchMessages',
    label: 'Lecture des messages',
    alternative: "Vous collez le message de l'acheteur (copier/coller ou partage) : l'app l'organise, et l'IA l'analyse si vous le demandez.",
  },
  {
    key: 'sendMessages',
    label: 'Envoi des messages',
    alternative: "Vous validez la réponse, l'app la copie et ouvre la messagerie Leboncoin : c'est vous qui l'envoyez.",
  },
  {
    key: 'refreshListing',
    label: 'Remonter / actualiser une annonce',
    alternative: "Rappel des annonces anciennes ; l'option payante « Remonter » se fait dans Leboncoin.",
  },
  {
    key: 'pushNotifications',
    label: 'Notifications des nouveaux messages',
    alternative: "Gardez les notifications de l'app Leboncoin ; l'app WR Racing ajoute des rappels de relance programmables.",
  },
];

export type LbcLinks = typeof DEFAULT_LBC_LINKS;

export async function getLbcLinks(db: SQLiteDatabase): Promise<LbcLinks> {
  return {
    deposit: await getSetting(db, 'lbc_link_deposit', DEFAULT_LBC_LINKS.deposit),
    messages: await getSetting(db, 'lbc_link_messages', DEFAULT_LBC_LINKS.messages),
    account: await getSetting(db, 'lbc_link_account', DEFAULT_LBC_LINKS.account),
  };
}

export async function setLbcLinks(db: SQLiteDatabase, links: LbcLinks) {
  await setSetting(db, 'lbc_link_deposit', links.deposit.trim());
  await setSetting(db, 'lbc_link_messages', links.messages.trim());
  await setSetting(db, 'lbc_link_account', links.account.trim());
}

/** Ouvre un lien Leboncoin (l'app officielle s'ouvre si elle est installée et gère le lien). */
export async function openLbc(url: string) {
  if (!/^https:\/\/([a-z0-9-]+\.)*leboncoin\.fr\//i.test(url)) throw new Error('Lien Leboncoin invalide');
  await Linking.openURL(url);
}

export const isLbcAdUrl = (url: string) => /^https:\/\/([a-z0-9-]+\.)*leboncoin\.fr\/.+/i.test(url.trim());

export async function copy(text: string) {
  await Clipboard.setStringAsync(text);
}

export const listingClipboardText = (l: { title: string; description: string; price_cents: number }) =>
  `${l.title}\n\n${l.description}\n\nPrix : ${euros(l.price_cents)}`;

// Longueur conseillée (non bloquante) pour un titre lisible dans les résultats Leboncoin.
export const TITLE_MAX = 50;
