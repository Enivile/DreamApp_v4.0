import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop, Rect } from 'react-native-svg';
import colors from '../../../theme/colors';

const { width } = Dimensions.get('window');
const WAVE_WIDTH = Math.min(width * 0.9, 360);
const WAVE_HEIGHT = 140;
const BASELINE = WAVE_HEIGHT * 0.55;
const MAX_AMPLITUDE = WAVE_HEIGHT * 0.28; // peak amplitude
const POINTS = 64; // number of segments for the wave

// Bars config
const BARS = 24;
const BAR_GAP = 4;
const BAR_WIDTH = Math.floor((WAVE_WIDTH - (BARS - 1) * BAR_GAP) / BARS);
const BAR_MAX_HEIGHT = WAVE_HEIGHT * 0.6;

// Build a smooth sine wave path with given amplitude, frequency and phase
function buildWavePath(amplitude, phase, frequency = 1) {
  const dx = WAVE_WIDTH / (POINTS - 1);
  let path = `M 0 ${BASELINE}`;
  for (let i = 0; i < POINTS; i++) {
    const x = i * dx;
    const t = (x / WAVE_WIDTH) * Math.PI * 2 * frequency + phase;
    const y = BASELINE + Math.sin(t) * amplitude;
    path += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  // close to baseline to create a filled shape
  path += ` L ${WAVE_WIDTH} ${BASELINE} L 0 ${BASELINE} Z`;
  return path;
}

const WaveformVisualizer = ({ audioLevel = 0, isRecording = false }) => {
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);
  const phase1Ref = useRef(0);
  const phase2Ref = useRef(0);
  const phase3Ref = useRef(0);
  const targetAmpRef = useRef(4);
  const displayAmpRef = useRef(4);
  const [path1, setPath1] = useState(() => buildWavePath(6, 0, 0.8));
  const [path2, setPath2] = useState(() => buildWavePath(4, Math.PI / 3, 1.1));
  const [path3, setPath3] = useState(() => buildWavePath(2, Math.PI / 2, 1.6));
  const [bars, setBars] = useState(Array.from({ length: BARS }, () => 10));

  // Smooth amplitude towards target based on audioLevel
  useEffect(() => {
    const clamped = Math.max(0, Math.min(1, audioLevel));
    const targetAmp = Math.max(4, clamped * MAX_AMPLITUDE);
    targetAmpRef.current = targetAmp;
  }, [audioLevel]);

  // Animation loop for phases, easing amplitude, and bars
  useEffect(() => {
    const tick = (ts) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000; // seconds
      lastTsRef.current = ts;

      // advance phase with parallax speeds
      phase1Ref.current += (isRecording ? 1.8 : 1.2) * dt * Math.PI * 2 * 0.25;
      phase2Ref.current += (isRecording ? 2.4 : 1.6) * dt * Math.PI * 2 * 0.25;
      phase3Ref.current += (isRecording ? 3.0 : 2.0) * dt * Math.PI * 2 * 0.25;

      // exponential ease of displayed amplitude towards target
      const ease = Math.min(1, dt * 8);
      displayAmpRef.current += (targetAmpRef.current - displayAmpRef.current) * ease;

      // Update wave paths with different frequencies and slight amplitude scaling
      const amp1 = displayAmpRef.current * 1.0;
      const amp2 = displayAmpRef.current * 0.65;
      const amp3 = displayAmpRef.current * 0.35;
      const newPath1 = buildWavePath(amp1, phase1Ref.current, 0.9);
      const newPath2 = buildWavePath(amp2, phase2Ref.current, 1.3);
      const newPath3 = buildWavePath(amp3, phase3Ref.current, 1.8);
      setPath1(newPath1);
      setPath2(newPath2);
      setPath3(newPath3);

      // Bars: create dancing bars using audio level + oscillation
      const base = Math.max(0.05, Math.min(1, audioLevel));
      const nextBars = new Array(BARS).fill(0).map((_, i) => {
        const osc = Math.abs(Math.sin(phase2Ref.current + i * 0.3));
        const jitter = Math.abs(Math.sin(phase3Ref.current * 0.7 + i * 0.17));
        const level = base * 0.6 + osc * 0.3 + jitter * 0.1;
        return Math.max(8, Math.min(BAR_MAX_HEIGHT, level * BAR_MAX_HEIGHT));
      });
      setBars(nextBars);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTsRef.current = 0;
    };
  }, [isRecording]);

  const gradients = useMemo(
    () => (
      <Defs>
        {/* Wave gradients */}
        <SvgLinearGradient id="waveGrad1" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={colors.accent} stopOpacity={0.85} />
          <Stop offset="50%" stopColor={colors.primary} stopOpacity={0.55} />
          <Stop offset="100%" stopColor={colors.primary} stopOpacity={0.25} />
        </SvgLinearGradient>
        <SvgLinearGradient id="waveGrad2" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={colors.primary} stopOpacity={0.55} />
          <Stop offset="100%" stopColor={colors.primary} stopOpacity={0.2} />
        </SvgLinearGradient>
        <SvgLinearGradient id="waveGrad3" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={colors.softWhite} stopOpacity={0.35} />
          <Stop offset="100%" stopColor={colors.softWhite} stopOpacity={0.1} />
        </SvgLinearGradient>
        {/* Line gradient */}
        <SvgLinearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor={colors.softWhite} stopOpacity={0.7} />
          <Stop offset="100%" stopColor={colors.accent} stopOpacity={0.9} />
        </SvgLinearGradient>
        {/* Bars gradient */}
        <SvgLinearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={colors.accent} stopOpacity={0.9} />
          <Stop offset="100%" stopColor={colors.primary} stopOpacity={0.4} />
        </SvgLinearGradient>
      </Defs>
    ),
    []
  );

  return (
    <View style={styles.container}>
      <Svg width={WAVE_WIDTH} height={WAVE_HEIGHT}>
        {gradients}
        {/* Layered waves */}
        <Path d={path3} fill="url(#waveGrad3)" />
        <Path d={path2} fill="url(#waveGrad2)" />
        <Path d={path1} fill="url(#waveGrad1)" />
        {/* Top highlight stroke following the primary curve */}
        <Path d={path1.replace(' Z', '')} fill="none" stroke="url(#lineGrad)" strokeWidth={2} />

        {/* Dancing bars overlay */}
        {bars.map((h, i) => {
          const x = i * (BAR_WIDTH + BAR_GAP);
          const y = WAVE_HEIGHT - h;
          return (
            <Rect key={`bar-${i}`} x={x} y={y} width={BAR_WIDTH} height={h} rx={BAR_WIDTH / 3} ry={BAR_WIDTH / 3} fill="url(#barGrad)" />
          );
        })}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
});

export default WaveformVisualizer;