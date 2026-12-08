import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import type { IconName } from '../catalog';
import { colors, font, radius, space } from '../theme';

export const tap = () => Haptics.selectionAsync().catch(() => {});
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

// ---------- Mise en page ----------
export function Screen({ children, edges = ['bottom'], footer }: { children: React.ReactNode; edges?: ('top' | 'bottom')[]; footer?: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 260, delay, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm }, style]}>{children}</View>;
}

export function Txt({
  children,
  variant = 'body',
  color = colors.text,
  style,
  numberOfLines,
}: {
  children: React.ReactNode;
  variant?: keyof typeof font;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text style={[font[variant], { color }, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: { label: string; onPress: () => void } }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {action ? (
        <Pressable onPress={action.onPress} hitSlop={10}>
          <Text style={styles.sectionAction}>{action.label}</Text>
        </Pressable>
      ) : null}
    </Row>
  );
}

// ---------- Boutons ----------
export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  color,
  small,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  color?: string;
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = variant === 'primary' ? color ?? colors.primary : variant === 'secondary' ? colors.surface : variant === 'danger' ? colors.dangerSoft : 'transparent';
  const fg = variant === 'primary' ? colors.white : variant === 'danger' ? colors.danger : color ?? colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: bg, borderColor: variant === 'secondary' ? colors.border : 'transparent' },
        disabled && { opacity: 0.45 },
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={[styles.btnText, small && { fontSize: 14 }, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color = colors.text, size = 22 }: { icon: IconName; onPress: () => void; label: string; color?: string; size?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={10} style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  );
}

// ---------- Habitudes ----------
export function HabitIcon({ icon, color, size = 44 }: { icon: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon as IconName} size={size * 0.5} color={color} />
    </View>
  );
}

/** Gros bouton rond de validation, animé. */
export function CheckButton({ done, color, onPress, size = 46, label }: { done: boolean; color: string; onPress: () => void; size?: number; label: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  const press = () => {
    if (!done) success();
    else tap();
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.82, duration: 80, useNativeDriver: Platform.OS !== 'web' }),
      Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: Platform.OS !== 'web' }),
    ]).start();
    onPress();
  };
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={label} onPress={press} hitSlop={8}>
      <Animated.View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2.5,
          borderColor: color,
          backgroundColor: done ? color : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale }],
        }}
      >
        <Ionicons name="checkmark" size={size * 0.58} color={done ? colors.white : color + '55'} />
      </Animated.View>
    </Pressable>
  );
}

export function Ring({ progress, size = 120, stroke = 12, color = colors.primary, children }: { progress: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color + '22'} strokeWidth={stroke} fill="none" />
        {p > 0 ? (
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={`${c * p} ${c}`} strokeLinecap="round" />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

export function StreakBadge({ value, unit }: { value: number; unit: 'jour' | 'semaine' }) {
  const on = value > 0;
  return (
    <View style={[styles.streak, { backgroundColor: on ? colors.flameSoft : colors.surfaceAlt }]}>
      <Ionicons name="flame" size={13} color={on ? colors.flame : colors.textMute} />
      <Text style={[styles.streakText, { color: on ? colors.flame : colors.textMute }]}>
        {value} {unit === 'semaine' ? 'sem.' : 'j'}
      </Text>
    </View>
  );
}

// ---------- Champs ----------
export function Field({ label, containerStyle, ...props }: TextInputProps & { label: string; containerStyle?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.textMute} style={[styles.input, props.multiline && { minHeight: 90, paddingTop: 12, textAlignVertical: 'top' }]} {...props} />
    </View>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Chip({ label, selected, onPress, color = colors.primary }: { label: string; selected?: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.chip, selected && { backgroundColor: color, borderColor: color }, pressed && styles.pressed]}
    >
      <Text style={[styles.chipText, selected && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({ value, onChange, min, max, format = String }: { value: number; onChange: (v: number) => void; min: number; max: number; format?: (v: number) => string }) {
  return (
    <Row style={styles.stepper}>
      <IconButton icon="remove" label="Moins" onPress={() => onChange(value <= min ? max : value - 1)} color={colors.primary} />
      <Text style={[font.h2, { color: colors.text, minWidth: 44, textAlign: 'center', fontVariant: ['tabular-nums'] }]}>{format(value)}</Text>
      <IconButton icon="add" label="Plus" onPress={() => onChange(value >= max ? min : value + 1)} color={colors.primary} />
    </Row>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={30} color={colors.primary} />
      </View>
      <Txt variant="h2" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      <Txt variant="small" color={colors.textDim} style={{ textAlign: 'center', lineHeight: 19 }}>
        {text}
      </Txt>
      {action ? <Button label={action.label} icon="add" onPress={action.onPress} style={{ marginTop: space.sm }} /> : null}
    </View>
  );
}

// ---------- Feuilles modales ----------
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Row style={{ justifyContent: 'space-between', marginBottom: space.md }}>
            <Txt variant="h2" style={{ flex: 1 }}>
              {title}
            </Txt>
            <IconButton icon="close" label="Fermer" onPress={onClose} />
          </Row>
          <View style={{ gap: space.md }}>{children}</View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Célébration plein écran lors d'un palier de série. */
export function Celebration({ visible, color, title, message, onClose }: { visible: boolean; color: string; title: string; message: string; onClose: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (visible) {
      v.setValue(0);
      Animated.spring(v, { toValue: 1, friction: 5, useNativeDriver: Platform.OS !== 'web' }).start();
    }
  }, [visible, v]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.celebrateBg} onPress={onClose}>
        <Animated.View style={[styles.celebrate, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }], opacity: v }]}>
          <View style={[styles.celebrateIcon, { backgroundColor: colors.flameSoft }]}>
            <Ionicons name="flame" size={44} color={colors.flame} />
          </View>
          <Txt variant="h1" style={{ textAlign: 'center' }}>
            {title}
          </Txt>
          <Txt color={colors.textDim} style={{ textAlign: 'center', lineHeight: 21 }}>
            {message}
          </Txt>
          <Button label="Merci !" onPress={onClose} color={color} style={{ alignSelf: 'stretch', marginTop: space.sm }} />
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, paddingBottom: 60, gap: space.md },
  pressed: { opacity: 0.75 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm, borderWidth: 1, borderColor: colors.border },
  sectionTitle: { ...font.tiny, color: colors.textDim, textTransform: 'uppercase' },
  sectionAction: { ...font.small, color: colors.primary, fontWeight: '700' },
  btn: { height: 50, borderRadius: radius.pill, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1 },
  btnSmall: { height: 38, paddingHorizontal: 14 },
  btnText: { fontSize: 16, fontWeight: '700' },
  iconBtn: { padding: 6, borderRadius: radius.pill },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  streakText: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { ...font.small, color: colors.textDim, fontWeight: '700' },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 48, fontSize: 16, color: colors.text },
  chip: { paddingHorizontal: 14, height: 36, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.textDim },
  stepper: { backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 6, alignSelf: 'flex-start' },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.lg },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.lg, paddingBottom: 40 },
  grabber: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: space.md },
  celebrateBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  celebrate: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl, gap: space.md, alignItems: 'center', width: '100%', maxWidth: 380 },
  celebrateIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
});
