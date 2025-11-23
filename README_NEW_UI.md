New Dark UI Implementation (Recorder, Mixer, Report)

Overview
This adds a pixel-faithful dark-themed recorder/mixer/report UI inspired by public UI patterns. All naming and assets are neutral and non-infringing.

What changed
- Navigation: The existing bottom-tab route named "Tracker" now points to the new component at src/screens/tracker/TrackerDesign.js. Route name and position are preserved.
- Navigation: The existing bottom-tab route named "Journal" now points to the new component at src/screens/report/ReportDesign.js.
- New screen: src/screens/mixer/MixerDesign.js registered in the stack (AppNavigator) for use via the Tracker bottom controls.
- Design tokens: src/theme.js provides a small ui tokens map for colors, spacing, radii, fonts, and shadows.

Where the old tracker lived
- Old tracker component: src/screens/HomeScreens/Tracker.js.
- Bottom tab route: HomeNavigator.js -> Tab.Screen name="Tracker".
- Replacement: The tab route still uses name "Tracker" but now renders TrackerDesign.

Simulated audio mode
- TrackerDesign includes a SIMULATED_AUDIO_MODE toggle. When true, the waveform animates without accessing the microphone.
- When false, it uses Expo Audio (expo-av) to request microphone permission and update the waveform amplitude using metering.

Fonts & Assets
- The UI uses system fonts by default. To match spec fonts (Inter or Poppins), drop font files into assets/fonts and load them in App.js.
- Waveform is drawn using react-native-svg. Lottie can be added later.

Approximations
- Timeline and event list are illustrative placeholders. Replace with final charts and assets as needed.
- Mixer sliders use a custom thumb/track for now; swap with a production slider when desired.
- Animations are tuned for responsiveness; adjust easing and durations to match final pixel specs.

Dropping final assets
- Fonts: assets/fonts, then wire via Font.loadAsync in App.js.
- Lottie: assets/lottie, import in TrackerDesign and conditionally render.
- Icons: assets/icons; replace Ionicons placeholders.

Routes preserved
- Tracker (bottom tab) -> TrackerDesign.
- Journal (bottom tab) -> ReportDesign.
- Mixer (stack) -> MixerDesign (opened from Tracker bottom control).

Note: No trademarked names, logos, or third-party brand references are included.