import { router } from 'expo-router';
import React, { useCallback } from 'react';
import { View } from 'react-native';
import { HabitRow } from '../../components/HabitRow';
import { Button, Card, EmptyState, FadeIn, IconButton, Ring, Row, Screen, SectionTitle, Txt } from '../../components/ui';
import { capitalize, longDate, todayKey } from '../../lib/logic';
import { loadSummaries } from '../../lib/summary';
import { useCheckin } from '../../lib/useCheckin';
import { useFocusData } from '../../lib/useData';
import { colors } from '../../theme';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Bonne nuit';
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

export default function Today() {
  const { data, reload } = useFocusData(loadSummaries);
  const onChanged = useCallback(() => {
    reload();
  }, [reload]);
  const { toggle, celebration } = useCheckin(onChanged);

  const due = data?.filter((s) => s.due) ?? [];
  const later = data?.filter((s) => !s.due) ?? [];
  const done = due.filter((s) => s.doneToday).length;
  const allDone = due.length > 0 && done === due.length;

  return (
    <Screen edges={['top']}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Txt variant="small" color={colors.textDim}>
            {capitalize(longDate(todayKey()))}
          </Txt>
          <Txt variant="display">{greeting()}</Txt>
        </View>
        <IconButton icon="add-circle" size={34} color={colors.primary} label="Nouvelle habitude" onPress={() => router.push('/habitude/edit')} />
      </Row>

      {data && data.length === 0 ? (
        <Card>
          <EmptyState
            icon="leaf"
            title="Commencez petit"
            text="Choisissez une habitude simple, cochez-la chaque jour et regardez votre série grandir. Ou laissez-vous guider par un programme."
            action={{ label: 'Créer une habitude', onPress: () => router.push('/habitude/edit') }}
          />
          <Button label="Voir les programmes" variant="ghost" icon="compass" onPress={() => router.push('/programmes')} />
        </Card>
      ) : null}

      {due.length > 0 ? (
        <FadeIn>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <Ring progress={done / due.length} size={86} stroke={10}>
              <Txt variant="h2">
                {done}/{due.length}
              </Txt>
            </Ring>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt variant="h2">{allDone ? 'Journée parfaite !' : done === 0 ? 'C’est parti' : 'Bien avancé'}</Txt>
              <Txt variant="small" color={colors.textDim} style={{ lineHeight: 19 }}>
                {allDone
                  ? 'Toutes vos habitudes du jour sont validées. Revenez demain pour prolonger vos séries.'
                  : `Encore ${due.length - done} habitude${due.length - done > 1 ? 's' : ''} à valider aujourd’hui.`}
              </Txt>
            </View>
          </Card>
        </FadeIn>
      ) : null}

      {due.length > 0 ? <SectionTitle>À faire aujourd’hui</SectionTitle> : null}
      {due.map((s, i) => (
        <FadeIn key={s.habit.id} delay={40 * i}>
          <HabitRow s={s} onToggle={() => toggle(s.habit)} />
        </FadeIn>
      ))}

      {later.length > 0 ? (
        <>
          <SectionTitle>Pas prévu aujourd’hui</SectionTitle>
          {later.map((s) => (
            <View key={s.habit.id} style={{ opacity: 0.7 }}>
              <HabitRow s={s} onToggle={() => toggle(s.habit)} />
            </View>
          ))}
        </>
      ) : null}

      {celebration}
    </Screen>
  );
}
