import { appPathForNotification } from '@toymigo/core';
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { useSession } from '@/lib/hooks';
import { registerForPush } from '@/lib/push';

/** Refreshes the push token for a signed-in customer and opens the order a tapped notification is about. */
export function PushSetup() {
  const userId = useSession()?.user.id;
  useEffect(() => {
    if (!userId) return;
    registerForPush(userId, false).catch((e: unknown) => console.warn('push registration failed', e instanceof Error ? e.message : e));
  }, [userId]);

  useEffect(() => {
    const open = (response: Notifications.NotificationResponse | null) => {
      const path = appPathForNotification(response?.notification.request.content.data);
      if (path) router.push(path as Href);
    };
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
  return null;
}
