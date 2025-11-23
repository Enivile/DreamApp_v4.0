import React from 'react';
import { Modal, View, Text, TouchableOpacity, TouchableWithoutFeedback, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../../../theme/colors';

const FirstOpenModal = ({ visible, onClose }) => {
  const benefits = [
    "Tracks sleep sounds overnight",
    "Detects snoring & awakenings",
    "Produces a simple sleep report",
    "Uses low-power recording and local smoothing"
  ];

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Sleep Tracker</Text>
                <Ionicons name="moon" size={24} color={colors.primary} />
              </View>
              
              <ScrollView style={styles.modalContent}>
                <Text style={styles.modalSubtitle}>
                  Welcome to your sleep tracker! Here's how it helps:
                </Text>
                
                {benefits.map((benefit, index) => (
                  <View key={index} style={styles.benefitItem}>
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                    <Text style={styles.benefitText}>{benefit}</Text>
                  </View>
                ))}
                
                <Text style={styles.modalDescription}>
                  Your sleep data is processed locally for privacy. Set an alarm time and the tracker will record until your wake-up time.
                </Text>
              </ScrollView>
              
              <TouchableOpacity style={styles.startButton} onPress={onClose}>
                <Text style={styles.startButtonText}>Got it</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: colors.lightBackground,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.whiteText,
  },
  modalSubtitle: {
    fontSize: 16,
    color: colors.softWhite,
    marginBottom: 20,
  },
  modalContent: {
    marginBottom: 20,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  benefitText: {
    fontSize: 16,
    color: colors.whiteText,
    marginLeft: 10,
    flex: 1,
  },
  modalDescription: {
    fontSize: 14,
    color: colors.softWhite,
    marginTop: 10,
    lineHeight: 20,
  },
  startButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  startButtonText: {
    color: colors.whiteText,
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default FirstOpenModal;