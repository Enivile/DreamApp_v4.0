import React, { useMemo } from 'react';
import { View, Text, Dimensions } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import styles, { palette } from '../styles';
import ui from '../../../theme';

const { width } = Dimensions.get('window');

// TimelineBar visualizes sleep segments across the entire night.
// Props:
// - mode: 'placeholder' | 'real'
// - segments: Array<{ label: 'silence'|'snoring'|'movement'|'other', percent?: number, start?: number, end?: number }>
//   For placeholder mode, pass percent distribution; for real mode, you can pass start/end seconds and we will convert.
// - totalSecs: number (used when segments have start/end)
// - startLabel: string (e.g., '22:35')
// - endLabel: string (e.g., '06:58')
export default function TimelineBar({ mode = 'placeholder', segments = [], totalSecs = 0, startLabel = 'Sleep start', endLabel = 'Wake' }) {
  const items = useMemo(() => {
    if (!segments?.length) {
      // Provide a neutral placeholder distribution
      return [
        { label: 'silence', percent: 72 },
        { label: 'snoring', percent: 14 },
        { label: 'movement', percent: 14 },
      ];
    }
    // If start/end provided, convert to percent of total
    if (segments[0]?.start != null && totalSecs > 0) {
      return segments.map((s) => ({
        label: s.label,
        percent: Math.max(1, Math.round(((Math.max(0, (s.end - s.start))) / totalSecs) * 100)),
      }));
    }
    // Already provided as percents
    return segments;
  }, [segments, totalSecs]);

  const barWidth = Math.round(width * 0.88);

  const isPlaceholder = mode === 'placeholder';
  return (
    <View style={styles.card} accessibilityRole="image" accessibilityLabel="Timeline of your sleep with segments for silence, snoring, and movement">
      <Svg width={barWidth} height={24}>
        {(() => {
          let x = 0;
          return items.map((s, idx) => {
            const w = Math.max(2, Math.round((s.percent / 100) * barWidth));
            const fillColor = s.label === 'silence' ? palette.silence : s.label === 'snoring' ? palette.snoring : s.label === 'movement' ? palette.movement : palette.other;
            const fill = isPlaceholder ? ui.colors.surfaceAlt : fillColor;
            const rect = (
              <Rect key={idx} x={x} y={0} width={w} height={24} rx={6} ry={6} fill={fill} />
            );
            x += w;
            return rect;
          });
        })()}
      </Svg>
      <View style={styles.timelineLabels}>
        <Text style={styles.timelineLabelText}>{startLabel}</Text>
        <Text style={styles.timelineLabelText}>{endLabel}</Text>
      </View>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: palette.silence }]} />
          <Text style={styles.legendText}>Silence</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: palette.snoring }]} />
          <Text style={styles.legendText}>Snoring</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: palette.movement }]} />
          <Text style={styles.legendText}>Movement</Text>
        </View>
      </View>
    </View>
  );
}