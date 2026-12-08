import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, EmptyState, HabitIcon, Screen, Txt } from '../components/ui';
import { describeFrequency, streakLabel } from '../lib/logic';
import { loadSummaries } from '../lib/summary';
import { useFocusData } from '../lib/useData';
import { colors, radius, space } from '../theme';

export default function Archives() {
  const { data } = useFocusData((db) => loadSummaries(db, true));
  return (
    <Screen>
      {data && data.length === 0 ? (
        <Card>
          <EmptyState icon="archive-outline" title="Aucune habitude archivée" text="Archivez une habitude depuis sa fiche pour la mettre en pause sans perdre son historique." />
        </Card>
      ) : null}
      {data?.map((s) => (
        <Pressable key={s.habit.id} onPress={() => router.push(`/habitude/${s.habit.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
          <HabitIcon icon={s.habit.icon} color={s.habit.color} />
          <View style={{ flex: 1 }}>
            <Txt variant="h3">{s.habit.name}</Txt>
            <Txt variant="small" color={colors.textDim}>
              {`${describeFrequency(s.habit.frequency)} · ${s.total} validations · meilleure série ${streakLabel(s.best)}`}
            </Txt>
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, borderWidth: 1, borderColor: colors.border },
});
