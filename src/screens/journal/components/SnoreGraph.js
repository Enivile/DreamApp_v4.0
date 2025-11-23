import React from 'react';
import { View } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import styles from '../styles';
import ui from '../../../theme';
import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

// SnoreGraph shows snore intensity over time
// Props:
// - intensity: number[] (Y values)
// - threshold?: number (optional overlay threshold)
// - accessibleLabel?: string for screen readers
export default function SnoreGraph({ intensity = [], threshold, accessibleLabel = 'Snoring intensity over time' }) {
  const data = intensity?.length ? intensity : Array.from({ length: 60 }, (_, i) => 20 + Math.round(Math.abs(Math.sin(i * 0.18)) * 80));

  return (
    <View style={styles.card} accessibilityRole="image" accessibilityLabel={accessibleLabel}>
      <LineChart
        data={{ datasets: [{ data }] }}
        width={Math.round(width * 0.88)}
        height={180}
        withDots={false}
        withInnerLines={false}
        withOuterLines={false}
        withVerticalLines={false}
        chartConfig={{
          backgroundColor: ui.colors.surface,
          backgroundGradientFrom: ui.colors.surface,
          backgroundGradientTo: ui.colors.surface,
          color: () => ui.colors.accentCyan,
        }}
        style={{ borderRadius: ui.radii.lg }}
      />
      {/* Animation hint: wrap LineChart with Animated.View and interpolate opacity/translateY on session change */}
      {/* Zoom hint: swap LineChart for an SVG path in react-native-svg with pinch-to-zoom via GestureHandler */}
    </View>
  );
}