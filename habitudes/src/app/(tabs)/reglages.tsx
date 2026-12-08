import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import type { IconName } from '../../catalog';
import { Card, HabitIcon, IconButton, Row, Screen, SectionTitle, Txt } from '../../components/ui';
import { exportAll, listHabits, moveHabit, wipeAll } from '../../db/db';
import { confirm, notify } from '../../lib/dialog';
import { cancelReminders } from '../../lib/reminders';
import { useFocusData } from '../../lib/useData';
import { colors, radius, space } from '../../theme';

export default function Settings() {
  const { data, reload, db } = useFocusData(async (db) => ({
    habits: await listHabits(db),
    archived: (await listHabits(db, true)).length,
  }));

  const exportData = async () => {
    const json = JSON.stringify(await exportAll(db), null, 2);
    const name = `elan-export-${new Date().toISOString().slice(0, 10)}.json`;
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = name;
      a.click();
      return;
    }
    const file = new File(Paths.cache, name);
    if (file.exists) file.delete();
    file.create();
    await file.write(json);
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Exporter mes habitudes' });
    else notify('Export prêt', file.uri);
  };

  const wipe = async () => {
    if (!(await confirm('Tout effacer ?', 'Toutes les habitudes, validations et notes seront supprimées de ce téléphone. Cette action est irréversible.', 'Tout effacer'))) return;
    const all = [...(await listHabits(db)), ...(await listHabits(db, true))];
    await cancelReminders(all.flatMap((h) => h.notificationIds));
    await wipeAll(db);
    reload();
  };

  return (
    <Screen edges={['top']}>
      <Txt variant="display">Réglages</Txt>

      <SectionTitle>Ordre des habitudes</SectionTitle>
      {data?.habits.length ? (
        <Card style={{ padding: space.sm, gap: 0 }}>
          {data.habits.map((h, i) => (
            <Row key={h.id} style={[styles.order, i > 0 && styles.sep]}>
              <HabitIcon icon={h.icon} color={h.color} size={32} />
              <Txt variant="h3" numberOfLines={1} style={{ flex: 1 }}>
                {h.name}
              </Txt>
              <IconButton icon="chevron-up" label="Monter" color={i === 0 ? colors.border : colors.textDim} onPress={() => moveHabit(db, data.habits, i, -1).then(reload)} />
              <IconButton icon="chevron-down" label="Descendre" color={i === data.habits.length - 1 ? colors.border : colors.textDim} onPress={() => moveHabit(db, data.habits, i, 1).then(reload)} />
            </Row>
          ))}
        </Card>
      ) : (
        <Txt variant="small" color={colors.textMute}>
          Aucune habitude active.
        </Txt>
      )}

      <SectionTitle>Données</SectionTitle>
      <Card style={{ padding: 0, gap: 0 }}>
        <Item icon="archive-outline" label="Habitudes archivées" detail={data ? String(data.archived) : ''} onPress={() => router.push('/archives')} />
        <Item icon="download-outline" label="Exporter mes données (JSON)" onPress={exportData} separator />
        <Item icon="trash-outline" label="Tout effacer" danger onPress={wipe} separator />
      </Card>

      <SectionTitle>À propos</SectionTitle>
      <Card>
        <Row>
          <Ionicons name="lock-closed" size={18} color={colors.primary} />
          <Txt variant="h3">Vos données restent sur votre téléphone</Txt>
        </Row>
        <Txt variant="small" color={colors.textDim} style={{ lineHeight: 19 }}>
          Élan fonctionne sans compte et sans serveur : habitudes, validations et notes sont enregistrées uniquement sur cet appareil. Les rappels sont des notifications locales.
        </Txt>
        <Txt variant="small" color={colors.textMute}>
          Élan · version 1.0
        </Txt>
      </Card>
    </Screen>
  );
}

function Item({ icon, label, detail, onPress, danger, separator }: { icon: IconName; label: string; detail?: string; onPress: () => void; danger?: boolean; separator?: boolean }) {
  const c = danger ? colors.danger : colors.text;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, separator && styles.sep, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={c} />
      <Txt style={{ flex: 1 }} color={c}>
        {label}
      </Txt>
      {detail ? <Txt color={colors.textMute}>{detail}</Txt> : null}
      {!danger ? <Ionicons name="chevron-forward" size={18} color={colors.textMute} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  order: { paddingVertical: 6, paddingHorizontal: space.sm },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, height: 54 },
  wrap: { borderRadius: radius.lg },
});
