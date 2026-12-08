import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fromKey, isScheduled, monthGrid, monthLabel, todayKey, type Frequency } from '../lib/logic';
import { colors, font, space } from '../theme';
import { IconButton, Row, tap } from './ui';

const HEAD = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Calendrier mensuel : touchez un jour passé pour le cocher ou le décocher. */
export function Calendar({
  days,
  color,
  frequency,
  createdOn,
  notes,
  onToggle,
}: {
  days: Set<string>;
  color: string;
  frequency: Frequency;
  createdOn: string;
  notes: Set<string>;
  onToggle: (day: string) => void;
}) {
  const today = todayKey();
  const t = fromKey(today);
  const [ym, setYm] = useState({ y: t.getFullYear(), m: t.getMonth() });
  const shift = (n: number) => {
    const d = new Date(ym.y, ym.m + n, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  const isCurrent = ym.y === t.getFullYear() && ym.m === t.getMonth();

  return (
    <View style={{ gap: space.sm }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" label="Mois précédent" onPress={() => shift(-1)} />
        <Text style={[font.h3, { color: colors.text }]}>{monthLabel(ym.y, ym.m)}</Text>
        <IconButton icon="chevron-forward" label="Mois suivant" onPress={() => shift(1)} color={isCurrent ? colors.border : colors.text} />
      </Row>
      <View style={styles.week}>
        {HEAD.map((h, i) => (
          <Text key={i} style={styles.head}>
            {h}
          </Text>
        ))}
      </View>
      {monthGrid(ym.y, ym.m).map((row, i) => (
        <View key={i} style={styles.week}>
          {row.map((k, j) => {
            if (!k) return <View key={j} style={styles.cell} />;
            const done = days.has(k);
            const future = k > today;
            const planned = isScheduled(frequency, k) && k >= createdOn && !future;
            return (
              <Pressable
                key={k}
                disabled={future}
                accessibilityLabel={`${k}${done ? ', validé' : ''}`}
                onPress={() => {
                  tap();
                  onToggle(k);
                }}
                style={styles.cell}
              >
                <View
                  style={[
                    styles.day,
                    done && { backgroundColor: color },
                    !done && planned && frequency.kind !== 'weekly' && { backgroundColor: color + '14' },
                    k === today && !done && { borderWidth: 2, borderColor: color },
                  ]}
                >
                  <Text style={[styles.num, done && { color: colors.white, fontWeight: '800' }, future && { color: colors.border }]}>{Number(k.slice(8))}</Text>
                  {notes.has(k) ? <View style={[styles.noteDot, { backgroundColor: done ? colors.white : color }]} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  head: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: colors.textMute },
  cell: { flex: 1, aspectRatio: 1, padding: 3 },
  day: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  num: { fontSize: 14, color: colors.text, fontVariant: ['tabular-nums'] },
  noteDot: { position: 'absolute', bottom: 5, width: 4, height: 4, borderRadius: 2 },
});
