// ✅ tracker.js
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Modal,
  SafeAreaView,
  Platform,
} from "react-native";
import { Audio } from "expo-av";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as FileSystem from "expo-file-system";
import colors from "../../theme/colors";
import FirstOpenModal from "./TrackerComponents/FirstOpenModal";
import AudioPlayer from "./TrackerComponents/AudioPlayer";
import WaveformVisualizer from "./TrackerComponents/WaveformVisualizer";
import * as Notifications from "expo-notifications";
import { useRoute, useNavigation } from "@react-navigation/native";

const { width, height } = Dimensions.get("window");

const FIRST_OPEN_KEY = "@tracker_first_open";
const ALARM_TIME_KEY = "@tracker_alarm_time";
const RECORDING_DIRECTORY = FileSystem.documentDirectory + "sleep_recordings/";

const Tracker = () => {
  // State management
  const [showFirstOpenModal, setShowFirstOpenModal] = useState(false);
  const [screen, setScreen] = useState("start"); // start, alarm, tracking
  const [currentTime, setCurrentTime] = useState(new Date());
  const [alarmTime, setAlarmTime] = useState(null);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  // Replace audio visualizer state with elapsed duration and notification id
  const [recordingDurationMs, setRecordingDurationMs] = useState(0);
  const [notificationId, setNotificationId] = useState(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [playerState, setPlayerState] = useState({
    isPlaying: false,
    currentAid: null,
    progress: 0,
  });

  // Refs
  const recording = useRef(null);
  const recordingPath = useRef(null);
  const timeInterval = useRef(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Access route and navigation for tab-press-driven dialog
  const route = useRoute();
  const navigation = useNavigation();

  // Check if it's the first open
  useEffect(() => {
    checkFirstOpen();
    ensureDirectoryExists();
    // Ensure notification channel exists (Android)
    if (Platform.OS === "android") {
      Notifications.setNotificationChannelAsync("recording", {
        name: "Recording",
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: false,
      });
    }
    return () => {
      if (timeInterval.current) clearInterval(timeInterval.current);
      stopRecording();
    };
  }, []);

  // Start time update interval when in tracking mode
  useEffect(() => {
    if (screen === "tracking") {
      timeInterval.current = setInterval(() => {
        setCurrentTime(new Date());
      }, 1000);
    } else {
      if (timeInterval.current) clearInterval(timeInterval.current);
    }
    return () => {
      if (timeInterval.current) clearInterval(timeInterval.current);
    };
  }, [screen]);

  // Pulse animation for start button
  useEffect(() => {
    if (screen === "start") {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [screen]);

  // Open dialog only when Tracker tab is pressed and not already recording
  useEffect(() => {
    if (route?.params?.openTrackerDialog) {
      if (!isRecording) {
        setShowFirstOpenModal(true);
      }
      // Reset the param to avoid re-opening on re-renders
      navigation.setParams({ openTrackerDialog: undefined });
    }
  }, [route?.params?.openTrackerDialog, isRecording, navigation]);


  // Check if this is the first time opening the tracker
  const checkFirstOpen = async () => {
    try {
      // Do not auto-open the dialog on mount; only load saved alarm time
      const savedAlarmTime = await AsyncStorage.getItem(ALARM_TIME_KEY);
      if (savedAlarmTime) {
        setAlarmTime(new Date(savedAlarmTime));
      }
    } catch (error) {
      console.error("Error initializing tracker:", error);
    }
  };

  // Create directory for recordings if it doesn't exist
  const ensureDirectoryExists = async () => {
    try {
      const dirInfo = await FileSystem.getInfoAsync(RECORDING_DIRECTORY);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(RECORDING_DIRECTORY, { intermediates: true });
      }
    } catch (error) {
      console.error("Error creating directory:", error);
    }
  };

  // Handle first open modal close
  const handleFirstOpenModalClose = async () => {
    try {
      await AsyncStorage.setItem(FIRST_OPEN_KEY, "seen");
      setShowFirstOpenModal(false);
    } catch (error) {
      console.error("Error saving first open status:", error);
    }
  };

  // Handle start button press
  const handleStartPress = () => {
    setScreen("alarm");
  };

  // Handle alarm time selection
  const handleTimeChange = (event, selectedTime) => {
    setShowTimePicker(false);
    if (selectedTime) {
      setAlarmTime(selectedTime);
    }
  };

  // Handle alarm confirmation
  const handleAlarmConfirm = async () => {
    if (alarmTime) {
      try {
        await AsyncStorage.setItem(ALARM_TIME_KEY, alarmTime.toISOString());
        setScreen("tracking");
        startRecording();
      } catch (error) {
        console.error("Error saving alarm time:", error);
      }
    }
  };

  // Start audio recording
  const startRecording = async () => {
    try {
      // Request permissions
      const permissionResponse = await Audio.requestPermissionsAsync();
      if (permissionResponse.status !== "granted") {
        alert("Permission to access microphone is required!");
        return;
      }
  
      // Set audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: true,
      });
  
      // Create recording
      const recordingOptions = {
        isMeteringEnabled: true,
        android: {
          extension: ".wav",
          outputFormat: Audio.RECORDING_OPTION_ANDROID_OUTPUT_FORMAT_DEFAULT,
          audioEncoder: Audio.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_DEFAULT,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: ".wav",
          audioQuality: Audio.RECORDING_OPTION_IOS_AUDIO_QUALITY_MEDIUM,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
      };
  
      const { recording: newRecording } = await Audio.Recording.createAsync(recordingOptions);
      recording.current = newRecording;
  
      // Set up recording status update to get elapsed duration
      recording.current.setOnRecordingStatusUpdate(status => {
        if (status.isRecording) {
          setRecordingDurationMs(status.durationMillis || 0);
          if (typeof status.metering === "number") {
            const normalized = Math.min(1, Math.max(0, (status.metering + 160) / 160));
            setAudioLevel(normalized);
          }
        }
      });
  
      // Optionally adjust progress update interval for iOS
      if (Platform.OS === 'ios') {
        await recording.current.setProgressUpdateInterval(500);
      }
  
      // Set filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      recordingPath.current = `${RECORDING_DIRECTORY}sleep_recording_${timestamp}.wav`;
  
      setIsRecording(true);
  
      // Show notification that recording is in progress
      try {
        // Ensure we have notification permissions (required on iOS, recommended on Android)
        const { status: notifStatus } = await Notifications.getPermissionsAsync();
        if (notifStatus !== "granted") {
          await Notifications.requestPermissionsAsync();
        }
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: "Sleep Tracker",
            body: "Recording in progress",
            sound: null,
            data: { navigateTo: "Tracker" },
          },
          trigger: {
            channelId: "recording",
          },
        });
        setNotificationId(id);
      } catch (notifyErr) {
        console.warn("Unable to show recording notification:", notifyErr?.message || notifyErr);
      }
  
      // INTEGRATION POINT: Backend call to start session
      // Example: await api.startRecordingSession({ startTime: new Date(), alarmTime });
  
    } catch (error) {
      console.error("Failed to start recording", error);
      alert("Failed to start recording. Please try again.");
    }
  };

  // Stop audio recording
  const stopRecording = async () => {
    if (recording.current) {
      try {
        await recording.current.stopAndUnloadAsync();
        
        // Save recording to file system
        const uri = recording.current.getURI();
        if (uri && recordingPath.current) {
          await FileSystem.moveAsync({
            from: uri,
            to: recordingPath.current,
          });
          // INTEGRATION POINT: Upload recording to backend
          // Example: await api.uploadRecording(recordingPath.current);
        }
        
        recording.current = null;
        setIsRecording(false);
        setRecordingDurationMs(0);
        setAudioLevel(0);
  
        // Dismiss ongoing recording notification
        if (notificationId) {
          try {
            await Notifications.dismissNotificationAsync(notificationId);
          } catch (notifyErr) {
            console.warn("Unable to dismiss recording notification:", notifyErr?.message || notifyErr);
          }
          setNotificationId(null);
        }
  
        // INTEGRATION POINT: Backend call to end session
        // Example: await api.endRecordingSession({ endTime: new Date() });
        
      } catch (error) {
        console.error("Failed to stop recording", error);
      }
    }
  
    // Removed Android audio-level simulation interval cleanup since visualizer is removed
  };

  // Handle stop tracking
  const handleStopTracking = async () => {
    await stopRecording();
    setScreen("start");
  };

  // Format time for display
  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Format elapsed recording duration (HH:MM:SS or MM:SS)
  const formatDuration = (ms) => {
    const totalSeconds = Math.floor((ms || 0) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const hh = hours > 0 ? String(hours).padStart(2, '0') + ':' : '';
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    return `${hh}${mm}:${ss}`;
  };

  // Render the start screen
  const renderStartScreen = () => {
    return (
      <View style={styles.startContainer}>
        <Animated.View
          style={[
            styles.startButtonContainer,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <TouchableOpacity
            style={styles.startButton}
            onPress={handleStartPress}
            activeOpacity={0.7}
          >
            <Ionicons name="mic-outline" size={40} color={colors.whiteText} />
            <Text style={styles.startButtonText}>Start</Text>
          </TouchableOpacity>
        </Animated.View>
        <Text style={styles.startHelpText}>
          Tap to start sleep tracking
        </Text>
      </View>
    );
  };

  // Render the alarm setup screen
  const renderAlarmScreen = () => {
    return (
      <View style={styles.alarmContainer}>
        <Text style={styles.alarmTitle}>Set Wake-Up Time</Text>
        
        <TouchableOpacity
          style={styles.timePickerButton}
          onPress={() => setShowTimePicker(true)}
        >
          <Text style={styles.timePickerText}>
            {alarmTime ? formatTime(alarmTime) : "Select Time"}
          </Text>
          <Ionicons name="time-outline" size={24} color={colors.whiteText} />
        </TouchableOpacity>
        
        {showTimePicker && (
          <DateTimePicker
            value={alarmTime || new Date()}
            mode="time"
            is24Hour={false}
            display="default"
            onChange={handleTimeChange}
          />
        )}
        
        <View style={styles.alarmButtonsContainer}>
          <TouchableOpacity
            style={[styles.alarmButton, styles.cancelButton]}
            onPress={() => setScreen("start")}
          >
            <Text style={styles.alarmButtonText}>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.alarmButton,
              styles.confirmButton,
              !alarmTime && styles.disabledButton,
            ]}
            onPress={handleAlarmConfirm}
            disabled={!alarmTime}
          >
            <Text style={styles.alarmButtonText}>Confirm</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Render the tracking screen
  const renderTrackingScreen = () => {
    return (
      <SafeAreaView style={styles.trackingContainer}>
        <View style={styles.timeContainer}>
          <Text style={styles.currentTimeText}>{formatTime(currentTime)}</Text>
          <Text style={styles.alarmTimeText}>
            Alarm: {alarmTime ? formatTime(alarmTime) : "Not Set"}
          </Text>
        </View>
        
        <View style={styles.playerContainer}>
          <AudioPlayer
            isPlaying={playerState.isPlaying}
            currentAid={playerState.currentAid}
            progress={playerState.progress}
            onPlayPause={() => {
              setPlayerState(prev => ({
                ...prev,
                isPlaying: !prev.isPlaying
              }));
            }}
          />
        </View>
        
        <View style={styles.waveformContainer}>
          <WaveformVisualizer audioLevel={audioLevel} isRecording={isRecording} />
          {/* Recording status info below visualizer */}
          <View style={styles.recordingInfoContainer}>
            <Text style={styles.recordingLabel}>Recording time</Text>
            <Text style={styles.recordingTimeText}>{formatDuration(recordingDurationMs)}</Text>
          </View>
        </View>
        
        <TouchableOpacity
          style={styles.stopButton}
          onPress={handleStopTracking}
        >
          <Ionicons name="stop-circle-outline" size={30} color={colors.whiteText} />
          <Text style={styles.stopButtonText}>Stop Tracking</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  };

  // Render the appropriate screen
  const renderScreen = () => {
    switch (screen) {
      case "start":
        return renderStartScreen();
      case "alarm":
        return renderAlarmScreen();
      case "tracking":
        return renderTrackingScreen();
      default:
        return renderStartScreen();
    }
  };

  return (
    <View style={styles.container}>
      {renderScreen()}
      <FirstOpenModal
        visible={showFirstOpenModal && !isRecording}
        onClose={handleFirstOpenModalClose}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.darkBackground,
  },
  
  // Start Screen Styles
  startContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  startButtonContainer: {
    marginBottom: 20,
  },
  startButton: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  startButtonText: {
    color: colors.whiteText,
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 8,
  },
  startHelpText: {
    color: colors.softWhite,
    fontSize: 16,
    textAlign: "center",
  },
  
  // Alarm Screen Styles
  alarmContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  alarmTitle: {
    color: colors.whiteText,
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 30,
  },
  timePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.lightBackground,
    borderRadius: 12,
    padding: 15,
    width: "80%",
    marginBottom: 40,
  },
  timePickerText: {
    color: colors.whiteText,
    fontSize: 20,
  },
  alarmButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "80%",
  },
  alarmButton: {
    padding: 15,
    borderRadius: 12,
    width: "45%",
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "rgba(255,59,48,0.2)",
    borderWidth: 1,
    borderColor: colors.error,
  },
  confirmButton: {
    backgroundColor: colors.primary,
  },
  disabledButton: {
    opacity: 0.5,
  },
  alarmButtonText: {
    color: colors.whiteText,
    fontSize: 16,
    fontWeight: "bold",
  },
  
  // Tracking Screen Styles
  trackingContainer: {
    flex: 1,
    padding: 20,
  },
  timeContainer: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  currentTimeText: {
    color: colors.whiteText,
    fontSize: 48,
    fontWeight: "bold",
  },
  alarmTimeText: {
    color: colors.softWhite,
    fontSize: 16,
    marginTop: 5,
  },
  playerContainer: {
    marginBottom: 30,
  },
  waveformContainer: {
    flex: 1,
    justifyContent: "flex-end",
    marginBottom: 20,
  },
  // New recording info styles (replaces audio visualizer)
  recordingInfoContainer: {
    alignItems: "center",
    paddingVertical: 10,
    marginBottom: 10,
  },
  recordingLabel: {
    color: colors.softWhite,
    fontSize: 14,
    marginBottom: 4,
  },
  recordingTimeText: {
    color: colors.whiteText,
    fontSize: 32,
    fontWeight: "bold",
  },
  stopButton: {
    flexDirection: "row",
    backgroundColor: colors.error,
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 60,
  },
  stopButtonText: {
    color: colors.whiteText,
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 10,
  },
});

export default Tracker;
