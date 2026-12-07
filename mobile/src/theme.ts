// Identité visuelle WR Racing : noir, rouge, blanc.
export const colors = {
  bg: '#0A0A0B',
  surface: '#141416',
  surfaceAlt: '#1C1C1F',
  border: '#2A2A2E',
  red: '#E10600',
  redDark: '#A30400',
  redSoft: 'rgba(225, 6, 0, 0.14)',
  white: '#FFFFFF',
  text: '#F5F5F5',
  textDim: '#A1A1AA',
  textMute: '#6B6B73',
  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.14)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  info: '#3B82F6',
  infoSoft: 'rgba(59, 130, 246, 0.14)',
};

export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const font = {
  h1: { fontSize: 28, fontWeight: '900' as const, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '800' as const, letterSpacing: -0.3 },
  h3: { fontSize: 16, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  small: { fontSize: 13, fontWeight: '500' as const },
  tiny: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 0.8 },
};
