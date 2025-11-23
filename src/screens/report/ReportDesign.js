import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Share, ActivityIndicator, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ui from '../../theme';
import Svg, { Circle, Rect, Path } from 'react-native-svg';
import { auth, firestore } from '../../../firebaseConfig';
import { collection, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { AWS_BUCKET_NAME, AWS_REGION } from '@env';
import { LineChart, PieChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

const ReportDesign = () => {
  const navigation = useNavigation();
  const route = useRoute();
  // If Tracker navigates with a quick analysis, keep it for display fallback
  const analysis = route?.params?.analysis || { duration: 0, score: 80, events: [] };

  const [sessions, setSessions] = useState([]); // Firestore sessions list
  const [selectedSession, setSelectedSession] = useState(null);
  const [mode, setMode] = useState('placeholder'); // 'placeholder' | 'real'
  const [loadingCsv, setLoadingCsv] = useState(false);
  const [csvError, setCsvError] = useState('');
  const [summary, setSummary] = useState(null); // cached summary for selected session
  const [intensitySeries, setIntensitySeries] = useState(null);

  const dateStr = useMemo(() => new Date().toLocaleDateString(), []);

  const uid = auth?.currentUser?.uid || null;

  // Helper: format seconds as Hh Mm
  const formatHM = (seconds) => {
    if (!seconds || seconds <= 0) return '—';
    const h = Math.floor(seconds / 3600);
    const m = Math.round((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  };

  // Placeholder sample data for first launch
  const placeholderData = useMemo(() => ({
    summary: {
      totalSleep: '7h 10m',
      snoring: '12%',
      silence: '76%',
      disturbances: '12%',
      score: 82,
    },
    intensity: Array.from({ length: 60 }, (_, i) => 20 + Math.round(Math.abs(Math.sin(i * 0.18)) * 80)),
    segments: [
      { label: 'silence', percent: 60 },
      { label: 'snoring', percent: 12 },
      { label: 'movement', percent: 20 },
      { label: 'other', percent: 8 },
    ],
  }), []);

  // Subscribe to Firestore sessions for the current user
  useEffect(() => {
    if (!uid) return;
    const ref = collection(firestore, 'users', String(uid), 'sessions');
    const unsub = onSnapshot(ref, (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      // Sort newest first by sessionId or createdAt
      list.sort((a, b) => String(b.sessionId || b.id).localeCompare(String(a.sessionId || a.id)));
      setSessions(list);
      // Determine mode and default selection
      const latestProcessed = list.find((s) => s.status === 'processed' && s.resultsPath);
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

  // Parse CSV utility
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
        totalSleep: formatHM(analysis?.duration || 0),
        snoring: '—',
        silence: '—',
        disturbances: '—',
        score: analysis?.score || 80,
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
    const score = Math.max(0, 100 - Math.round(dist.snoring * 0.6 + dist.movement * 0.3 + dist.other * 0.1));
    return {
      totalSleep: formatHM(totalSecs),
      snoring: `${dist.snoring}%`,
      silence: `${dist.silence}%`,
      disturbances: `${dist.movement + dist.other}%`,
      score,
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
      // Assume S3 key and construct a public-style URL. If your bucket is private, please set resultsPath to a signed HTTPS URL.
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

  // Load detail when a processed session is selected
  useEffect(() => {
    const load = async () => {
      setCsvError('');
      setSummary(null);
      setIntensitySeries(null);
      if (!selectedSession) return;
      // If cached summary exists, use it
      const cached = selectedSession?.summary;
      if (cached?.totalSleep) {
        setSummary(cached);
        return;
      }
      if (!selectedSession.resultsPath) return;
      setLoadingCsv(true);
      try {
        const text = await fetchCsvText(selectedSession.resultsPath);
        const { segments, intensity, totalSecs } = parseCsv(text);
        const sm = computeSummary(segments, totalSecs);
        setSummary(sm);
        setIntensitySeries(intensity);
        // Cache summary + lastViewed
        try {
          const ref = doc(firestore, 'users', String(uid), 'sessions', String(selectedSession.sessionId || selectedSession.id));
          await setDoc(ref, { summary: sm, lastViewed: new Date().toISOString() }, { merge: true });
        } catch (fsErr) {
          console.warn('Failed to cache summary in Firestore', fsErr);
        }
      } catch (e) {
        setCsvError(String(e?.message || e));
      } finally {
        setLoadingCsv(false);
      }
    };
    load();
  }, [selectedSession, uid, fetchCsvText]);

  const shareReport = async () => {
    try {
      const msg = summary ? `Sleep Report\nDuration: ${summary.totalSleep}\nSnoring: ${summary.snoring}\nDisturbances: ${summary.disturbances}` : `Sleep Report\nDuration: ${analysis.duration}s\nScore: ${analysis.score}`;
      await Share.share({ message: msg });
    } catch {}
  };

  // UI Components
  const ScoreCard = () => {
    const scr = summary?.score ?? analysis.score;
    return (
      <View style={styles.scoreCard}>
        <Svg width={120} height={120}>
          <Circle cx={60} cy={60} r={58} stroke={ui.colors.accentCyan} strokeWidth={6} fill={ui.colors.surface} />
          <Circle cx={60} cy={60} r={44} stroke={ui.colors.accentPurple} strokeWidth={6} fill="none" />
        </Svg>
        <Text style={styles.scoreText}>{scr}</Text>
        <Text style={styles.scoreLabel}>Sleep score</Text>
      </View>
    );
  };

  const TimelineBar = ({ segments, distribution }) => {
    const dist = distribution || placeholderData.segments.reduce((acc, s) => ({ ...acc, [s.label]: s.percent }), {});
    const items = segments?.length ? segments : [
      { label: 'silence', percent: dist.silence || 60 },
      { label: 'snoring', percent: dist.snoring || 12 },
      { label: 'movement', percent: dist.movement || 20 },
      { label: 'other', percent: dist.other || 8 },
    ];
    const colors = {
      silence: '#3B82F6',
      snoring: '#EF4444',
      movement: '#F59E0B',
      other: '#6B7280',
    };
    const totalWidth = width * 0.86;
    let x = 0;
    return (
      <View style={styles.timeline}>
        <Svg width={totalWidth} height={24}>
          {items.map((s, idx) => {
            const w = Math.max(2, Math.round((s.percent / 100) * totalWidth));
            const rect = <Rect key={idx} x={x} y={0} width={w} height={24} rx={6} ry={6} fill={colors[s.label] || ui.colors.surfaceAlt} />;
            x += w;
            return rect;
          })}
        </Svg>
      </View>
    );
  };

  const SnoreIntensityGraph = ({ intensity }) => {
    const data = intensity && intensity.length ? intensity : placeholderData.intensity;
    return (
      <View style={styles.graphWrap}>
        <LineChart
          data={{ datasets: [{ data }] }}
          width={width * 0.86}
          height={160}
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
      </View>
    );
  };

  const DistributionPie = ({ distribution }) => {
    const dist = distribution || {
      silence: 76, snoring: 12, movement: 8, other: 4,
    };
    const pieData = [
      { name: 'Silence', population: dist.silence || 0, color: '#3B82F6', legendFontColor: ui.colors.textSecondary, legendFontSize: 12 },
      { name: 'Snoring', population: dist.snoring || 0, color: '#EF4444', legendFontColor: ui.colors.textSecondary, legendFontSize: 12 },
      { name: 'Movement', population: dist.movement || 0, color: '#F59E0B', legendFontColor: ui.colors.textSecondary, legendFontSize: 12 },
      { name: 'Other', population: dist.other || 0, color: '#6B7280', legendFontColor: ui.colors.textSecondary, legendFontSize: 12 },
    ];
    return (
      <View style={styles.graphWrap}>
        <PieChart
          data={pieData}
          width={width * 0.86}
          height={180}
          chartConfig={{
            color: () => ui.colors.textSecondary,
          }}
          accessor={'population'}
          backgroundColor={ui.colors.surface}
          paddingLeft={'0'}
          hasLegend={true}
          center={[0, 0]}
        />
      </View>
    );
  };

  const SummaryCard = () => {
    const s = summary || placeholderData.summary;
    return (
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Last night at a glance</Text>
        <Text style={styles.summaryText}>You slept for {s.totalSleep}. Snoring {s.snoring}. Disturbances {s.disturbances}.</Text>
      </View>
    );
  };

  const SessionRow = ({ item }) => (
    <TouchableOpacity style={styles.sessionRow} onPress={() => setSelectedSession(item)}>
      <View>
        <Text style={styles.eventText}>{item.sessionId || item.id}</Text>
        <Text style={styles.eventTime}>{item.status}</Text>
      </View>
      <Text style={styles.eventTime}>{item?.summary?.totalSleep || '—'}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={ui.colors.textPrimary} />
          <Text style={styles.backLabel}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{dateStr}</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* History View */}
      <View style={styles.history}>
        <Text style={styles.sectionTitle}>Sessions</Text>
        {uid ? (
          sessions.length ? (
            sessions.map((s, idx) => <SessionRow key={s.sessionId || s.id || idx} item={s} />)
          ) : (
            <Text style={styles.emptyText}>No sessions yet</Text>
          )
        ) : (
          <Text style={styles.emptyText}>Sign in to see your sessions</Text>
        )}
      </View>

      {/* Detail View */}
      <ScoreCard />
      <TimelineBar distribution={summary?.distribution} />
      <SnoreIntensityGraph intensity={intensitySeries} />
      <DistributionPie distribution={summary?.distribution} />
      <SummaryCard />

      {loadingCsv && (
        <View style={{ marginTop: ui.spacing.md }}>
          <ActivityIndicator color={ui.colors.accentCyan} />
        </View>
      )}
      {!!csvError && <Text style={[styles.emptyText, { color: ui.colors.danger }]}>{csvError}</Text>}

      <View style={styles.actionsRow}>
        <TouchableOpacity onPress={shareReport} style={[styles.actionBtn, styles.secondaryBtn]}>
          <Text style={styles.actionText}>Share</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ui.colors.bg, paddingTop: ui.spacing.xl, paddingHorizontal: ui.spacing.lg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backLabel: { color: ui.colors.textPrimary, marginLeft: 6 },
  title: { color: ui.colors.textPrimary, fontSize: ui.fontSizes.xl, fontWeight: '600' },
  scoreCard: { alignItems: 'center', marginTop: ui.spacing.lg },
  scoreText: { position: 'absolute', top: 48, color: ui.colors.textPrimary, fontSize: ui.fontSizes.xxl, fontWeight: '700' },
  scoreLabel: { marginTop: 8, color: ui.colors.textSecondary },
  timeline: { marginTop: ui.spacing.lg, padding: ui.spacing.md, backgroundColor: ui.colors.surface, borderRadius: ui.radii.lg, ...ui.shadows.soft },
  graphWrap: { marginTop: ui.spacing.md, padding: ui.spacing.md, backgroundColor: ui.colors.surface, borderRadius: ui.radii.lg },
  events: { marginTop: ui.spacing.lg },
  sectionTitle: { color: ui.colors.textSecondary, marginBottom: ui.spacing.sm },
  eventRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderColor: ui.colors.divider },
  eventText: { color: ui.colors.textPrimary },
  eventTime: { color: ui.colors.textSecondary },
  emptyText: { color: ui.colors.textSecondary },
  actionsRow: { flexDirection: 'row', marginTop: ui.spacing.lg },
  actionBtn: { flex: 1, height: 46, borderRadius: ui.radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: ui.colors.accentCyan },
  secondaryBtn: { backgroundColor: ui.colors.surfaceAlt },
  actionText: { color: ui.colors.textPrimary, fontWeight: '600' },
  history: { marginTop: ui.spacing.xl },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  sessionRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderColor: ui.colors.divider },
  summaryCard: { marginTop: ui.spacing.md, padding: ui.spacing.md, backgroundColor: ui.colors.surfaceAlt, borderRadius: ui.radii.lg },
  summaryTitle: { color: ui.colors.textSecondary, marginBottom: ui.spacing.sm },
  summaryText: { color: ui.colors.textPrimary },
});

export default ReportDesign;