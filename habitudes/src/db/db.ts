import type { SQLiteDatabase } from 'expo-sqlite';
import type { Frequency } from '../lib/logic';
import { todayKey } from '../lib/logic';

export const DB_NAME = 'elan.db';
const SCHEMA_VERSION = 1;

export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= SCHEMA_VERSION) return;
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      why TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'leaf',
      color TEXT NOT NULL DEFAULT '#1F7A5C',
      freq_kind TEXT NOT NULL DEFAULT 'daily',
      freq_days TEXT NOT NULL DEFAULT '',
      freq_times INTEGER NOT NULL DEFAULT 3,
      reminder TEXT,
      notification_ids TEXT NOT NULL DEFAULT '[]',
      program_id TEXT,
      program_start TEXT,
      archived INTEGER NOT NULL DEFAULT 0,
      position INTEGER NOT NULL DEFAULT 0,
      created_on TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      day TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (habit_id, day)
    );
    CREATE INDEX IF NOT EXISTS checkins_day ON checkins(day);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    PRAGMA user_version = ${SCHEMA_VERSION};
  `);
}

// ---------- Types ----------
export type Habit = {
  id: number;
  name: string;
  why: string;
  icon: string;
  color: string;
  frequency: Frequency;
  reminder: string | null; // « HH:MM »
  notificationIds: string[];
  programId: string | null;
  programStart: string | null;
  archived: boolean;
  position: number;
  createdOn: string;
};

export type Checkin = { id: number; habit_id: number; day: string; note: string };

export type HabitInput = {
  name: string;
  why: string;
  icon: string;
  color: string;
  frequency: Frequency;
  reminder: string | null;
  programId?: string | null;
  programStart?: string | null;
};

type HabitRow = {
  id: number;
  name: string;
  why: string;
  icon: string;
  color: string;
  freq_kind: string;
  freq_days: string;
  freq_times: number;
  reminder: string | null;
  notification_ids: string;
  program_id: string | null;
  program_start: string | null;
  archived: number;
  position: number;
  created_on: string;
};

function toFrequency(r: HabitRow): Frequency {
  if (r.freq_kind === 'weekdays') return { kind: 'weekdays', days: r.freq_days.split(',').filter(Boolean).map(Number) };
  if (r.freq_kind === 'weekly') return { kind: 'weekly', times: r.freq_times };
  return { kind: 'daily' };
}

function toHabit(r: HabitRow): Habit {
  let ids: string[] = [];
  try {
    ids = JSON.parse(r.notification_ids);
  } catch {}
  return {
    id: r.id,
    name: r.name,
    why: r.why,
    icon: r.icon,
    color: r.color,
    frequency: toFrequency(r),
    reminder: r.reminder,
    notificationIds: ids,
    programId: r.program_id,
    programStart: r.program_start,
    archived: !!r.archived,
    position: r.position,
    createdOn: r.created_on,
  };
}

function freqColumns(f: Frequency) {
  return {
    kind: f.kind,
    days: f.kind === 'weekdays' ? f.days.join(',') : '',
    times: f.kind === 'weekly' ? f.times : 3,
  };
}

// ---------- Habitudes ----------
export async function listHabits(db: SQLiteDatabase, archived = false): Promise<Habit[]> {
  const rows = await db.getAllAsync<HabitRow>('SELECT * FROM habits WHERE archived = ? ORDER BY position, id', archived ? 1 : 0);
  return rows.map(toHabit);
}

export async function getHabit(db: SQLiteDatabase, id: number): Promise<Habit | null> {
  const r = await db.getFirstAsync<HabitRow>('SELECT * FROM habits WHERE id = ?', id);
  return r ? toHabit(r) : null;
}

export async function createHabit(db: SQLiteDatabase, h: HabitInput): Promise<number> {
  const f = freqColumns(h.frequency);
  const pos = await db.getFirstAsync<{ p: number }>('SELECT COALESCE(MAX(position), 0) + 1 AS p FROM habits');
  const res = await db.runAsync(
    `INSERT INTO habits (name, why, icon, color, freq_kind, freq_days, freq_times, reminder, program_id, program_start, position, created_on)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    h.name.trim(),
    h.why.trim(),
    h.icon,
    h.color,
    f.kind,
    f.days,
    f.times,
    h.reminder,
    h.programId ?? null,
    h.programStart ?? null,
    pos?.p ?? 1,
    todayKey(),
  );
  return res.lastInsertRowId;
}

export async function updateHabit(db: SQLiteDatabase, id: number, h: HabitInput) {
  const f = freqColumns(h.frequency);
  await db.runAsync(
    'UPDATE habits SET name = ?, why = ?, icon = ?, color = ?, freq_kind = ?, freq_days = ?, freq_times = ?, reminder = ? WHERE id = ?',
    h.name.trim(),
    h.why.trim(),
    h.icon,
    h.color,
    f.kind,
    f.days,
    f.times,
    h.reminder,
    id,
  );
}

export async function setNotificationIds(db: SQLiteDatabase, id: number, ids: string[]) {
  await db.runAsync('UPDATE habits SET notification_ids = ? WHERE id = ?', JSON.stringify(ids), id);
}

export async function setArchived(db: SQLiteDatabase, id: number, archived: boolean) {
  await db.runAsync('UPDATE habits SET archived = ? WHERE id = ?', archived ? 1 : 0, id);
}

export async function deleteHabit(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM habits WHERE id = ?', id);
}

export async function moveHabit(db: SQLiteDatabase, habits: Habit[], index: number, dir: -1 | 1) {
  const j = index + dir;
  if (j < 0 || j >= habits.length) return;
  const order = habits.map((h) => h.id);
  [order[index], order[j]] = [order[j], order[index]];
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < order.length; i++) await db.runAsync('UPDATE habits SET position = ? WHERE id = ?', i + 1, order[i]);
  });
}

// ---------- Validations ----------
export async function checkinsByHabit(db: SQLiteDatabase): Promise<Map<number, Set<string>>> {
  const rows = await db.getAllAsync<{ habit_id: number; day: string }>('SELECT habit_id, day FROM checkins');
  const map = new Map<number, Set<string>>();
  for (const r of rows) {
    if (!map.has(r.habit_id)) map.set(r.habit_id, new Set());
    map.get(r.habit_id)!.add(r.day);
  }
  return map;
}

export async function listCheckins(db: SQLiteDatabase, habitId: number): Promise<Checkin[]> {
  return db.getAllAsync<Checkin>('SELECT id, habit_id, day, note FROM checkins WHERE habit_id = ? ORDER BY day DESC', habitId);
}

/** Coche ou décoche un jour. Renvoie `true` si le jour est désormais validé. */
export async function toggleCheckin(db: SQLiteDatabase, habitId: number, day: string): Promise<boolean> {
  const existing = await db.getFirstAsync<{ id: number }>('SELECT id FROM checkins WHERE habit_id = ? AND day = ?', habitId, day);
  if (existing) {
    await db.runAsync('DELETE FROM checkins WHERE id = ?', existing.id);
    return false;
  }
  await db.runAsync('INSERT INTO checkins (habit_id, day) VALUES (?, ?)', habitId, day);
  return true;
}

export async function setCheckinNote(db: SQLiteDatabase, habitId: number, day: string, note: string) {
  await db.runAsync(
    `INSERT INTO checkins (habit_id, day, note) VALUES (?, ?, ?)
     ON CONFLICT(habit_id, day) DO UPDATE SET note = excluded.note`,
    habitId,
    day,
    note.trim(),
  );
}

// ---------- Réglages & données ----------
export async function getSetting(db: SQLiteDatabase, key: string, fallback = ''): Promise<string> {
  const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return r?.value ?? fallback;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string) {
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

export async function exportAll(db: SQLiteDatabase) {
  return {
    app: 'Élan',
    exported_at: new Date().toISOString(),
    habits: await db.getAllAsync('SELECT * FROM habits ORDER BY id'),
    checkins: await db.getAllAsync('SELECT habit_id, day, note FROM checkins ORDER BY habit_id, day'),
  };
}

export async function wipeAll(db: SQLiteDatabase) {
  await db.execAsync('DELETE FROM checkins; DELETE FROM habits; DELETE FROM settings;');
}
