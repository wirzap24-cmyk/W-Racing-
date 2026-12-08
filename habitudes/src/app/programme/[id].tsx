import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { getProgram } from '../../catalog';
import { Button, Card, Row, Screen, Txt } from '../../components/ui';
import { listHabits } from '../../db/db';
import { programDay, todayKey } from '../../lib/logic';
import { useFocusData } from '../../lib/useData';
import { colors, radius, space } from '../../theme';

export default function ProgramDetail() {
  const id = useLocalSearchParams<{ id: string }>().id;
  const program = getProgram(id);
  const { data: running } = useFocusData(async (db) => (await listHabits(db)).find((h) => h.programId === id) ?? null, [id]);

  if (!program) {
    return (
      <Screen>
        <Txt>Programme introuvable.</Txt>
      </Screen>
    );
  }
  const day = running?.programStart ? programDay(running.programStart, todayKey()) : null;

  return (
    <Screen
      footer={
        <View style={styles.footer}>
          {running ? (
            <Button label="Voir ma progression" icon="arrow-forward" color={program.color} onPress={() => router.push(`/habitude/${running.id}`)} />
          ) : (
            <Button label="Commencer ce programme" icon="play" color={program.color} onPress={() => router.push({ pathname: '/habitude/edit', params: { program: program.id } })} />
          )}
        </View>
      }
    >
      <View style={[styles.hero, { backgroundColor: program.color }]}>
        <View style={styles.heroIcon}>
          <Ionicons name={program.icon} size={34} color={colors.white} />
        </View>
        <Txt variant="h1" color={colors.white}>
          {program.title}
        </Txt>
        <Txt variant="small" color="rgba(255,255,255,0.9)">
          {program.tagline}
        </Txt>
      </View>

      <Txt style={{ lineHeight: 22 }}>{program.description}</Txt>
      {running && day ? (
        <Card style={{ backgroundColor: program.color + '12', borderColor: program.color + '33' }}>
          <Txt variant="h3">{day > program.steps.length ? 'Programme terminé 🎉' : `En cours · jour ${day} sur ${program.steps.length}`}</Txt>
        </Card>
      ) : null}

      <View style={{ gap: 0 }}>
        {program.steps.map((s, i) => {
          const current = day === i + 1;
          const past = day !== null && i + 1 < day;
          return (
            <Row key={i} style={{ alignItems: 'stretch', gap: space.md }}>
              <View style={{ alignItems: 'center', width: 30 }}>
                <View style={[styles.bullet, { borderColor: program.color }, (past || current) && { backgroundColor: program.color }]}>
                  {past ? <Ionicons name="checkmark" size={14} color={colors.white} /> : <Txt variant="tiny" color={current ? colors.white : program.color}>{i + 1}</Txt>}
                </View>
                {i < program.steps.length - 1 ? <View style={[styles.line, { backgroundColor: program.color + '40' }]} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: space.lg, gap: 2 }}>
                <Txt variant="tiny" color={program.color}>
                  JOUR {i + 1}
                </Txt>
                <Txt variant="small" style={{ lineHeight: 19, fontWeight: current ? '700' : '500' }}>
                  {s}
                </Txt>
              </View>
            </Row>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { padding: space.lg, paddingTop: space.sm, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  hero: { borderRadius: radius.xl, padding: space.xl, gap: 6 },
  heroIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  bullet: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  line: { flex: 1, width: 2, marginVertical: 2 },
});
