import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Modal, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import ui from '../../theme';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const DEFAULT_MIX = {
  Wind: { playing: false, volume: 0.6 },
  Ocean: { playing: false, volume: 0.5 },
  Rain: { playing: false, volume: 0.7 },
  Birds: { playing: false, volume: 0.4 },
};

const MixerDesign = () => {
  const navigation = useNavigation();
  const [currentMix, setCurrentMix] = useState(DEFAULT_MIX);
  const [savedMixes, setSavedMixes] = useState([]);
  const [showSave, setShowSave] = useState(false);
  const [tempName, setTempName] = useState('My Soundscape');

  const tiles = useMemo(() => Object.keys(currentMix), [currentMix]);

  const setVolume = (key, vol) => {
    setCurrentMix((prev) => ({ ...prev, [key]: { ...prev[key], volume: Math.max(0, Math.min(1, vol)) } }));
  };
  const togglePlay = (key) => {
    setCurrentMix((prev) => ({ ...prev, [key]: { ...prev[key], playing: !prev[key].playing } }));
  };

  const saveMix = () => {
    if (!tempName?.trim()) return;
    setSavedMixes((prev) => [{ name: tempName.trim(), mix: currentMix }, ...prev]);
    setShowSave(false);
  };

  const loadMix = (mix) => {
    setCurrentMix(mix);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={ui.colors.textPrimary} />
          <Text style={styles.backLabel}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Mixer</Text>
        <View style={{ width: 60 }} />
      </View>

      <View style={styles.tilesGrid}>
        {tiles.map((key) => {
          const item = currentMix[key];
          return (
            <View key={key} style={styles.tile}>
              <View style={styles.tileHeader}>
                <View style={styles.tileIconWrap}>
                  <Ionicons name="musical-notes-outline" size={20} color={ui.colors.accentCyan} />
                </View>
                <Text style={styles.tileLabel}>{key}</Text>
                <TouchableOpacity onPress={() => togglePlay(key)}>
                  <Ionicons name={item.playing ? 'pause' : 'play'} size={20} color={ui.colors.textPrimary} />
                </TouchableOpacity>
              </View>
              <View style={styles.sliderTrack}>
                <View style={[styles.sliderFill, { width: `${item.volume * 100}%` }]} />
                <Pressable
                  style={[styles.sliderThumb, { left: `${item.volume * 100}%` }]}
                  onPress={(e) => {
                    // no-op
                  }}
                  onTouchMove={(e) => {
                    try {
                      const pageX = e.nativeEvent.pageX;
                      // calculate relative position
                      const trackLeft = (width * 0.9 - width * 0.86) / 2; // approximate within margins
                      const x = Math.max(0, Math.min(width * 0.86, pageX - trackLeft));
                      const vol = x / (width * 0.86);
                      setVolume(key, vol);
                    } catch {}
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity onPress={() => setShowSave(true)} style={{ flex: 1 }}>
          <LinearGradient colors={[ui.colors.accentCyan, ui.colors.accentPurple]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.actionBtn}>
            <Text style={styles.actionText}>Save Mix</Text>
          </LinearGradient>
        </TouchableOpacity>
        <View style={{ width: ui.spacing.md }} />
        <TouchableOpacity onPress={() => setCurrentMix(DEFAULT_MIX)} style={{ flex: 1 }}>
          <View style={[styles.actionBtn, styles.secondaryBtn]}>
            <Text style={styles.actionText}>Reset</Text>
          </View>
        </TouchableOpacity>
      </View>

      {savedMixes.length > 0 && (
        <View style={styles.collections}>
          <Text style={styles.collectionsTitle}>Collections</Text>
          <View style={styles.collectionsRow}>
            {savedMixes.map((m, idx) => (
              <TouchableOpacity key={idx} onPress={() => loadMix(m.mix)} style={styles.collectionChip}>
                <Text style={styles.collectionText}>{m.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {showSave && (
        <View style={styles.modalRoot}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Save soundscape</Text>
            <Text style={styles.modalBody}>Enter a name and save for quick access.</Text>
            <View style={styles.fakeInput}><Text style={styles.fakeInputText}>{tempName}</Text></View>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={saveMix} style={{ flex: 1 }}>
                <LinearGradient colors={[ui.colors.accentCyan, ui.colors.accentPurple]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.actionBtn}>
                  <Text style={styles.actionText}>Save</Text>
                </LinearGradient>
              </TouchableOpacity>
              <View style={{ width: ui.spacing.md }} />
              <TouchableOpacity onPress={() => setShowSave(false)} style={{ flex: 1 }}>
                <View style={[styles.actionBtn, styles.secondaryBtn]}>
                  <Text style={styles.actionText}>Cancel</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ui.colors.bg,
    paddingHorizontal: ui.spacing.lg,
    paddingTop: ui.spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backLabel: { color: ui.colors.textPrimary, marginLeft: 6 },
  title: { color: ui.colors.textPrimary, fontSize: ui.fontSizes.xl, fontWeight: '600' },
  tilesGrid: { marginTop: ui.spacing.lg },
  tile: {
    backgroundColor: ui.colors.surface,
    borderRadius: ui.radii.lg,
    padding: ui.spacing.md,
    marginBottom: ui.spacing.md,
    ...ui.shadows.soft,
  },
  tileHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ui.colors.surfaceAlt,
  },
  tileLabel: { color: ui.colors.textPrimary, fontSize: ui.fontSizes.lg, fontWeight: '600', flex: 1, marginLeft: ui.spacing.sm },
  sliderTrack: {
    height: 22,
    borderRadius: ui.radii.md,
    backgroundColor: ui.colors.surfaceAlt,
    marginTop: ui.spacing.md,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: ui.colors.accentCyan,
    opacity: 0.6,
  },
  sliderThumb: {
    position: 'absolute',
    top: -6,
    width: 14,
    height: 34,
    borderRadius: 8,
    backgroundColor: ui.colors.accentPurple,
  },
  actionsRow: { flexDirection: 'row', marginTop: ui.spacing.lg },
  actionBtn: {
    height: 46,
    borderRadius: ui.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: { backgroundColor: ui.colors.surfaceAlt },
  actionText: { color: ui.colors.textPrimary, fontSize: ui.fontSizes.md, fontWeight: '600' },
  collections: { marginTop: ui.spacing.xl },
  collectionsTitle: { color: ui.colors.textSecondary, marginBottom: ui.spacing.sm },
  collectionsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  collectionChip: {
    paddingHorizontal: ui.spacing.md,
    paddingVertical: 8,
    backgroundColor: ui.colors.surfaceAlt,
    borderRadius: ui.radii.md,
    marginRight: ui.spacing.sm,
    marginBottom: ui.spacing.sm,
  },
  collectionText: { color: ui.colors.textPrimary },
  modalRoot: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  modalCard: {
    width: width * 0.86,
    backgroundColor: ui.colors.surfaceAlt,
    borderRadius: ui.radii.lg,
    padding: ui.spacing.lg,
    ...ui.shadows.medium,
  },
  modalTitle: { color: ui.colors.textPrimary, fontSize: ui.fontSizes.lg, fontWeight: '600', textAlign: 'center' },
  modalBody: { color: ui.colors.textSecondary, textAlign: 'center', marginTop: ui.spacing.sm },
  fakeInput: {
    marginTop: ui.spacing.md,
    height: 44,
    borderRadius: ui.radii.md,
    backgroundColor: ui.colors.surface,
    paddingHorizontal: ui.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fakeInputText: { color: ui.colors.textSecondary },
  modalActions: { flexDirection: 'row', marginTop: ui.spacing.lg },
});

export default MixerDesign;