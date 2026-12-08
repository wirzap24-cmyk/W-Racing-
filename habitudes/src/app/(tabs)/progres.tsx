import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, EmptyState, HabitIcon, Row, Screen, SectionTitle, StreakBadge, Txt } from '../../components/ui';
import { addDays, isScheduled, shortDate, startOfWeek, todayKey } from '../../lib/logic';
import { loadSummaries, type HabitSummary } from '../../lib/summary';
import { useFocusData } from '../../lib/useData';
import { colors, radius, space } from '../../theme';

const WEEKS = 17;

function computeOverview(list: HabitSummary[]) {
  const today = todayKey();
  const counts = new Map<string, number>();
  for (const s of list) for (const d of s.days) counts.set(d, (counts.get(d) ?? 0) + 1);

  // Journées parfaites (30 derniers jours) : toutes les habitudes prévues ce jour-là ont été validées.
  let perfect = 0;
  for (let i = 0; i < 30; i++) {
    const d = addDays(today, -i);
    const planned = list.filter((s) => s.habit.frequency.kind !== 'weekly' && s.habit.createdOn <= d && isScheduled(s.habit.frequency, d));
    if (planned.length && planned.every((s) => s.days.has(d))) perfect++;
  }

  const weekStart = startOfWeek(today);
  let thisWeek = 0;
  for (let i = 0; i < 7; i++) thisWeek += counts.get(addDays(weekStart, i)) ?? 0;

  const start = addDays(weekStart, -7 * (WEEKS - 1));
  const grid = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const max = Math.max(1, ...grid.flat().map((k) => counts.get(k) ?? 0));
  const total = list.reduce((n, s) => n + s.total, 0);

  return { counts, perfect, thisWeek, grid, max, total, start, today };
}

export default function Progress() {
  const { data } = useFocusData(loadSummaries);
  if (!data) return <Screen edges={['top']}>{null}</Screen>;
  const o = computeOverview(data);
  const sorted = [...data].sort((a, b) => b.streak.value - a.streak.value);

  return (
    <Screen edges={['top']}>
      <Txt variant="display">Progrès</Txt>

      {data.length === 0 ? (
        <Card>
          <EmptyState icon="stats-chart" title="Pas encore de statistiques" text="Créez une habitude et validez-la : vos séries et votre régularité s'afficheront ici." />
        </Card>
      ) : (
        <>
          <View style={styles.tiles}>
            <Tile value={o.thisWeek} label="Validations cette semaine" accent />
            <Tile value={o.perfect} label="Journées parfaites (30 j)" />
            <Tile value={o.total} label="Validations au total" />
            <Tile value={Math.max(0, ...data.map((s) => s.best.value))} label="Plus longue série" />
          </View>

          <Card>
            <Txt variant="h3">Régularité</Txt>
            <Txt variant="small" color={colors.textDim}>
              {`${WEEKS} dernières semaines · depuis le ${shortDate(o.start)}`}
            </Txt>
            <View style={styles.heat}>
              {o.grid.map((week, w) => (
                <View key={w} style={{ flex: 1, gap: 3 }}>
                  {week.map((k) => {
                    const c = o.counts.get(k) ?? 0;
                    const future = k > o.today;
                    return (
                      <View
                        key={k}
                        accessibilityLabel={`${k} : ${c} validation(s)`}
                        style={[styles.cell, { backgroundColor: future ? 'transparent' : c ? colors.primary : colors.surfaceAlt, opacity: c ? 0.3 + 0.7 * (c / o.max) : 1 }]}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
            <Row style={{ justifyContent: 'flex-end', gap: 4 }}>
              <Txt variant="small" color={colors.textMute}>
                Moins
              </Txt>
              {[0, 0.35, 0.6, 1].map((v) => (
                <View key={v} style={[styles.legend, { backgroundColor: v ? colors.primary : colors.surfaceAlt, opacity: v ? 0.3 + 0.7 * v : 1 }]} />
              ))}
              <Txt variant="small" color={colors.textMute}>
                Plus
              </Txt>
            </Row>
          </Card>

          <SectionTitle>Par habitude · réussite sur 30 jours</SectionTitle>
          {sorted.map((s) => (
            <Pressable key={s.habit.id} onPress={() => router.push(`/habitude/${s.habit.id}`)} style={({ pressed }) => [styles.habit, pressed && { opacity: 0.8 }]}>
              <HabitIcon icon={s.habit.icon} color={s.habit.color} size={38} />
              <View style={{ flex: 1, gap: 6 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt variant="h3" numberOfLines={1} style={{ flex: 1 }}>
                    {s.habit.name}
                  </Txt>
                  <StreakBadge value={s.streak.value} unit={s.streak.unit} />
                </Row>
                <Row>
                  <View style={styles.bar}>
                    <View style={[styles.barFill, { width: `${Math.round(s.rate * 100)}%`, backgroundColor: s.habit.color }]} />
                  </View>
                  <Txt variant="small" color={colors.textDim} style={{ width: 42, textAlign: 'right' }}>
                    {Math.round(s.rate * 100)} %
                  </Txt>
                </Row>
              </View>
            </Pressable>
          ))}
        </>
      )}
    </Screen>
  );
}

function Tile({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  return (
    <View style={[styles.tile, accent && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
      <Txt variant="display" color={accent ? colors.white : colors.text}>
        {value}
      </Txt>
      <Txt variant="small" color={accent ? 'rgba(255,255,255,0.85)' : colors.textDim}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexBasis: '45%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, borderWidth: 1, borderColor: colors.border },
  heat: { flexDirection: 'row', gap: 3, marginTop: space.sm },
  cell: { aspectRatio: 1, borderRadius: 3 },
  legend: { width: 11, height: 11, borderRadius: 2 },
  habit: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, borderWidth: 1, borderColor: colors.border },
  bar: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
});
