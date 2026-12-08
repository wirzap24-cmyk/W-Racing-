import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useState } from 'react';
import { Celebration } from '../components/ui';
import { listCheckins, toggleCheckin, type Habit } from '../db/db';
import { currentStreak, milestoneMessage, streakLabel, todayKey } from './logic';

/**
 * Coche / décoche un jour et fête les paliers de série (7 jours, 21 jours…).
 * Renvoie la fonction `toggle` et l'élément de célébration à placer dans l'écran.
 */
export function useCheckin(onChanged: () => void) {
  const db = useSQLiteContext();
  const [party, setParty] = useState<{ title: string; message: string; color: string } | null>(null);

  const toggle = useCallback(
    async (habit: Habit, day = todayKey()) => {
      const nowDone = await toggleCheckin(db, habit.id, day);
      onChanged();
      if (!nowDone) return;
      const days = new Set((await listCheckins(db, habit.id)).map((c) => c.day));
      const streak = currentStreak(habit.frequency, days, todayKey());
      const message = milestoneMessage(streak);
      if (message) setParty({ title: `${streakLabel(streak)} !`, message: `${habit.name} — ${message}`, color: habit.color });
    },
    [db, onChanged],
  );

  const celebration = (
    <Celebration visible={!!party} color={party?.color ?? '#1F7A5C'} title={party?.title ?? ''} message={party?.message ?? ''} onClose={() => setParty(null)} />
  );

  return { toggle, celebration };
}
