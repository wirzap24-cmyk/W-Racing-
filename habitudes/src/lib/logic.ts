// Logique pure (sans dépendance) : dates, fréquences, séries et statistiques.
// Les dates sont manipulées sous forme de clés locales « AAAA-MM-JJ ».

export type Frequency =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] } // 0 = dimanche … 6 = samedi
  | { kind: 'weekly'; times: number }; // X fois par semaine, n'importe quel jour

export type Streak = { value: number; unit: 'jour' | 'semaine' };

// ---------- Dates ----------
const pad = (n: number) => String(n).padStart(2, '0');

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // midi : évite les décalages d'heure d'été
}

export function todayKey(now = new Date()): string {
  return toKey(now);
}

export function addDays(key: string, n: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function weekday(key: string): number {
  return fromKey(key).getDay();
}

/** Lundi de la semaine (semaine à la française). */
export function startOfWeek(key: string): string {
  const wd = weekday(key);
  return addDays(key, wd === 0 ? -6 : 1 - wd);
}

export function diffDays(a: string, b: string): number {
  return Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86_400_000);
}

/** Les 7 clés de la semaine (lundi → dimanche) contenant `key`. */
export function weekKeys(key: string): string[] {
  const start = startOfWeek(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

// ---------- Fréquences ----------
export function isScheduled(freq: Frequency, key: string): boolean {
  if (freq.kind === 'weekdays') return freq.days.includes(weekday(key));
  return true;
}

export function countInWeek(checked: Set<string>, key: string): number {
  return weekKeys(key).filter((k) => checked.has(k)).length;
}

/** L'habitude est-elle à faire aujourd'hui ? (une habitude cochée aujourd'hui reste affichée) */
export function isDueToday(freq: Frequency, checked: Set<string>, today: string): boolean {
  if (checked.has(today)) return true;
  if (freq.kind === 'weekly') return countInWeek(checked, today) < freq.times;
  return isScheduled(freq, today);
}

const DAY_NAMES = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];

export function describeFrequency(freq: Frequency): string {
  if (freq.kind === 'daily') return 'Tous les jours';
  if (freq.kind === 'weekly') return `${freq.times} fois par semaine`;
  if (freq.days.length === 7) return 'Tous les jours';
  const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => freq.days.includes(d));
  if (ordered.join() === '1,2,3,4,5') return 'En semaine';
  if (ordered.join() === '6,0') return 'Le week-end';
  return ordered.map((d) => DAY_NAMES[d]).join(', ');
}

// ---------- Séries ----------
const MAX_LOOKBACK = 3660;

/** Série en cours. Le jour (ou la semaine) en cours ne casse pas la série tant qu'il n'est pas terminé. */
export function currentStreak(freq: Frequency, checked: Set<string>, today: string): Streak {
  if (freq.kind === 'weekly') {
    let week = startOfWeek(today);
    let value = 0;
    if (countInWeek(checked, week) < freq.times) week = addDays(week, -7);
    for (let i = 0; i < MAX_LOOKBACK / 7; i++) {
      if (countInWeek(checked, week) < freq.times) break;
      value++;
      week = addDays(week, -7);
    }
    return { value, unit: 'semaine' };
  }
  let day = today;
  if (!checked.has(day)) day = addDays(day, -1);
  let value = 0;
  for (let i = 0; i < MAX_LOOKBACK; i++, day = addDays(day, -1)) {
    if (!isScheduled(freq, day)) {
      if (checked.has(day)) value++; // bonus : un jour non prévu mais coché compte
      continue;
    }
    if (!checked.has(day)) break;
    value++;
  }
  return { value, unit: 'jour' };
}

/** Meilleure série depuis la première validation. */
export function bestStreak(freq: Frequency, checked: Set<string>, today: string): Streak {
  const keys = [...checked].sort();
  if (!keys.length) return { value: 0, unit: freq.kind === 'weekly' ? 'semaine' : 'jour' };
  let best = 0;
  let run = 0;
  if (freq.kind === 'weekly') {
    for (let w = startOfWeek(keys[0]); w <= today; w = addDays(w, 7)) {
      if (countInWeek(checked, w) >= freq.times) best = Math.max(best, ++run);
      else run = 0;
    }
    return { value: best, unit: 'semaine' };
  }
  for (let d = keys[0]; d <= today; d = addDays(d, 1)) {
    if (checked.has(d)) best = Math.max(best, ++run);
    else if (isScheduled(freq, d) && d !== today) run = 0;
  }
  return { value: best, unit: 'jour' };
}

/** Taux de réussite (0 → 1) sur les `days` derniers jours, sans remonter avant la création. */
export function completionRate(freq: Frequency, checked: Set<string>, today: string, createdKey: string, days = 30): number {
  let start = addDays(today, -(days - 1));
  if (createdKey > start) start = createdKey;
  if (freq.kind === 'weekly') {
    let done = 0;
    let goal = 0;
    for (let w = startOfWeek(start); w <= today; w = addDays(w, 7)) {
      const inRange = weekKeys(w).filter((k) => k >= start && k <= today);
      // Objectif proportionnel aux jours de la semaine réellement couverts.
      const target = Math.max(1, Math.round((freq.times * inRange.length) / 7));
      goal += target;
      done += Math.min(target, inRange.filter((k) => checked.has(k)).length);
    }
    return goal ? done / goal : 0;
  }
  let done = 0;
  let goal = 0;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    if (!isScheduled(freq, d)) continue;
    if (d === today && !checked.has(d)) continue; // la journée n'est pas finie
    goal++;
    if (checked.has(d)) done++;
  }
  return goal ? done / goal : 0;
}

export function streakLabel(s: Streak): string {
  return `${s.value} ${s.unit}${s.value > 1 ? 's' : ''}`;
}

/** Paliers fêtés lorsqu'ils sont atteints. */
export const MILESTONES = [3, 7, 14, 21, 30, 50, 66, 100, 150, 200, 365];

export function milestoneMessage(s: Streak): string | null {
  if (!MILESTONES.includes(s.value)) return null;
  if (s.unit === 'semaine') return `${s.value} semaines d'affilée. Quelle régularité !`;
  if (s.value === 21) return '21 jours : l’habitude commence à s’ancrer.';
  if (s.value === 66) return '66 jours : en moyenne, c’est le temps qu’il faut pour qu’une habitude devienne automatique.';
  if (s.value === 365) return 'Une année entière. Bravo !';
  return `${s.value} jours d'affilée. Continuez comme ça !`;
}

// ---------- Programmes ----------
/** Numéro du jour (1 = premier jour) d'un programme commencé à `startKey`. */
export function programDay(startKey: string, today: string): number {
  return diffDays(today, startKey) + 1;
}

// ---------- Mise en forme ----------
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

export function longDate(key: string): string {
  const d = fromKey(key);
  return `${DAYS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function monthLabel(year: number, month: number): string {
  const m = MONTHS[month];
  return `${m[0].toUpperCase()}${m.slice(1)} ${year}`;
}

const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function shortDate(key: string): string {
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

/** Grille du mois (semaines commençant le lundi), `null` pour les cases hors du mois. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = toKey(new Date(year, month, 1, 12));
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (weekday(first) + 6) % 7;
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let i = 0; i < daysInMonth; i++) cells.push(addDays(first, i));
  while (cells.length % 7) cells.push(null);
  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}
