export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function requestBrowserNotifications(): Promise<BrowserNotificationPermission> {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'default') return Notification.requestPermission();
  return Notification.permission;
}

export function showBrowserNotification(title: string, body: string) {
  if (getBrowserNotificationPermission() !== 'granted') return;
  new Notification(title, { body, icon: '/favicon.svg', tag: 'worklens-alert' });
}
