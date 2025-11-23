import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, AccessibilityInfo } from 'react-native';
import styles from '../styles';
import ui from '../../../theme';

// Headline session card showing Total Sleep Time and quick metrics
// Props:
// - mode: 'placeholder' | 'real'
// - totalSleep: string (e.g., '6h 42m')
// - metricsText: string (e.g., 'Last night • 14% snoring • 72% silence • 14% disturbances')
// - onStartRecording: function for CTA in placeholder mode
// - loading: boolean to show inline loading indicator when parsing CSV
export default function SessionCard({ mode = 'placeholder', totalSleep = '7h 10m', metricsText = 'Sample • 12% snoring • 76% silence • 12% disturbances', onStartRecording, loading }) {
  useEffect(() => {
    // Announce updates for accessibility when mode switches
    AccessibilityInfo.announceForAccessibility(`Journal ${mode === 'real' ? 'updated with your sleep session' : 'showing sample insights'}`);
  }, [mode]);

  return (
    <View style={styles.card} accessibilityRole="summary" accessibilityLabel={`Total Sleep Time ${totalSleep}. ${metricsText}`}>
      <Text style={styles.headlineTime}>{totalSleep}</Text>
      <Text style={styles.headlineSub}>{metricsText}</Text>

      {mode === 'placeholder' && (
        <View style={styles.ctaRow}>
          <TouchableOpacity style={styles.ctaButton} onPress={onStartRecording}>
            <Text style={styles.ctaText}>Start your first recording</Text>
          </TouchableOpacity>
          <Text style={styles.headlineSub}>to see personalized insights</Text>
        </View>
      )}

      {!!loading && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator color={ui.colors.accentCyan} />
        </View>
      )}
    </View>
  );
}