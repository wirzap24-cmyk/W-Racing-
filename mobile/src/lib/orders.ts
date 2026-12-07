import * as Linking from 'expo-linking';
import { CARRIERS, ORDER_MESSAGES } from '../constants';
import type { Order } from '../db/repo';
import { copy } from './leboncoin';
import { fillTemplate, formatDay } from './format';

/** URL de suivi publique du transporteur (ou null si inconnue). */
export function trackingUrl(carrier: string, tracking: string): string | null {
  const c = CARRIERS.find((x) => x.name === carrier);
  if (!c?.track) return null;
  return c.track.replace('{n}', encodeURIComponent(tracking.trim()));
}

/** Copie le numéro de suivi puis ouvre la page du transporteur (le numéro peut y être collé si la page ne le reprend pas). */
export async function openTracking(carrier: string, tracking: string) {
  if (tracking.trim()) await copy(tracking.trim());
  const url = trackingUrl(carrier, tracking);
  if (url) await Linking.openURL(url);
  return !!url;
}

/** Texte d'un message type pour l'acheteur, rempli avec les données de la commande. */
export function orderMessage(key: string, o: Pick<Order, 'title' | 'carrier' | 'tracking' | 'ship_by'> & { client_name?: string | null }) {
  const tpl = ORDER_MESSAGES.find((m) => m.key === key);
  if (!tpl) return '';
  return fillTemplate(tpl.body, {
    client: o.client_name?.split(' ')[0] ?? '',
    titre: o.title,
    transporteur: o.carrier || 'le transporteur',
    suivi: o.tracking,
    date: formatDay(o.ship_by) || 'très rapidement',
  })
    .replace('Bonjour —,', 'Bonjour,')
    .replace('au plus tard le très rapidement', 'très rapidement')
    .replace(' le très rapidement', ' dès que possible')
    .replace(/\.\./g, '.');
}

/** Récapitulatif texte d'une commande (presse-papiers / partage). */
export function orderSummary(o: Order, total: string) {
  return [
    `Commande #${o.id} – ${o.title}`,
    o.client_name ? `Client : ${o.client_name}` : null,
    `Quantité : ${o.quantity} · Total : ${total}`,
    o.carrier ? `Transporteur : ${o.carrier}` : null,
    o.tracking ? `Suivi : ${o.tracking}` : null,
    o.ship_by ? `À envoyer avant le ${formatDay(o.ship_by)}` : null,
    o.notes ? `Notes : ${o.notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}
