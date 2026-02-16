# KonnectApp - React Native Technical Assessment

A single-screen React Native application featuring camera preview, comprehensive permission handling, and VoIP-style notifications that persist when the app is minimized.

## Features

- ✅ **Camera Preview & Stream Management**
  - Real-time camera preview using `react-native-vision-camera`
  - Toggle between front and back cameras
  - Microphone mute/unmute controls
  - Proper memory cleanup on component unmount

- ✅ **Permission Handling**
  - Custom `useAppPermissions` hook for managing CAMERA and RECORD_AUDIO permissions
  - Graceful handling of denied permissions without app crashes
  - Direct link to System Settings when permissions are permanently denied
  - Permission status display

- ✅ **VoIP-Style Notifications**
  - High-priority incoming call notifications using `@notifee/react-native`
  - Android: Urgent importance channel with full-screen intent
  - iOS: Critical alerts with custom sound
  - Accept and Decline action buttons
  - Notification persists when app is minimized

- ✅ **Background Behavior**
  - Notifications trigger successfully when app is in background
  - Support for data-only push notifications
  - Proper foreground and background event handling

## Project Structure

```
KonnectApp/
├── src/
│   ├── hooks/
│   │   └── useAppPermissions.ts    # Custom hook for permission management
│   ├── screens/
│   │   └── CameraScreen.tsx        # Main camera screen component
│   ├── services/
│   │   └── notificationService.ts  # Notification handling service
│   └── types/
│       └── index.ts                # TypeScript type definitions
├── ios/
│   └── KonnectApp/
│       └── Info.plist              # iOS permissions configuration
├── android/
│   └── app/
│       └── src/
│           └── main/
│               └── AndroidManifest.xml  # Android permissions configuration
└── App.tsx                         # Main app entry point
```

## Prerequisites

- Node.js >= 22.11.0
- React Native 0.84.0
- For iOS: Xcode 14+ and CocoaPods
- For Android: Android Studio and JDK 17+

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd KonnectApp
```

### 2. Install Dependencies

```bash
npm install
```

### 3. iOS Setup

```bash
cd ios
pod install
cd ..
```

**Important iOS Configuration:**
- The app uses critical alerts on iOS. This requires special entitlements from Apple.
- For testing purposes, the app will work with standard notifications.
- `Info.plist` has been configured with the following permissions:
  - `NSCameraUsageDescription`: Camera access for video calls
  - `NSMicrophoneUsageDescription`: Microphone access for audio

### 4. Android Setup

**Important Android Configuration:**
- Minimum SDK Version: 21
- Target SDK Version: 34
- Required permissions are already configured in `AndroidManifest.xml`:
  - `CAMERA`: For camera access
  - `RECORD_AUDIO`: For microphone access
  - `POST_NOTIFICATIONS`: For Android 13+ notification support
  - `VIBRATE`: For notification vibration
  - `WAKE_LOCK`: For VoIP-style notifications

No additional Android configuration is needed.

## Running the App

### iOS

```bash
npm run ios
# or
npx react-native run-ios
```

**Testing on Physical Device:**
```bash
npx react-native run-ios --device "Your iPhone Name"
```

### Android

```bash
npm run android
# or
npx react-native run-android
```

**Note:** For Android, ensure you have an emulator running or a physical device connected via USB with USB debugging enabled.

## Testing Features

### 1. Permission Testing

When you first launch the app:
1. You'll see a permission request screen
2. Tap "Request Permissions" to grant camera and microphone access
3. If denied, tap "Open Settings" to manually enable permissions

### 2. Camera Controls

Once permissions are granted:
- **Flip Camera**: Toggle between front and back cameras
- **Mute/Unmute**: Control microphone audio
- **Test Call**: Trigger an incoming call notification

### 3. VoIP Notification Testing

To test background notifications:
1. Grant all permissions
2. Tap the "📞 Test Call" button
3. Minimize the app (go to home screen or switch to another app)
4. You'll see a high-priority incoming call notification with:
   - Caller name ("John Doe")
   - Accept button (opens the app)
   - Decline button (dismisses the notification)

**Android Testing:**
- Notification appears as a heads-up notification
- Vibration pattern: 300ms pause, 500ms vibration
- Sound and LED light notifications enabled

**iOS Testing:**
- Critical alert with high priority
- Custom sound (system default)
- Action buttons in notification

## Key Implementation Details

### useAppPermissions Hook

Located in `src/hooks/useAppPermissions.ts`:
- Manages camera and microphone permissions
- Platform-agnostic (iOS/Android)
- Returns permission status and helper functions
- Handles blocked permissions gracefully

### NotificationService

Located in `src/services/notificationService.ts`:
- Creates high-priority notification channels
- Implements `triggerIncomingCall()` function
- Handles Accept/Decline actions
- Supports both foreground and background events

### CameraScreen Component

Located in `src/screens/CameraScreen.tsx`:
- Uses `react-native-vision-camera` for efficient camera handling
- Implements proper cleanup in `useEffect` return function
- Real-time camera switching and audio control
- Integrated notification testing

## Configuration Files

### iOS - Info.plist

Key permissions added:
```xml
<key>NSCameraUsageDescription</key>
<string>This app requires camera access to enable video calls and streaming.</string>
<key>NSMicrophoneUsageDescription</key>
<string>This app requires microphone access to enable audio in video calls.</string>
```

### Android - AndroidManifest.xml

Key permissions added:
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.VIBRATE" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
```

## Troubleshooting

### iOS Issues

**Problem:** Camera doesn't show up
- **Solution:** Check `Info.plist` permissions and restart the app after installation

**Problem:** Notifications don't appear
- **Solution:** Check notification settings in iOS Settings > KonnectApp

### Android Issues

**Problem:** Camera permission denied
- **Solution:** Go to Settings > Apps > KonnectApp > Permissions and enable Camera

**Problem:** Notifications don't show
- **Solution:** Check notification settings in Settings > Apps > KonnectApp > Notifications

### General Issues

**Problem:** App crashes on permission request
- **Solution:** This implementation handles permission denials gracefully. If crashes occur, check the console for specific errors.

**Problem:** Camera cleanup warnings
- **Solution:** The app properly stops all camera tracks in the `useEffect` cleanup function.

## Dependencies

### Core Dependencies
- `react-native-vision-camera` (^4.7.3): Modern camera library for React Native
- `@notifee/react-native` (^9.1.8): Local notification library with rich features
- `react-native-permissions` (^5.4.4): Unified permission API for iOS and Android

### Dev Dependencies
- TypeScript (^5.8.3)
- ESLint (^8.19.0)
- Jest (^29.6.3)
- Prettier (2.8.8)

## Performance Considerations

- Camera streams are properly cleaned up on component unmount to prevent memory leaks
- Notification service uses singleton pattern for efficient resource management
- Permission checks are cached to avoid unnecessary native bridge calls

## Next Steps

For production deployment:
1. Configure proper app icons and splash screens
2. Set up push notification backend for remote triggers
3. Implement CallKit integration for iOS (requires paid Apple Developer account)
4. Add crash reporting (e.g., Sentry, Firebase Crashlytics)
5. Implement proper video call signaling server
6. Add end-to-end encryption for video streams

## License

This project is created for technical assessment purposes.

## Contact

For questions or issues, please create an issue in the repository.
