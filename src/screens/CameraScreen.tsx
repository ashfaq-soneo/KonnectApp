import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  AppState,
  Platform,
  Animated,
  Dimensions,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
} from 'react-native-vision-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppPermissions } from '../hooks/useAppPermissions';
import { NotificationService } from '../services/notificationService';

const { width } = Dimensions.get('window');
const CONTROL_BUTTON_SIZE = Math.min(width / 4, 100);

export const CameraScreen: React.FC = () => {
  const { permissions, requestPermission, openSettings, hasAllPermissions } =
    useAppPermissions();

  const [isActive, setIsActive] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [cameraPosition, setCameraPosition] = useState<'front' | 'back'>('front');
  const [isFlipping, setIsFlipping] = useState(false);
  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const cameraRef = useRef<Camera>(null);
  const flipAnimation = useRef(new Animated.Value(0)).current;
  const appState = useRef(AppState.currentState);

  const currentDevice = useCameraDevice(cameraPosition);

  // Handle app state changes (background/foreground)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App came to foreground - resume camera
        setIsActive(true);
      } else if (
        appState.current === 'active' &&
        nextAppState.match(/inactive|background/)
      ) {
        // App going to background - pause camera to save resources
        setIsActive(false);
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Initialize notification service
  useEffect(() => {
    NotificationService.initialize().catch(error => {
      console.error('Failed to initialize notifications:', error);
    });

    return () => {
      // Cleanup: stop camera on unmount
      setIsActive(false);
    };
  }, []);

  // Monitor camera errors
  useEffect(() => {
    if (!currentDevice && hasAllPermissions) {
      setCameraError('No camera device available');
    } else {
      setCameraError(null);
    }
  }, [currentDevice, hasAllPermissions]);

  const handleToggleCamera = useCallback(() => {
    if (isFlipping) return;

    setIsFlipping(true);

    // Animate flip
    Animated.sequence([
      Animated.timing(flipAnimation, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(flipAnimation, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsFlipping(false);
    });

    setCameraPosition(prev => (prev === 'front' ? 'back' : 'front'));
  }, [isFlipping, flipAnimation]);

  const handleToggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);

  const handleRequestPermissions = useCallback(async () => {
    setIsRequestingPermissions(true);
    try {
      const cameraGranted = await requestPermission('camera');
      if (cameraGranted) {
        await requestPermission('microphone');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to request permissions');
      console.error('Permission error:', error);
    } finally {
      setIsRequestingPermissions(false);
    }
  }, [requestPermission]);

  const handleTriggerCall = useCallback(async () => {
    try {
      await NotificationService.triggerIncomingCall('John Doe');
      Alert.alert(
        'Notification Sent',
        'Minimize the app to see the incoming call notification with Accept/Decline actions.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to trigger notification');
      console.error('Notification error:', error);
    }
  }, []);

  // Permission screen
  if (!hasAllPermissions) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionIcon}>📹</Text>
          <Text style={styles.permissionTitle}>Permissions Required</Text>
          <Text style={styles.permissionText}>
            KonnectApp needs camera and microphone access to enable video calls
            and streaming features.
          </Text>

          <View style={styles.permissionStatusContainer}>
            <View
              style={[
                styles.permissionStatusItem,
                permissions.camera === 'granted' && styles.permissionGranted,
                permissions.camera === 'blocked' && styles.permissionBlocked,
              ]}>
              <Text style={styles.permissionStatusIcon}>
                {permissions.camera === 'granted'
                  ? '✓'
                  : permissions.camera === 'blocked'
                  ? '✗'
                  : '○'}
              </Text>
              <View style={styles.permissionStatusTextContainer}>
                <Text style={styles.permissionStatusTitle}>Camera</Text>
                <Text style={styles.permissionStatusText}>
                  {permissions.camera}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.permissionStatusItem,
                permissions.microphone === 'granted' &&
                  styles.permissionGranted,
                permissions.microphone === 'blocked' &&
                  styles.permissionBlocked,
              ]}>
              <Text style={styles.permissionStatusIcon}>
                {permissions.microphone === 'granted'
                  ? '✓'
                  : permissions.microphone === 'blocked'
                  ? '✗'
                  : '○'}
              </Text>
              <View style={styles.permissionStatusTextContainer}>
                <Text style={styles.permissionStatusTitle}>Microphone</Text>
                <Text style={styles.permissionStatusText}>
                  {permissions.microphone}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              isRequestingPermissions && styles.buttonDisabled,
            ]}
            onPress={handleRequestPermissions}
            disabled={isRequestingPermissions}
            activeOpacity={0.7}>
            {isRequestingPermissions ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>Request Permissions</Text>
            )}
          </TouchableOpacity>

          {(permissions.camera === 'blocked' ||
            permissions.microphone === 'blocked') && (
            <>
              <Text style={styles.helpText}>
                Permissions are blocked. Please enable them in Settings.
              </Text>
              <TouchableOpacity
                style={[styles.button, styles.settingsButton]}
                onPress={openSettings}
                activeOpacity={0.7}>
                <Text style={styles.buttonText}>⚙️ Open Settings</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  // Loading screen
  if (!currentDevice || cameraError) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>
          {cameraError || 'Loading camera...'}
        </Text>
        {cameraError && (
          <TouchableOpacity
            style={[styles.button, { marginTop: 20 }]}
            onPress={() => setCameraPosition(prev => prev === 'front' ? 'back' : 'front')}
            activeOpacity={0.7}>
            <Text style={styles.buttonText}>Try Other Camera</Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    );
  }

  const flipInterpolate = flipAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  // Main camera view
  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [{ rotateY: flipInterpolate }],
          },
        ]}>
        <Camera
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          device={currentDevice}
          isActive={isActive}
          audio={!isMuted}
          video={true}
        />
      </Animated.View>

      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.title}>KonnectApp</Text>
            <View style={styles.statusIndicator}>
              <View style={[styles.statusDot, isActive && styles.statusDotActive]} />
              <Text style={styles.statusText}>
                {isActive ? 'Live' : 'Paused'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.spacer} />

        {/* Controls */}
        <View style={styles.controlsSection}>
          {/* Info Bar */}
          <View style={styles.infoBar}>
            <View style={styles.infoItem}>
              <Text style={styles.infoIcon}>📹</Text>
              <Text style={styles.infoText}>
                {cameraPosition === 'front' ? 'Front' : 'Back'}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoIcon}>
                {isMuted ? '🔇' : '🎤'}
              </Text>
              <Text style={styles.infoText}>
                {isMuted ? 'Muted' : 'Active'}
              </Text>
            </View>
          </View>

          {/* Main Controls */}
          <View style={styles.controls}>
            <TouchableOpacity
              style={[styles.controlButton, isFlipping && styles.controlButtonDisabled]}
              onPress={handleToggleCamera}
              disabled={isFlipping}
              activeOpacity={0.7}
              accessibilityLabel="Flip camera"
              accessibilityHint="Switch between front and back camera">
              <Animated.Text
                style={[
                  styles.controlButtonIcon,
                  { transform: [{ rotate: flipInterpolate }] },
                ]}>
                🔄
              </Animated.Text>
              <Text style={styles.controlButtonLabel}>Flip</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.controlButton,
                styles.controlButtonLarge,
                isMuted && styles.controlButtonMuted,
              ]}
              onPress={handleToggleMute}
              activeOpacity={0.7}
              accessibilityLabel={isMuted ? 'Unmute microphone' : 'Mute microphone'}>
              <Text style={styles.controlButtonIconLarge}>
                {isMuted ? '🔇' : '🎤'}
              </Text>
              <Text style={styles.controlButtonLabel}>
                {isMuted ? 'Unmute' : 'Mute'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.controlButton, styles.notificationButton]}
              onPress={handleTriggerCall}
              activeOpacity={0.7}
              accessibilityLabel="Test incoming call notification">
              <Text style={styles.controlButtonIcon}>📞</Text>
              <Text style={styles.controlButtonLabel}>Test Call</Text>
            </TouchableOpacity>
          </View>

          {/* Help Text */}
          <View style={styles.helpContainer}>
            <Text style={styles.helpTextSmall}>
              Tap "Test Call" and minimize the app to see VoIP notification
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },

  // Permission Screen Styles
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#000',
  },
  permissionIcon: {
    fontSize: 60,
    marginBottom: 16,
  },
  permissionTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: '#CCC',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  permissionStatusContainer: {
    width: '100%',
    marginBottom: 24,
  },
  permissionStatusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#333',
  },
  permissionGranted: {
    borderColor: '#4CAF50',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  permissionBlocked: {
    borderColor: '#F44336',
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
  },
  permissionStatusIcon: {
    fontSize: 24,
    marginRight: 12,
    width: 30,
    textAlign: 'center',
  },
  permissionStatusTextContainer: {
    flex: 1,
  },
  permissionStatusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  permissionStatusText: {
    fontSize: 14,
    color: '#AAA',
    textTransform: 'capitalize',
  },
  button: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    marginVertical: 6,
    width: '100%',
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  buttonDisabled: {
    backgroundColor: '#666',
    opacity: 0.6,
  },
  settingsButton: {
    backgroundColor: '#FF9800',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  helpText: {
    fontSize: 14,
    color: '#FF9800',
    textAlign: 'center',
    marginVertical: 12,
    paddingHorizontal: 16,
  },

  // Loading Screen Styles
  loadingText: {
    color: '#FFF',
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },

  // Camera View Styles
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
  },
  spacer: {
    flex: 1,
  },

  // Header
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: 0.5,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#666',
  },
  statusDotActive: {
    backgroundColor: '#4CAF50',
  },
  statusText: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '600',
  },

  // Controls Section
  controlsSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  infoBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginBottom: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  infoIcon: {
    fontSize: 16,
  },
  infoText: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '600',
  },

  // Main Controls
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  controlButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    width: CONTROL_BUTTON_SIZE,
    height: CONTROL_BUTTON_SIZE,
    borderRadius: CONTROL_BUTTON_SIZE / 2,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  controlButtonLarge: {
    width: CONTROL_BUTTON_SIZE * 1.2,
    height: CONTROL_BUTTON_SIZE * 1.2,
    borderRadius: (CONTROL_BUTTON_SIZE * 1.2) / 2,
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    borderColor: 'rgba(76, 175, 80, 1)',
  },
  controlButtonMuted: {
    backgroundColor: 'rgba(244, 67, 54, 0.9)',
    borderColor: 'rgba(244, 67, 54, 1)',
  },
  controlButtonDisabled: {
    opacity: 0.5,
  },
  notificationButton: {
    backgroundColor: 'rgba(33, 150, 243, 0.9)',
    borderColor: 'rgba(33, 150, 243, 1)',
  },
  controlButtonIcon: {
    fontSize: 32,
  },
  controlButtonIconLarge: {
    fontSize: 40,
  },
  controlButtonLabel: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },

  // Help Container
  helpContainer: {
    alignItems: 'center',
    paddingTop: 8,
  },
  helpTextSmall: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
