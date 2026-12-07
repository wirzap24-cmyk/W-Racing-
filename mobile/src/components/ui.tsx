import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  StyleProp,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, font, radius, space } from '../theme';

export type IconName = keyof typeof Ionicons.glyphMap;
export type Tone = 'red' | 'success' | 'warning' | 'info' | 'mute';

const toneColors: Record<Tone, { bg: string; fg: string }> = {
  red: { bg: colors.redSoft, fg: colors.red },
  success: { bg: colors.successSoft, fg: colors.success },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  info: { bg: colors.infoSoft, fg: colors.info },
  mute: { bg: colors.surfaceAlt, fg: colors.textDim },
};

// ---------- Mise en page ----------
export function Screen({
  children,
  scroll = true,
  padded = true,
  edges = ['bottom'],
}: {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  const content = padded ? { padding: space.lg, paddingBottom: 120, gap: space.lg } : undefined;
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        {scroll ? (
          <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, padded && { padding: space.lg, gap: space.lg }]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 280, delay, useNativeDriver: true }).start();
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

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.sectionRow}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={styles.sectionBar} />
        <Text style={styles.sectionTitle}>{children}</Text>
      </View>
      {action && (
        <Pressable onPress={action.onPress} hitSlop={10}>
          <Text style={styles.sectionAction}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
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
  style?: object;
  numberOfLines?: number;
}) {
  return (
    <Text style={[font[variant], { color }, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

// ---------- Boutons ----------
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  loading,
  disabled,
  small,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: BtnVariant;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    variant === 'primary' ? colors.red : variant === 'secondary' ? colors.surfaceAlt : variant === 'danger' ? colors.redSoft : 'transparent';
  const fg = variant === 'danger' ? colors.red : colors.white;
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={isDisabled}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: bg, borderColor: variant === 'secondary' ? colors.border : 'transparent' },
        isDisabled && { opacity: 0.5 },
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        icon && <Ionicons name={icon} size={small ? 16 : 18} color={fg} />
      )}
      <Text style={[styles.btnText, small && { fontSize: 13 }, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color = colors.text }: { icon: IconName; onPress: () => void; label: string; color?: string }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} hitSlop={10} style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
      <Ionicons name={icon} size={20} color={color} />
    </Pressable>
  );
}

export function Fab({ icon = 'add', label, onPress }: { icon?: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={22} color={colors.white} />
      <Text style={styles.fabText}>{label}</Text>
    </Pressable>
  );
}

// ---------- Champs ----------
export function Field({
  label,
  hint,
  maxHint,
  value,
  containerStyle,
  ...props
}: TextInputProps & { label: string; hint?: string; maxHint?: number; containerStyle?: StyleProp<ViewStyle> }) {
  const len = (value ?? '').length;
  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={styles.label}>{label}</Text>
        {maxHint ? <Text style={[styles.hint, len > maxHint && { color: colors.warning }]}>{`${len}/${maxHint}`}</Text> : null}
      </Row>
      <TextInput
        placeholderTextColor={colors.textMute}
        selectionColor={colors.red}
        value={value}
        {...props}
        style={[styles.input, props.multiline && { minHeight: 110, textAlignVertical: 'top', paddingTop: 12 }, props.style]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (s: string) => void; placeholder: string }) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.textMute} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMute}
        selectionColor={colors.red}
        style={{ flex: 1, color: colors.text, fontSize: 15, paddingVertical: 10 }}
        returnKeyType="search"
        autoCorrect={false}
      />
      {value ? <IconButton icon="close-circle" label="Effacer" onPress={() => onChangeText('')} color={colors.textMute} /> : null}
    </View>
  );
}

// ---------- Puces, badges ----------
export function Chip({ label, selected, onPress, count }: { label: string; selected?: boolean; onPress?: () => void; count?: number }) {
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
    >
      <Text style={[styles.chipText, selected && { color: colors.white }]}>{label}</Text>
      {count ? (
        <View style={[styles.chipCount, selected && { backgroundColor: colors.white }]}>
          <Text style={[styles.chipCountText, selected && { color: colors.red }]}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  labels,
}: {
  options: readonly T[];
  value: T | null;
  onChange: (v: T) => void;
  label?: string;
  labels?: Partial<Record<T, string>>;
}) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {options.map((o) => (
          <Chip key={o} label={labels?.[o] ?? o} selected={value === o} onPress={() => onChange(o)} />
        ))}
      </ScrollView>
    </View>
  );
}

export function Badge({ label, tone = 'mute' }: { label: string; tone?: Tone }) {
  const c = toneColors[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

export function Notice({ tone = 'info', icon = 'information-circle', title, children }: { tone?: Tone; icon?: IconName; title: string; children?: React.ReactNode }) {
  const c = toneColors[tone];
  return (
    <View style={[styles.notice, { backgroundColor: c.bg, borderColor: c.fg + '55' }]}>
      <Ionicons name={icon} size={20} color={c.fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[font.h3, { color: colors.text }]}>{title}</Text>
        {typeof children === 'string' ? <Text style={[font.small, { color: colors.textDim, lineHeight: 19 }]}>{children}</Text> : children}
      </View>
    </View>
  );
}

export function Stat({ label, value, icon, accent, onPress }: { label: string; value: number | string; icon: IconName; accent?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.stat, accent && styles.statAccent, pressed && styles.pressed]}>
      <Ionicons name={icon} size={18} color={accent ? colors.white : colors.red} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={[styles.statLabel, accent && { color: 'rgba(255,255,255,0.85)' }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.red} />
      </View>
      <Text style={[font.h3, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      <Text style={[font.small, { color: colors.textDim, textAlign: 'center', lineHeight: 19 }]}>{text}</Text>
      {action ? <Button label={action.label} onPress={action.onPress} icon="add" small style={{ marginTop: 6 }} /> : null}
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  right,
  left,
  onPress,
  unread,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  left?: React.ReactNode;
  onPress?: () => void;
  unread?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
      {left}
      <View style={{ flex: 1, gap: 3 }}>
        <Row>
          {unread ? <View style={styles.dot} /> : null}
          <Text style={[font.h3, { color: colors.text, flex: 1 }]} numberOfLines={1}>
            {title}
          </Text>
        </Row>
        {subtitle ? (
          <Text style={[font.small, { color: unread ? colors.text : colors.textDim }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Thumb({ uri, size = 56 }: { uri?: string; size?: number }) {
  return uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }} contentFit="cover" transition={150} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name="image-outline" size={size / 2.5} color={colors.textMute} />
    </View>
  );
}

// ---------- Feuille modale ----------
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.grabber} />
        <Row style={{ justifyContent: 'space-between', marginBottom: space.md }}>
          <Text style={[font.h2, { color: colors.text, flex: 1 }]}>{title}</Text>
          <IconButton icon="close" label="Fermer" onPress={onClose} />
        </Row>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.md, paddingBottom: 40 }}>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, borderWidth: 1, borderColor: colors.border, gap: space.sm },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionBar: { width: 4, height: 16, backgroundColor: colors.red, borderRadius: 2, transform: [{ skewX: '-12deg' }] },
  sectionTitle: { ...font.tiny, fontSize: 12, color: colors.textDim, textTransform: 'uppercase' },
  sectionAction: { ...font.small, color: colors.red, fontWeight: '700' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18, height: 50, borderRadius: radius.md, borderWidth: 1 },
  btnSmall: { height: 38, paddingHorizontal: 12, borderRadius: radius.sm },
  btnText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.2 },
  iconBtn: { padding: 6, borderRadius: radius.pill },
  fab: {
    position: 'absolute',
    right: space.lg,
    bottom: space.lg,
    backgroundColor: colors.red,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: colors.red,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  fabText: { color: colors.white, fontWeight: '800', fontSize: 15 },
  label: { ...font.small, color: colors.textDim, fontWeight: '700' },
  hint: { fontSize: 12, color: colors.textMute },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 48,
    color: colors.text,
    fontSize: 15,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.red, borderColor: colors.red },
  chipText: { color: colors.textDim, fontWeight: '700', fontSize: 13 },
  chipCount: { backgroundColor: colors.red, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  chipCountText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  badge: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  notice: { flexDirection: 'row', gap: 10, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  statAccent: { backgroundColor: colors.red, borderColor: colors.red },
  statValue: { color: colors.white, fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
  statLabel: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: space.xxl, paddingHorizontal: space.xl },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    maxHeight: '88%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.lg,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: space.md },
});
