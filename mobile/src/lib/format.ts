export const euros = (cents: number) =>
  (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: cents % 100 ? 2 : 0 });

/** "12,50" | "12.5" | "12 €" -> 1250 ; null si invalide */
export function parseEuros(input: string): number | null {
  const clean = input.replace(/[€\s]/g, '').replace(',', '.');
  if (!clean) return 0;
  const n = Number(clean);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

export const centsToInput = (cents: number) => (cents ? String(cents / 100).replace('.', ',') : '');

/** Dates SQLite (UTC, "YYYY-MM-DD HH:MM:SS") */
export function sqlDate(s: string | null | undefined): Date | null {
  if (!s) return null;
  return new Date(s.replace(' ', 'T') + 'Z');
}

export function relative(s: string | null | undefined) {
  const d = sqlDate(s);
  if (!d) return '';
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `il y a ${Math.floor(diff / 86400)} j`;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export function daysSince(s: string | null | undefined) {
  const d = sqlDate(s);
  return d ? Math.floor((Date.now() - d.getTime()) / 86400000) : 0;
}

export function fillTemplate(body: string, vars: Record<string, string>) {
  return body.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] ?? '').trim() || '—');
}
