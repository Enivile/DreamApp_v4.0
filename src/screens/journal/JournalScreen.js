import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, ScrollView, Dimensions, Animated, ActivityIndicator } from 'react-native';
import styles from './styles';
import ui from '../../theme';
import SessionCard from './components/SessionCard';
import TimelineBar from './components/TimelineBar';
import SnoreGraph from './components/SnoreGraph';
import DistributionChart from './components/DistributionChart';
import SessionList from './components/SessionList';
import { auth, firestore } from '../../../firebaseConfig';
import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { AWS_BUCKET_NAME, AWS_REGION } from '@env';

const { width } = Dimensions.get('window');

// JournalScreen implements the new Journal tab UI with placeholder + real modes
// Data wiring guidance:
// - Inject processed session data via props or navigation params when available
// - Provide: totalSleep (string), distribution (object), intensity (array), segments (array), startLabel/endLabel (string)
// - When switching sessions, update local state and trigger animations
export default function JournalScreen() {
  // Placeholder sample data
  const placeholder = useMemo(() => ({
    totalSleep: '7h 10m',
    metricsText: 'Sample • 12% snoring • 76% silence • 12% disturbances',
    distribution: { silence: 76, snoring: 12, movement: 12 },
    segments: [
      { label: 'silence', percent: 76 },
      { label: 'snoring', percent: 12 },
      { label: 'movement', percent: 12 },
    ],
    intensity: Array.from({ length: 90 }, (_, i) => 20 + Math.round(Math.abs(Math.sin(i * 0.14)) * 80)),
    startLabel: '22:40',
    endLabel: '06:50',
    sessions: [],
  }), []);

  // Mode management; set to 'placeholder' initially, switch to 'real' when data exists
  const [mode, setMode] = useState('placeholder'); // 'placeholder' | 'real'
  const [selected, setSelected] = useState(null); // computed summary for UI
  const [loading, setLoading] = useState(false); // show inline loading indicator within cards
  const [sessions, setSessions] = useState([]); // Firestore sessions list
  const [selectedSession, setSelectedSession] = useState(null); // Firestore session doc
  const [intensitySeries, setIntensitySeries] = useState(null);

  // Animation values for smooth transitions
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;
  // Placeholder banner animation
  const bannerOpacity = useRef(new Animated.Value(1)).current;
  const bannerY = useRef(new Animated.Value(0)).current;

  const uid = auth?.currentUser?.uid || null;

  // Helper: format seconds as Hh Mm
  const formatHM = (seconds) => {
    if (!seconds || seconds <= 0) return '—';
    const h = Math.floor(seconds / 3600);
    const m = Math.round((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  };

  // Parse CSV utility (mirrors ReportDesign)
  const parseCsv = (text) => {
    try {
      const lines = text.trim().split(/\r?\n/);
      if (!lines.length) return { segments: [], intensity: [], totalSecs: 0 };
      const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const idx = {
        start: header.findIndex((h) => ['start', 'start_time', 'start_sec'].includes(h)),
        end: header.findIndex((h) => ['end', 'end_time', 'end_sec'].includes(h)),
        timestamp: header.findIndex((h) => ['timestamp', 'time', 'sec'].includes(h)),
        duration: header.findIndex((h) => ['duration', 'dur', 'len'].includes(h)),
        label: header.findIndex((h) => ['label', 'class', 'state', 'event'].includes(h)),
        intensity: header.findIndex((h) => ['intensity', 'level', 'snore_level'].includes(h)),
      };
      const rows = lines.slice(1).map((ln) => ln.split(',').map((c) => c.trim()));
      const segments = [];
      const intensitySeries = [];
      let totalSecs = 0;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const start = idx.start >= 0 ? parseFloat(r[idx.start]) : idx.timestamp >= 0 ? parseFloat(r[idx.timestamp]) : i * 60; // fallback minute bins
        const end = idx.end >= 0 ? parseFloat(r[idx.end]) : idx.duration >= 0 ? start + parseFloat(r[idx.duration]) : start + 60;
        const labelRaw = idx.label >= 0 ? String(r[idx.label]).toLowerCase() : 'other';
        const label = labelRaw.includes('snor') ? 'snoring' : labelRaw.includes('mov') ? 'movement' : labelRaw.includes('sil') ? 'silence' : 'other';
        const intensity = idx.intensity >= 0 ? parseFloat(r[idx.intensity]) : label === 'snoring' ? 80 : label === 'movement' ? 50 : 10;
        segments.push({ start, end, label, intensity });
        intensitySeries.push(intensity);
        totalSecs += Math.max(0, end - start);
      }
      return { segments, intensity: intensitySeries, totalSecs };
    } catch (e) {
      console.warn('CSV parse error', e);
      return { segments: [], intensity: [], totalSecs: 0 };
    }
  };

  const computeSummary = (segments, totalSecs) => {
    if (!segments?.length || !totalSecs) {
      return {
        totalSleep: '—',
        distribution: { silence: 0, snoring: 0, movement: 0, other: 0 },
      };
    }
    const accum = { silence: 0, snoring: 0, movement: 0, other: 0 };
    segments.forEach((s) => {
      const dur = Math.max(0, s.end - s.start);
      accum[s.label] = (accum[s.label] || 0) + dur;
    });
    const pct = (x) => Math.round((x / totalSecs) * 100);
    const dist = {
      silence: pct(accum.silence),
      snoring: pct(accum.snoring),
      movement: pct(accum.movement),
      other: pct(accum.other),
    };
    return {
      totalSleep: formatHM(totalSecs),
      distribution: dist,
    };
  };

  const fetchCsvText = useCallback(async (resultsPath) => {
    try {
      if (!resultsPath) throw new Error('Missing resultsPath');
      if (resultsPath.startsWith('http')) {
        const res = await fetch(resultsPath);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.text();
      }
      // Assume S3 key and construct a public URL
      const key = resultsPath.replace(/^s3:\/\/[a-z0-9-]+\//i, '');
      const region = AWS_REGION || 'eu-north-1';
      const url = `https://${AWS_BUCKET_NAME}.s3.${region}.amazonaws.com/${key}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      console.warn('Fetch CSV failed', e);
      throw e;
    }
  }, []);

  // Subscribe to Firestore sessions for the current user
  useEffect(() => {
    if (!uid) {
      setMode('placeholder');
      setSessions([]);
      setSelectedSession(null);
      return;
    }
    const ref = collection(firestore, 'users', String(uid), 'sessions');
    const unsub = onSnapshot(ref, (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => String(b.sessionId || b.id).localeCompare(String(a.sessionId || a.id)));
      setSessions(list);
      // Consider a session 'real' if it has either a cached summary or a resultsPath available
      const latestProcessed = list.find((s) => (s?.summary?.totalSleep) || s?.resultsPath);
      if (latestProcessed) {
        setMode('real');
        setSelectedSession((prev) => (prev?.sessionId === latestProcessed.sessionId ? prev : latestProcessed));
      } else {
        setMode('placeholder');
        setSelectedSession(null);
      }
    }, (err) => {
      console.warn('Firestore sessions snapshot error', err);
    });
    return () => unsub();
  }, [uid]);

  // Load detail when a processed session is selected
  useEffect(() => {
    const load = async () => {
      setSelected(null);
      setIntensitySeries(null);
      if (!selectedSession) return;
      // If cached summary exists, use it immediately
      const cached = selectedSession?.summary;
      if (cached?.totalSleep) {
        setSelected({
          totalSleep: cached.totalSleep,
          distribution: cached.distribution || { silence: 0, snoring: 0, movement: 0, other: 0 },
          segments: cached.distribution ? [
            { label: 'silence', percent: cached.distribution.silence || 0 },
            { label: 'snoring', percent: cached.distribution.snoring || 0 },
            { label: 'movement', percent: cached.distribution.movement || 0 },
          ] : [],
          startLabel: 'Start',
          endLabel: 'End',
          metricsText: `${selectedSession.title || 'Session'} • ${cached.distribution?.snoring ?? '—'}% snoring • ${cached.distribution?.silence ?? '—'}% silence • ${(cached.distribution?.movement ?? 0) + (cached.distribution?.other ?? 0)}% disturbances`,
        });
        Animated.parallel([
          Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.timing(slide, { toValue: 0, duration: 280, useNativeDriver: true }),
        ]).start();
        return;
      }
      if (!selectedSession.resultsPath) return;
      setLoading(true);
      try {
        const text = await fetchCsvText(selectedSession.resultsPath);
        const { segments, intensity, totalSecs } = parseCsv(text);
        const sm = computeSummary(segments, totalSecs);
        setIntensitySeries(intensity);
        setSelected({
          totalSleep: sm.totalSleep,
          distribution: sm.distribution,
          segments: [
            { label: 'silence', percent: sm.distribution.silence },
            { label: 'snoring', percent: sm.distribution.snoring },
            { label: 'movement', percent: sm.distribution.movement },
          ],
          startLabel: 'Start',
          endLabel: 'End',
          metricsText: `${selectedSession.title || 'Session'} • ${sm.distribution.snoring}% snoring • ${sm.distribution.silence}% silence • ${sm.distribution.movement + sm.distribution.other}% disturbances`,
        });
        // Cache summary in Firestore for quick access
        try {
          const ref = doc(firestore, 'users', String(uid), 'sessions', String(selectedSession.sessionId || selectedSession.id));
          await setDoc(ref, { summary: sm, lastViewed: new Date().toISOString() }, { merge: true });
        } catch (fsErr) {
          console.warn('Failed to cache summary in Firestore', fsErr);
        }
      } catch (e) {
        console.warn('Failed to load session CSV', e);
      } finally {
        setLoading(false);
        Animated.parallel([
          Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(slide, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]).start();
      }
    };
    load();
  }, [selectedSession, uid, fetchCsvText, fade, slide]);

  // Remove demo simulation; real data controls mode via Firestore snapshot

  // Animate placeholder notice banner in/out when mode toggles
  useEffect(() => {
    const isPlaceholder = mode === 'placeholder';
    Animated.parallel([
      Animated.timing(bannerOpacity, { toValue: isPlaceholder ? 1 : 0, duration: 280, useNativeDriver: true }),
      Animated.timing(bannerY, { toValue: isPlaceholder ? 0 : -8, duration: 280, useNativeDriver: true }),
    ]).start();
  }, [mode, bannerOpacity, bannerY]);

  const current = mode === 'real' && selected ? {
    ...selected,
    // Ensure charts always have data to render
    intensity: (intensitySeries && intensitySeries.length ? intensitySeries : placeholder.intensity),
    distribution: selected.distribution || placeholder.distribution,
    segments: (selected.segments && selected.segments.length ? selected.segments : placeholder.segments),
  } : placeholder;

  const handleSelectSession = async (s) => {
    // Select Firestore-backed session and trigger load
    setLoading(true);
    fade.setValue(0);
    slide.setValue(20);
    setSelectedSession(s);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: ui.spacing.xxl }}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Journal</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Placeholder Notice Banner */}
      <Animated.View
        style={[styles.placeholderBanner, { opacity: bannerOpacity, transform: [{ translateY: bannerY }] }]}
        accessibilityRole="text"
        accessibilityLabel="Placeholder data notice"
      >
        <Text style={styles.placeholderBannerText}>
          Placeholder data — real sleep metrics will appear after your first processed recording.
        </Text>
      </Animated.View>

      {/* Headline card with Total Sleep Time */}
      <Animated.View style={{ transform: [{ translateY: slide }], opacity: fade }}>
        <SessionCard mode={mode} totalSleep={current.totalSleep} metricsText={current.metricsText} loading={loading} onStartRecording={() => { /* navigate to Tracker or show dialog */ }} />
      </Animated.View>

      {/* Timeline bar */}
      <Animated.View style={{ transform: [{ translateY: slide }], opacity: fade }}>
        <TimelineBar mode={mode} segments={current.segments} startLabel={current.startLabel} endLabel={current.endLabel} />
      </Animated.View>

      {/* Snoring intensity */}
      <Animated.View style={{ transform: [{ translateY: slide }], opacity: fade }}>
        <SnoreGraph intensity={current.intensity} />
      </Animated.View>

      {/* Distribution chart */}
      <Animated.View style={{ transform: [{ translateY: slide }], opacity: fade }}>
        <DistributionChart distribution={current.distribution} />
      </Animated.View>

      {/* History list at bottom */}
      <SessionList sessions={sessions?.length ? sessions : placeholder.sessions} onSelect={handleSelectSession} />

      {loading && (
        <View style={[styles.card, { position: 'relative' }]}> 
          <View style={styles.loadingOverlay}>
            <ActivityIndicator color={ui.colors.accentCyan} />
          </View>
        </View>
      )}
    </ScrollView>
  );
}