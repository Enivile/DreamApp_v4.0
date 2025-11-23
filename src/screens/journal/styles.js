import { StyleSheet } from 'react-native';
import ui from '../../theme';

// Centralized styles for Journal tab components
// Colors: Silence (teal/blue), Snoring (coral/red), Movement (amber)
export const palette = {
  silence: '#1FB6FF', // bluish/teal
  snoring: '#FF6B6B', // coral/red
  movement: '#F7B500', // amber/yellow
  other: '#6B7280', // gray
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    // Unified background with AidScreens (#121212)
    backgroundColor: '#121212',
    paddingTop: ui.spacing.xl,
    paddingHorizontal: ui.spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: ui.spacing.md,
  },
  title: {
    color: ui.colors.textPrimary,
    fontSize: ui.fontSizes.xl,
    fontWeight: '700',
  },
  // Top-of-screen banner that appears in placeholder mode
  placeholderBanner: {
    backgroundColor: 'rgba(255,255,255,0.06)', // subtle transparency on dark bg
    borderRadius: ui.radii.lg,
    paddingVertical: ui.spacing.sm,
    paddingHorizontal: ui.spacing.md,
    marginBottom: ui.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    ...ui.shadows.soft, // slight elevation to match design language
  },
  placeholderBannerText: {
    color: ui.colors.textSecondary,
    fontSize: ui.fontSizes.sm,
  },
  card: {
    backgroundColor: ui.colors.surface,
    borderRadius: ui.radii.lg,
    padding: ui.spacing.lg,
    marginBottom: ui.spacing.lg,
    ...ui.shadows.soft,
  },
  subtleCard: {
    backgroundColor: ui.colors.surfaceAlt,
    borderRadius: ui.radii.lg,
    padding: ui.spacing.md,
    marginBottom: ui.spacing.lg,
  },
  headlineTime: {
    color: ui.colors.textPrimary,
    fontSize: ui.fontSizes.display,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headlineSub: {
    color: ui.colors.textSecondary,
    marginTop: ui.spacing.sm,
    fontSize: ui.fontSizes.md,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: ui.spacing.md,
  },
  ctaButton: {
    backgroundColor: ui.colors.accentPurple,
    paddingVertical: ui.spacing.sm,
    paddingHorizontal: ui.spacing.lg,
    borderRadius: ui.radii.md,
  },
  ctaText: {
    color: ui.colors.textPrimary,
    fontWeight: '700',
  },
  timelineLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: ui.spacing.sm,
  },
  timelineLabelText: {
    color: ui.colors.textSecondary,
    fontSize: ui.fontSizes.sm,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: ui.spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: ui.spacing.md,
    marginBottom: ui.spacing.xs,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    color: ui.colors.textSecondary,
    fontSize: ui.fontSizes.sm,
  },
  sectionTitle: {
    color: ui.colors.textSecondary,
    marginBottom: ui.spacing.sm,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: ui.radii.lg,
  },
  sessionListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ui.spacing.sm,
    borderBottomWidth: 1,
    borderColor: ui.colors.divider,
  },
  sessionTitle: {
    color: ui.colors.textPrimary,
    fontSize: ui.fontSizes.md,
    fontWeight: '600',
  },
  sessionMeta: {
    color: ui.colors.textSecondary,
    fontSize: ui.fontSizes.sm,
  },
});

export default styles;