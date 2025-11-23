import React from 'react';
import { View, Text } from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import styles, { palette } from '../styles';
import ui from '../../../theme';
import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

// DistributionChart shows percentages of silence/snoring/movement
// Props:
// - distribution: { silence: number, snoring: number, movement: number, other?: number }
export default function DistributionChart({ distribution }) {
  const dist = distribution || { silence: 72, snoring: 14, movement: 14, other: 0 };
  const data = [
    { name: 'Silence', population: dist.silence || 0, color: palette.silence, legendFontColor: ui.colors.textSecondary, legendFontSize: 12 },
    { name: 'Snoring', population: dist.snoring || 0, color: palette.snoring, legendFontColor: ui.colors.textSecondary, legendFontSize: 12 },
    { name: 'Movement', population: dist.movement || 0, color: palette.movement, legendFontColor: ui.colors.textSecondary, legendFontSize: 12 },
    ...(dist.other ? [{ name: 'Other', population: dist.other || 0, color: '#6B7280', legendFontColor: ui.colors.textSecondary, legendFontSize: 12 }] : []),
  ];

  return (
    <View style={styles.card} accessibilityRole="image" accessibilityLabel="Distribution of sleep segments by percentage">
      <Text style={styles.sectionTitle}>Distribution</Text>
      <PieChart
        data={data}
        width={Math.round(width * 0.88)}
        height={200}
        chartConfig={{ color: () => ui.colors.textSecondary }}
        accessor={'population'}
        backgroundColor={ui.colors.surface}
        paddingLeft={'0'}
        hasLegend
        center={[0, 0]}
      />
    </View>
  );
}