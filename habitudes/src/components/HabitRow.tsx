import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { HabitSummary } from '../lib/summary';
import { describeFrequency, todayKey, weekKeys } from '../lib/logic';
import { colors, font, radius, space } from '../theme';
import { CheckButton, HabitIcon, Row, StreakBadge } from './ui';

const LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Ligne « Aujourd'hui » : icône, nom, série, semaine en cours et bouton de validation. */
export function HabitRow({ s, onToggle }: { s: HabitSummary; onToggle: () => void }) {
  const { habit } = s;
  const today = todayKey();
  const week = weekKeys(today);
  const subtitle =
    s.program && s.programDay && s.programDay <= s.program.steps.length
      ? `Jour ${s.programDay}/${s.program.steps.length} · ${s.program.title}`
      : habit.frequency.kind === 'weekly'
        ? `${s.weekCount}/${habit.frequency.times} cette semaine`
        : describeFrequency(habit.frequency);

  return (
    <Pressable onPress={() => router.push(`/habitude/${habit.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
      <HabitIcon icon={habit.icon} color={habit.color} />
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={[font.h3, { color: colors.text }, s.doneToday && styles.done]} numberOfLines={1}>
          {habit.name}
        </Text>
        <Row style={{ gap: 6 }}>
          <StreakBadge value={s.streak.value} unit={s.streak.unit} />
          <Text style={[font.small, { color: colors.textDim, flexShrink: 1 }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </Row>
        <Row style={{ gap: 4 }}>
          {week.map((k, i) => {
            const on = s.days.has(k);
            const isToday = k === today;
            return (
              <View key={k} style={[styles.dot, on && { backgroundColor: habit.color, borderColor: habit.color }, isToday && !on && { borderColor: habit.color }]}>
                <Text style={[styles.dotText, on && { color: colors.white }, k > today && { color: colors.border }]}>{LETTERS[i]}</Text>
              </View>
            );
          })}
        </Row>
      </View>
      <CheckButton done={s.doneToday} color={habit.color} onPress={onToggle} label={`Valider ${habit.name}`} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  done: { color: colors.textDim },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontSize: 9, fontWeight: '800', color: colors.textMute },
});
