import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import styles from '../styles';

// SessionList presents previous sessions and allows selection
// Props:
// - sessions: Array<{ id?: string, sessionId?: string, title?: string, dateLabel?: string, durationLabel?: string }>
// - onSelect: function(session)
export default function SessionList({ sessions = [], onSelect }) {
  return (
    <View style={styles.subtleCard} accessibilityRole="list" accessibilityLabel="Previous sleep sessions">
      <Text style={styles.sectionTitle}>Sessions</Text>
      {sessions.length ? (
        sessions.map((s, idx) => (
          <TouchableOpacity key={s.sessionId || s.id || idx} style={styles.sessionListItem} onPress={() => onSelect?.(s)} accessibilityRole="button" accessibilityLabel={`Open session ${s.title || s.sessionId || s.id}`}>
            <View>
              <Text style={styles.sessionTitle}>{s.title || s.sessionId || s.id}</Text>
              <Text style={styles.sessionMeta}>{s.dateLabel || '—'}</Text>
            </View>
            <Text style={styles.sessionMeta}>{s.durationLabel || '—'}</Text>
          </TouchableOpacity>
        ))
      ) : (
        <Text style={styles.sessionMeta}>No sessions yet</Text>
      )}
    </View>
  );
}