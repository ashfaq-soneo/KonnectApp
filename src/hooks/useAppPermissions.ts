import { useEffect, useState } from 'react';
import { Platform, Linking, Alert } from 'react-native';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  Permission,
  PermissionStatus,
} from 'react-native-permissions';

export type PermissionType = 'camera' | 'microphone';

interface PermissionState {
  camera: PermissionStatus;
  microphone: PermissionStatus;
}

interface UseAppPermissionsReturn {
  permissions: PermissionState;
  requestPermission: (type: PermissionType) => Promise<boolean>;
  openSettings: () => void;
  hasAllPermissions: boolean;
  isLoading: boolean;
}

const getPermission = (type: PermissionType): Permission => {
  if (Platform.OS === 'ios') {
    return type === 'camera'
      ? PERMISSIONS.IOS.CAMERA
      : PERMISSIONS.IOS.MICROPHONE;
  }
  return type === 'camera'
    ? PERMISSIONS.ANDROID.CAMERA
    : PERMISSIONS.ANDROID.RECORD_AUDIO;
};

export const useAppPermissions = (): UseAppPermissionsReturn => {
  const [permissions, setPermissions] = useState<PermissionState>({
    camera: RESULTS.UNAVAILABLE,
    microphone: RESULTS.UNAVAILABLE,
  });
  const [isLoading, setIsLoading] = useState(true);

  const checkPermissions = async () => {
    try {
      const cameraPermission = await check(getPermission('camera'));
      const microphonePermission = await check(getPermission('microphone'));

      setPermissions({
        camera: cameraPermission,
        microphone: microphonePermission,
      });
    } catch (error) {
      console.error('Error checking permissions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkPermissions();
  }, []);

  const requestPermission = async (type: PermissionType): Promise<boolean> => {
    try {
      const permission = getPermission(type);
      const result = await request(permission);

      setPermissions(prev => ({
        ...prev,
        [type]: result,
      }));

      if (result === RESULTS.BLOCKED) {
        Alert.alert(
          'Permission Denied',
          `${type === 'camera' ? 'Camera' : 'Microphone'} permission has been permanently denied. Please enable it in Settings.`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: openSettings },
          ]
        );
        return false;
      }

      return result === RESULTS.GRANTED;
    } catch (error) {
      console.error(`Error requesting ${type} permission:`, error);
      return false;
    }
  };

  const openSettings = () => {
    Linking.openSettings().catch(() => {
      Alert.alert('Error', 'Unable to open settings');
    });
  };

  const hasAllPermissions =
    permissions.camera === RESULTS.GRANTED &&
    permissions.microphone === RESULTS.GRANTED;

  return {
    permissions,
    requestPermission,
    openSettings,
    hasAllPermissions,
    isLoading,
  };
};
