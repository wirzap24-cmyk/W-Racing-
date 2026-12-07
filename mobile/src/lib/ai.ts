import { getServerConfig } from './config';

/**
 * Client du serveur WR Racing (dossier /server), qui appelle l'IA Claude.
 * Aucune clé d'API n'est présente dans l'application.
 */

export class AiNotConfiguredError extends Error {
  constructor() {
    super("L'assistant IA n'est pas configuré. Renseignez l'adresse et le jeton du serveur WR Racing dans Réglages.");
  }
}

async function call<T>(path: string, body: unknown, timeoutMs = 90000): Promise<T> {
  const { url, token } = await getServerConfig();
  if (!url || !token) throw new AiNotConfiguredError();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${url}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) throw new Error(json.error || `Erreur serveur (${res.status})`);
    return json;
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new Error("Le serveur IA n'a pas répondu à temps.");
    throw e;
  } finally {
    clearTimeout(t);
  }
}

export async function pingServer(): Promise<{ ok: boolean; message: string }> {
  const { url, token } = await getServerConfig();
  if (!url || !token) return { ok: false, message: 'Non configuré' };
  try {
    const res = await fetch(`${url}/v1/health`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 401) return { ok: false, message: 'Jeton refusé par le serveur' };
    if (!res.ok) return { ok: false, message: `Erreur ${res.status}` };
    return { ok: true, message: 'Serveur IA connecté' };
  } catch {
    return { ok: false, message: 'Serveur injoignable' };
  }
}

// ---------- Annonces ----------
export type ListingHints = {
  name?: string;
  reference?: string;
  category?: string;
  compatibility?: string;
  condition?: string;
  notes?: string;
  catalogPriceEuros?: number;
};

export type GeneratedListing = {
  identification: {
    part_type: string;
    brand: string | null;
    model: string | null;
    compatible_vehicles: string[];
    confidence: 'faible' | 'moyenne' | 'élevée';
    remarks: string;
  };
  title: string;
  description: string;
  keywords: string[];
  suggested_category: string;
  price: { low_eur: number; high_eur: number; rationale: string };
};

export const generateListing = (input: { photos: string[]; hints: ListingHints; template?: string }) =>
  call<GeneratedListing>('/v1/listings/generate', input, 120000);

export const correctText = (text: string) => call<{ text: string }>('/v1/text/correct', { text });

// ---------- Messages ----------
export type ConvTurn = { direction: 'in' | 'out'; body: string };
export type ListingContext = { title: string; price_eur: number; description: string; condition: string } | null;

export type SuggestedReplies = {
  understanding: string;
  buyer_intent: 'question' | 'disponibilite' | 'negociation' | 'achat' | 'livraison' | 'autre';
  replies: { label: string; text: string }[];
  negotiation_advice: string | null;
};

export const suggestReplies = (input: { conversation: ConvTurn[]; listing: ListingContext; instruction?: string; floorPriceEur?: number }) =>
  call<SuggestedReplies>('/v1/messages/suggest', input);

export const rewriteReply = (input: { text: string; style: string }) => call<{ text: string }>('/v1/messages/rewrite', input);

export type ConversationSummary = {
  summary: string;
  interest_level: 'faible' | 'moyen' | 'fort';
  next_action: string;
  key_points: string[];
};
export const summarizeConversation = (input: { conversation: ConvTurn[]; listing: ListingContext }) =>
  call<ConversationSummary>('/v1/messages/summarize', input);
