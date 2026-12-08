import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { HABIT_ICONS, SUGGESTIONS, getProgram, type Suggestion } from '../../catalog';
import { Button, Chip, Field, HabitIcon, Label, Row, Screen, SectionTitle, Stepper, Txt, tap } from '../../components/ui';
import { createHabit, getHabit, setNotificationIds, updateHabit, type HabitInput } from '../../db/db';
import { describeFrequency, todayKey, type Frequency } from '../../lib/logic';
import { notify as alert } from '../../lib/dialog';
import { remindersSupported, scheduleReminders } from '../../lib/reminders';
import { colors, habitColors, radius, space } from '../../theme';

const WEEK = [1, 2, 3, 4, 5, 6, 0];
const WEEK_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const pad = (n: number) => String(n).padStart(2, '0');

export default function EditHabit() {
  const params = useLocalSearchParams<{ id?: string; program?: string; suggestion?: string }>();
  const id = params.id ? Number(params.id) : null;
  const program = getProgram(params.program);
  const db = useSQLiteContext();

  const [name, setName] = useState(program?.habitName ?? '');
  const [why, setWhy] = useState(program ? program.title : '');
  const [icon, setIcon] = useState<string>(program?.icon ?? 'leaf');
  const [color, setColor] = useState(program?.color ?? habitColors[0]);
  const [kind, setKind] = useState<Frequency['kind']>('daily');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [times, setTimes] = useState(3);
  const [reminderOn, setReminderOn] = useState(false);
  const [hour, setHour] = useState(8);
  const [minute, setMinute] = useState(0);
  const [notificationIds, setIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const s = SUGGESTIONS.flatMap((c) => c.items).find((x) => x.name === params.suggestion);
    if (s && !id) applySuggestion(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.suggestion]);

  useEffect(() => {
    if (!id) return;
    getHabit(db, id).then((h) => {
      if (!h) return;
      setName(h.name);
      setWhy(h.why);
      setIcon(h.icon);
      setColor(h.color);
      setKind(h.frequency.kind);
      if (h.frequency.kind === 'weekdays') setDays(h.frequency.days);
      if (h.frequency.kind === 'weekly') setTimes(h.frequency.times);
      if (h.reminder) {
        const [hh, mm] = h.reminder.split(':').map(Number);
        setReminderOn(true);
        setHour(hh);
        setMinute(mm);
      }
      setIds(h.notificationIds);
    });
  }, [db, id]);

  const frequency: Frequency = kind === 'weekdays' ? { kind, days } : kind === 'weekly' ? { kind, times } : { kind: 'daily' };

  const applySuggestion = (s: Suggestion) => {
    setName(s.name);
    setWhy(s.why);
    setIcon(s.icon);
    setColor(s.color);
    setKind(s.frequency.kind);
    if (s.frequency.kind === 'weekdays') setDays(s.frequency.days);
    if (s.frequency.kind === 'weekly') setTimes(s.frequency.times);
  };

  const save = async () => {
    if (!name.trim()) return alert('Nom manquant', 'Donnez un nom à votre habitude.');
    if (kind === 'weekdays' && days.length === 0) return alert('Aucun jour choisi', 'Sélectionnez au moins un jour.');
    setSaving(true);
    try {
      const input: HabitInput = {
        name,
        why,
        icon,
        color,
        frequency,
        reminder: reminderOn ? `${pad(hour)}:${pad(minute)}` : null,
        programId: program?.id ?? null,
        programStart: program ? todayKey() : null,
      };
      let habitId = id;
      if (habitId) await updateHabit(db, habitId, input);
      else habitId = await createHabit(db, input);
      try {
        const ids = await scheduleReminders({ id: habitId, name: input.name, why: input.why, frequency, reminder: input.reminder, notificationIds });
        await setNotificationIds(db, habitId, ids);
      } catch (e) {
        alert('Rappel non programmé', (e as Error).message);
      }
      if (router.canDismiss()) router.dismiss();
      else router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<View style={styles.footer}><Button label={id ? 'Enregistrer' : program ? 'Commencer le programme' : 'Créer l’habitude'} color={color} onPress={save} disabled={saving} /></View>}>
      <Stack.Screen options={{ title: id ? 'Modifier' : program ? program.title : 'Nouvelle habitude' }} />

      <Row style={{ gap: space.md }}>
        <HabitIcon icon={icon} color={color} size={56} />
        <View style={{ flex: 1 }}>
          <Txt variant="h2" numberOfLines={1}>
            {name || 'Votre habitude'}
          </Txt>
          <Txt variant="small" color={colors.textDim}>
            {describeFrequency(frequency)}
            {reminderOn ? ` · rappel ${pad(hour)}:${pad(minute)}` : ''}
          </Txt>
        </View>
      </Row>

      <Field label="Nom" value={name} onChangeText={setName} placeholder="Ex. : Méditer 10 minutes" maxLength={60} autoFocus={!id && !program} />
      <Field label="Pourquoi ? (votre motivation)" value={why} onChangeText={setWhy} placeholder="Ex. : Être plus calme au travail" maxLength={140} />

      {!id && !program ? (
        <View style={{ gap: space.sm }}>
          <SectionTitle>Idées populaires</SectionTitle>
          <View style={styles.wrap}>
            {SUGGESTIONS.flatMap((c) => c.items).map((s) => (
              <Pressable key={s.name} onPress={() => { tap(); applySuggestion(s); }} style={({ pressed }) => [styles.suggestion, name === s.name && { borderColor: s.color }, pressed && { opacity: 0.7 }]}>
                <Ionicons name={s.icon} size={15} color={s.color} />
                <Txt variant="small">{s.name}</Txt>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={{ gap: space.sm }}>
        <Label>Fréquence</Label>
        <Row style={{ flexWrap: 'wrap' }}>
          <Chip label="Tous les jours" selected={kind === 'daily'} color={color} onPress={() => setKind('daily')} />
          <Chip label="Certains jours" selected={kind === 'weekdays'} color={color} onPress={() => setKind('weekdays')} />
          <Chip label="X fois / semaine" selected={kind === 'weekly'} color={color} onPress={() => setKind('weekly')} />
        </Row>
        {kind === 'weekdays' ? (
          <Row style={{ justifyContent: 'space-between' }}>
            {WEEK.map((d, i) => {
              const on = days.includes(d);
              return (
                <Pressable
                  key={d}
                  accessibilityLabel={`Jour ${WEEK_LETTERS[i]}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => { tap(); setDays(on ? days.filter((x) => x !== d) : [...days, d]); }}
                  style={[styles.day, on && { backgroundColor: color, borderColor: color }]}
                >
                  <Txt variant="h3" color={on ? colors.white : colors.textDim}>{WEEK_LETTERS[i]}</Txt>
                </Pressable>
              );
            })}
          </Row>
        ) : null}
        {kind === 'weekly' ? (
          <Row>
            <Stepper value={times} min={1} max={7} onChange={setTimes} />
            <Txt color={colors.textDim}>fois par semaine</Txt>
          </Row>
        ) : null}
      </View>

      <View style={{ gap: space.sm }}>
        <Label>Couleur</Label>
        <View style={styles.wrap}>
          {habitColors.map((c) => (
            <Pressable key={c} accessibilityLabel={`Couleur ${c}`} onPress={() => { tap(); setColor(c); }} style={[styles.color, { backgroundColor: c }, color === c && styles.colorOn]}>
              {color === c ? <Ionicons name="checkmark" size={18} color={colors.white} /> : null}
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: space.sm }}>
        <Label>Icône</Label>
        <View style={styles.wrap}>
          {HABIT_ICONS.map((ic) => (
            <Pressable key={ic} accessibilityLabel={`Icône ${ic}`} onPress={() => { tap(); setIcon(ic); }} style={[styles.icon, icon === ic && { backgroundColor: color + '22', borderColor: color }]}>
              <Ionicons name={ic} size={22} color={icon === ic ? color : colors.textDim} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.reminder}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Txt variant="h3">Rappel</Txt>
            <Txt variant="small" color={colors.textDim}>
              {remindersSupported ? 'Une notification à l’heure choisie, les jours prévus.' : 'Disponible sur iPhone et Android.'}
            </Txt>
          </View>
          <Switch value={reminderOn} onValueChange={setReminderOn} disabled={!remindersSupported} trackColor={{ true: color, false: colors.border }} thumbColor={colors.white} />
        </Row>
        {reminderOn ? (
          <Row style={{ gap: space.md }}>
            <Stepper value={hour} min={0} max={23} onChange={setHour} format={pad} />
            <Txt variant="h2">:</Txt>
            <Stepper value={minute / 5} min={0} max={11} onChange={(v) => setMinute(v * 5)} format={(v) => pad(v * 5)} />
          </Row>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { padding: space.lg, paddingTop: space.sm, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 34, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  day: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  color: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  colorOn: { borderWidth: 3, borderColor: colors.white, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  icon: { width: 46, height: 46, borderRadius: radius.md, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  reminder: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, borderWidth: 1, borderColor: colors.border },
});
