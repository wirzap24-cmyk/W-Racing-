import type { SQLiteDatabase } from 'expo-sqlite';
import { getProgram, type Program } from '../catalog';
import { checkinsByHabit, listHabits, type Habit } from '../db/db';
import { bestStreak, completionRate, countInWeek, currentStreak, isDueToday, programDay, todayKey, type Streak } from './logic';

export type HabitSummary = {
  habit: Habit;
  days: Set<string>;
  doneToday: boolean;
  due: boolean;
  streak: Streak;
  best: Streak;
  rate: number;
  total: number;
  weekCount: number;
  program?: Program;
  programDay?: number; // 1…n, ou > n si terminé
};

export function summarize(habit: Habit, days: Set<string>, today = todayKey()): HabitSummary {
  const program = getProgram(habit.programId);
  // Des jours peuvent être validés avant la date de création (rattrapage depuis le calendrier).
  let since = habit.createdOn;
  for (const d of days) if (d < since) since = d;
  return {
    habit,
    days,
    doneToday: days.has(today),
    due: isDueToday(habit.frequency, days, today),
    streak: currentStreak(habit.frequency, days, today),
    best: bestStreak(habit.frequency, days, today),
    rate: completionRate(habit.frequency, days, today, since),
    total: days.size,
    weekCount: countInWeek(days, today),
    program,
    programDay: program && habit.programStart ? programDay(habit.programStart, today) : undefined,
  };
}

export async function loadSummaries(db: SQLiteDatabase, archived = false): Promise<HabitSummary[]> {
  const [habits, map] = await Promise.all([listHabits(db, archived), checkinsByHabit(db)]);
  const today = todayKey();
  return habits.map((h) => summarize(h, map.get(h.id) ?? new Set(), today));
}
