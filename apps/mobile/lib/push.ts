import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** The token this device saved, so signing out here leaves another phone's token alone. */
let deviceToken: string | undefined;

const projectId = (): string | undefined =>
  (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId ?? Constants.easConfig?.projectId;

/**
 * Saves this device's Expo push token on the customer's profile so `notify` can reach it.
 * ask=false only refreshes the token when permission was already given (no prompt).
 * Returns false when push isn't possible here (simulator, web, no EAS project, permission refused).
 */
export async function registerForPush(userId: string, ask: boolean): Promise<boolean> {
  if (!Device.isDevice || Platform.OS === 'web') return false;
  const id = projectId();
  if (!id) {
    console.warn('push disabled: no EAS projectId in app config');
    return false;
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted' && ask) ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== 'granted') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Order updates', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
  const { error } = await supabase.from('profiles').update({ expo_push_token: token }).eq('id', userId);
  if (error) throw new Error('Could not save the push token', { cause: error });
  deviceToken = token;
  return true;
}

/** Sign out, first removing this device's push token so the next person here gets no one else's updates. */
export async function signOut(): Promise<void> {
  const { data } = await supabase.auth.getUser();
  if (data.user && deviceToken) {
    const { error } = await supabase.from('profiles').update({ expo_push_token: null })
      .eq('id', data.user.id).eq('expo_push_token', deviceToken);
    if (error) console.warn('could not clear the push token', error.message);
    deviceToken = undefined;
  }
  await supabase.auth.signOut();
}
