// Identité visuelle Élan : clair, chaleureux, vert profond.
export const colors = {
  bg: '#F6F4EF',
  surface: '#FFFFFF',
  surfaceAlt: '#EFECE5',
  border: '#E4E0D8',
  primary: '#1F7A5C',
  primaryDark: '#155A43',
  primarySoft: 'rgba(31, 122, 92, 0.12)',
  flame: '#F0782A',
  flameSoft: 'rgba(240, 120, 42, 0.14)',
  text: '#1C1B19',
  textDim: '#65625C',
  textMute: '#9C988F',
  white: '#FFFFFF',
  danger: '#C8372D',
  dangerSoft: 'rgba(200, 55, 45, 0.10)',
};

/** Couleurs proposées pour les habitudes. */
export const habitColors = ['#1F7A5C', '#2F6FDB', '#7A4FD6', '#D6417A', '#E0533A', '#F0922A', '#C9A227', '#3A9E9E', '#5B6B7A', '#8A5A3C'];

export const radius = { sm: 8, md: 12, lg: 18, xl: 26, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const font = {
  display: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.8 },
  h1: { fontSize: 26, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 19, fontWeight: '700' as const, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  small: { fontSize: 13, fontWeight: '500' as const },
  tiny: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 0.6 },
};
