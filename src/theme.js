// Design tokens for the new dark UI
// Keep neutral, non-infringing names. Fonts can be replaced with Inter/Poppins in production.
// Drop final font files into assets/fonts and wire them in App.js as needed.

export const ui = {
  colors: {
    // Backgrounds
    bg: '#0B1020', // deep navy
    bgElevated: '#11162B',
    // Text
    textPrimary: '#EAF1FF',
    textSecondary: '#A9B3C7',
    // Accents
    accentCyan: '#00E6FF',
    accentPurple: '#A855F7',
    accentTeal: '#00D1B2',
    // Surfaces
    surface: '#0E1426',
    surfaceAlt: '#141A31',
    // Borders and dividers
    divider: 'rgba(255,255,255,0.08)',
    // Status
    success: '#32D583',
    danger: '#EF4444',
    warning: '#F59E0B',
    // Glows
    glowStart: '#00E6FF',
    glowEnd: '#A855F7',
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 20,
    xl: 28,
    xxl: 36,
  },
  radii: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    pill: 999,
  },
  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
    display: 40,
  },
  fonts: {
    // Replace with Inter or Poppins when assets are available
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
  },
  shadows: {
    soft: {
      shadowColor: '#000',
      shadowOpacity: 0.25,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 8 },
      elevation: 8,
    },
    medium: {
      shadowColor: '#000',
      shadowOpacity: 0.35,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 10 },
      elevation: 12,
    },
  },
};

export default ui;