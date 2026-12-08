import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Calendar } from '../../components/Calendar';
import { Button, Card, CheckButton, FadeIn, HabitIcon, IconButton, Row, Screen, SectionTitle, Sheet, Txt } from '../../components/ui';
import { deleteHabit, getHabit, listCheckins, setArchived, setCheckinNote, setNotificationIds } from '../../db/db';
import { confirm } from '../../lib/dialog';
import { describeFrequency, longDate, shortDate, streakLabel, todayKey } from '../../lib/logic';
import { cancelReminders, scheduleReminders } from '../../lib/reminders';
import { summarize } from '../../lib/summary';
import { useCheckin } from '../../lib/useCheckin';
import { useFocusData } from '../../lib/useData';
import { colors, font, radius, space } from '../../theme';

export default function HabitDetail() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data, reload, db } = useFocusData(
    async (db) => {
      const habit = await getHabit(db, id);
      if (!habit) return null;
      const checkins = await listCheckins(db, id);
      return { s: summarize(habit, new Set(checkins.map((c) => c.day))), checkins };
    },
    [id],
  );
  const onChanged = useCallback(() => {
    reload();
  }, [reload]);
  const { toggle, celebration } = useCheckin(onChanged);
  const [noteDay, setNoteDay] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [showSteps, setShowSteps] = useState(false);

  if (!data) return <Screen>{null}</Screen>;
  const { s, checkins } = data;
  const { habit } = s;
  const today = todayKey();
  const notes = checkins.filter((c) => c.note);

  const openNote = (day: string) => {
    setNoteText(checkins.find((c) => c.day === day)?.note ?? '');
    setNoteDay(day);
  };
  const saveNote = async () => {
    if (noteDay) await setCheckinNote(db, id, noteDay, noteText);
    setNoteDay(null);
    reload();
  };

  const archive = async () => {
    if (habit.archived) {
      await setArchived(db, id, false);
      const ids = await scheduleReminders(habit).catch(() => []);
      await setNotificationIds(db, id, ids);
      reload();
      return;
    }
    if (!(await confirm('Archiver cette habitude ?', 'Elle disparaît de la journée et ses rappels sont coupés. L’historique est conservé.', 'Archiver'))) return;
    await cancelReminders(habit.notificationIds);
    await setArchived(db, id, true);
    router.back();
  };
  const remove = async () => {
    if (!(await confirm('Supprimer définitivement ?', `« ${habit.name} » et tout son historique (${s.total} validation${s.total > 1 ? 's' : ''}) seront effacés.`, 'Supprimer'))) return;
    await cancelReminders(habit.notificationIds);
    await deleteHabit(db, id);
    router.back();
  };

  const step = s.program && s.programDay ? s.program.steps[s.programDay - 1] : undefined;
  const programDone = s.program && s.programDay && s.programDay > s.program.steps.length;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => <IconButton icon="create-outline" label="Modifier" onPress={() => router.push({ pathname: '/habitude/edit', params: { id } })} />,
        }}
      />

      <Row style={{ gap: space.md }}>
        <HabitIcon icon={habit.icon} color={habit.color} size={60} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="h1" numberOfLines={2}>
            {habit.name}
          </Txt>
          <Txt variant="small" color={colors.textDim}>
            {describeFrequency(habit.frequency)}
            {habit.reminder ? ` · rappel ${habit.reminder}` : ''}
            {habit.archived ? ' · archivée' : ''}
          </Txt>
        </View>
        <CheckButton done={s.doneToday} color={habit.color} size={54} onPress={() => toggle(habit, today)} label={`Valider ${habit.name} aujourd’hui`} />
      </Row>

      {habit.why ? (
        <Card style={{ backgroundColor: habit.color + '12', borderColor: habit.color + '33' }}>
          <Txt variant="tiny" color={habit.color}>
            MA MOTIVATION
          </Txt>
          <Txt style={{ lineHeight: 21 }}>{habit.why}</Txt>
        </Card>
      ) : null}

      <FadeIn style={styles.stats}>
        <Stat icon="flame" color={colors.flame} value={streakLabel(s.streak)} label="Série en cours" />
        <Stat icon="trophy" color="#C9A227" value={streakLabel(s.best)} label="Meilleure série" />
        <Stat icon="checkmark-done" color={habit.color} value={String(s.total)} label="Validations" />
        <Stat icon="pie-chart" color={habit.color} value={`${Math.round(s.rate * 100)} %`} label="Réussite (30 j)" />
      </FadeIn>

      {s.program ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="tiny" color={habit.color}>
              {programDone ? 'PROGRAMME TERMINÉ' : `PROGRAMME · JOUR ${s.programDay}/${s.program.steps.length}`}
            </Txt>
            <IconButton icon={showSteps ? 'chevron-up' : 'chevron-down'} label="Toutes les étapes" onPress={() => setShowSteps(!showSteps)} size={18} color={colors.textDim} />
          </Row>
          <Txt variant="h3">{s.program.title}</Txt>
          <Txt color={colors.textDim} style={{ lineHeight: 21 }}>
            {programDone ? 'Bravo, vous avez suivi toutes les étapes ! Continuez l’habitude à votre rythme.' : step}
          </Txt>
          <View style={styles.progress}>
            <View style={[styles.progressFill, { backgroundColor: habit.color, width: `${Math.min(100, ((s.programDay ?? 0) / s.program.steps.length) * 100)}%` }]} />
          </View>
          {showSteps
            ? s.program.steps.map((st, i) => (
                <Row key={i} style={{ alignItems: 'flex-start', opacity: i + 1 === s.programDay ? 1 : 0.6 }}>
                  <Txt variant="small" color={habit.color} style={{ width: 52, fontWeight: '800' }}>
                    Jour {i + 1}
                  </Txt>
                  <Txt variant="small" style={{ flex: 1, lineHeight: 18 }}>
                    {st}
                  </Txt>
                </Row>
              ))
            : null}
        </Card>
      ) : null}

      <Card>
        <Calendar days={s.days} color={habit.color} frequency={habit.frequency} createdOn={habit.createdOn} notes={new Set(notes.map((n) => n.day))} onToggle={(d) => toggle(habit, d)} />
        <Txt variant="small" color={colors.textMute} style={{ textAlign: 'center' }}>
          Touchez un jour pour le valider ou l’annuler.
        </Txt>
      </Card>

      <SectionTitle action={{ label: 'Écrire', onPress: () => openNote(today) }}>Journal</SectionTitle>
      {notes.length === 0 ? (
        <Txt variant="small" color={colors.textMute}>
          Notez ce que vous avez fait, ce qui a aidé ou ce que vous avez ressenti. Ces notes vous serviront à voir le chemin parcouru.
        </Txt>
      ) : (
        notes.map((n) => (
          <Card key={n.day} onPress={() => openNote(n.day)} style={{ gap: 4 }}>
            <Txt variant="tiny" color={habit.color}>
              {shortDate(n.day).toUpperCase()}
            </Txt>
            <Txt style={{ lineHeight: 21 }}>{n.note}</Txt>
          </Card>
        ))
      )}

      <View style={{ gap: space.sm, marginTop: space.lg }}>
        <Button label={habit.archived ? 'Réactiver' : 'Archiver'} icon={habit.archived ? 'refresh' : 'archive-outline'} variant="secondary" color={colors.text} onPress={archive} />
        <Button label="Supprimer" icon="trash-outline" variant="danger" onPress={remove} />
      </View>

      <Sheet visible={!!noteDay} onClose={() => setNoteDay(null)} title={noteDay ? `Note du ${longDate(noteDay)}` : ''}>
        <TextInput
          value={noteText}
          onChangeText={setNoteText}
          multiline
          autoFocus
          placeholder="Comment ça s'est passé ?"
          placeholderTextColor={colors.textMute}
          style={styles.note}
          maxLength={1000}
        />
        <Txt variant="small" color={colors.textMute}>
          Enregistrer une note valide aussi ce jour-là.
        </Txt>
        <Button label="Enregistrer" color={habit.color} onPress={saveNote} />
      </Sheet>

      {celebration}
    </Screen>
  );
}

function Stat({ icon, color, value, label }: { icon: keyof typeof Ionicons.glyphMap; color: string; value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={18} color={color} />
      <Txt variant="h2">{value}</Txt>
      <Txt variant="small" color={colors.textDim}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexBasis: '45%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: 3, borderWidth: 1, borderColor: colors.border },
  progress: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  note: { ...font.body, minHeight: 130, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, color: colors.text, textAlignVertical: 'top' },
});
