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

// ---------- Échéances (dates locales YYYY-MM-DD) ----------
const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Date locale dans `days` jours, au format YYYY-MM-DD. */
export function todayPlus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return ymd(d);
}

export function parseYmd(s: string | null | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "lun. 8 déc." */
export function formatDay(s: string | null | undefined) {
  const d = parseYmd(s);
  return d ? d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
}

/** Nombre de jours entre aujourd'hui et la date (négatif = dépassée). */
export function daysUntil(s: string | null | undefined): number | null {
  const d = parseYmd(s);
  if (!d) return null;
  const today = parseYmd(ymd(new Date()))!;
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

export function deadlineLabel(s: string | null | undefined): { label: string; tone: 'red' | 'warning' | 'info' | 'mute' } | null {
  const n = daysUntil(s);
  if (n === null) return null;
  if (n < 0) return { label: `En retard ${-n} j`, tone: 'red' };
  if (n === 0) return { label: "Aujourd'hui", tone: 'red' };
  if (n === 1) return { label: 'Demain', tone: 'warning' };
  return { label: `J-${n}`, tone: n <= 3 ? 'warning' : 'info' };
}

/** "08/12/2026 14:30" à partir d'une date SQLite UTC. */
export function dateTime(s: string | null | undefined) {
  const d = sqlDate(s);
  return d ? d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
}
