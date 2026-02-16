import notifee, {
  AndroidImportance,
  AndroidCategory,
  AuthorizationStatus,
  EventType,
} from '@notifee/react-native';
import { Platform } from 'react-native';

const CHANNEL_ID = 'incoming-call';

export class NotificationService {
  private static initialized = false;

  static async initialize() {
    if (this.initialized) return;

    // Request notification permissions
    const settings = await notifee.requestPermission();

    if (settings.authorizationStatus < AuthorizationStatus.AUTHORIZED) {
      console.warn('Notification permission not granted');
    }

    // Create Android notification channel
    if (Platform.OS === 'android') {
      await notifee.createChannel({
        id: CHANNEL_ID,
        name: 'Incoming Calls',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        vibration: true,
        vibrationPattern: [300, 500],
      });
    }

    // Set up notification event handlers
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      const { notification, pressAction } = detail;

      if (type === EventType.ACTION_PRESS) {
        if (pressAction?.id === 'accept') {
          console.log('User accepted the call');
          // Handle call acceptance - open app
          await notifee.cancelNotification(notification?.id || '');
        } else if (pressAction?.id === 'decline') {
          console.log('User declined the call');
          // Handle call decline - dismiss notification
          await notifee.cancelNotification(notification?.id || '');
        }
      }
    });

    notifee.onForegroundEvent(({ type, detail }) => {
      const { notification, pressAction } = detail;

      if (type === EventType.ACTION_PRESS) {
        if (pressAction?.id === 'accept') {
          console.log('User accepted the call (foreground)');
          notifee.cancelNotification(notification?.id || '');
        } else if (pressAction?.id === 'decline') {
          console.log('User declined the call (foreground)');
          notifee.cancelNotification(notification?.id || '');
        }
      }
    });

    this.initialized = true;
  }

  static async triggerIncomingCall(callerName: string = 'Unknown Caller') {
    await this.initialize();

    const notificationConfig: any = {
      title: 'Incoming Call',
      body: `${callerName} is calling...`,
      android: {
        channelId: CHANNEL_ID,
        importance: AndroidImportance.HIGH,
        category: AndroidCategory.CALL,
        pressAction: {
          id: 'default',
          launchActivity: 'default',
        },
        actions: [
          {
            title: 'Accept',
            pressAction: {
              id: 'accept',
              launchActivity: 'default',
            },
          },
          {
            title: 'Decline',
            pressAction: {
              id: 'decline',
            },
          },
        ],
        autoCancel: false,
        ongoing: true,
        sound: 'default',
        vibrationPattern: [300, 500],
        smallIcon: 'ic_launcher',
        color: '#4CAF50',
      },
      ios: {
        categoryId: 'incoming-call',
        sound: 'default',
        critical: true,
        criticalVolume: 1.0,
        foregroundPresentationOptions: {
          alert: true,
          badge: true,
          sound: true,
        },
      },
    };

    try {
      const notificationId = await notifee.displayNotification(notificationConfig);
      console.log('Incoming call notification displayed:', notificationId);
      return notificationId;
    } catch (error) {
      console.error('Error displaying notification:', error);
      throw error;
    }
  }

  static async cancelNotification(notificationId: string) {
    await notifee.cancelNotification(notificationId);
  }

  static async cancelAllNotifications() {
    await notifee.cancelAllNotifications();
  }

  static async setupIOSCategories() {
    if (Platform.OS === 'ios') {
      await notifee.setNotificationCategories([
        {
          id: 'incoming-call',
          actions: [
            {
              id: 'accept',
              title: 'Accept',
              foreground: true,
            },
            {
              id: 'decline',
              title: 'Decline',
              destructive: true,
            },
          ],
        },
      ]);
    }
  }
}

// Initialize iOS categories on module load
if (Platform.OS === 'ios') {
  NotificationService.setupIOSCategories();
}
