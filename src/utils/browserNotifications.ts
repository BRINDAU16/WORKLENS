export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function requestBrowserNotifications(): Promise<BrowserNotificationPermission> {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'default') return Notification.requestPermission();
  return Notification.permission;
}

async function serviceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    await navigator.serviceWorker.register('/sw.js');
    const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), 3000));
    return await Promise.race([navigator.serviceWorker.ready, timeout]);
  } catch {
    return null;
  }
}

/** Resolves true once the browser has accepted the notification. */
export async function showBrowserNotification(title: string, body: string, path = '/', tag = 'worklens-alert'): Promise<boolean> {
  if (getBrowserNotificationPermission() !== 'granted') return false;
  const options: NotificationOptions = { body, icon: '/favicon.svg', tag, data: { path } };
  try {
    const worker = await serviceWorker();
    if (worker) await worker.showNotification(title, options);
    else new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
