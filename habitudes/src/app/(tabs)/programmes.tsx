import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PROGRAMS, SUGGESTIONS } from '../../catalog';
import { FadeIn, HabitIcon, Screen, SectionTitle, Txt } from '../../components/ui';
import { colors, radius, space } from '../../theme';

export default function Programs() {
  return (
    <Screen edges={['top']}>
      <Txt variant="display">Programmes</Txt>
      <Txt color={colors.textDim} style={{ lineHeight: 21, marginTop: -6 }}>
        Laissez-vous guider : chaque jour, une consigne simple pour installer une nouvelle habitude.
      </Txt>

      {PROGRAMS.map((p, i) => (
        <FadeIn key={p.id} delay={40 * i}>
          <Pressable onPress={() => router.push(`/programme/${p.id}`)} style={({ pressed }) => [styles.program, { backgroundColor: p.color }, pressed && { opacity: 0.85 }]}>
            <View style={styles.programIcon}>
              <Ionicons name={p.icon} size={26} color={colors.white} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="h2" color={colors.white}>
                {p.title}
              </Txt>
              <Txt variant="small" color="rgba(255,255,255,0.85)">
                {p.tagline}
              </Txt>
            </View>
            <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.85)" />
          </Pressable>
        </FadeIn>
      ))}

      {SUGGESTIONS.map((cat) => (
        <View key={cat.category} style={{ gap: space.sm }}>
          <SectionTitle>{`Idées · ${cat.category}`}</SectionTitle>
          {cat.items.map((s) => (
            <Pressable
              key={s.name}
              onPress={() => router.push({ pathname: '/habitude/edit', params: { suggestion: s.name } })}
              style={({ pressed }) => [styles.idea, pressed && { opacity: 0.8 }]}
            >
              <HabitIcon icon={s.icon} color={s.color} size={38} />
              <View style={{ flex: 1 }}>
                <Txt variant="h3">{s.name}</Txt>
                <Txt variant="small" color={colors.textDim}>
                  {s.why}
                </Txt>
              </View>
              <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
            </Pressable>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  program: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.xl },
  programIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  idea: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, borderWidth: 1, borderColor: colors.border },
});
