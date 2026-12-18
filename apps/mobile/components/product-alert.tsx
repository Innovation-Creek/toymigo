import { listProductAlerts, setProductAlert, type AlertKind } from '@toymigo/api';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { BellIcon } from '@/components/icons';
import { useSession } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts } from '@/lib/theme';

/** "Tell me when it's back" for sold-out ride-ons, otherwise "Tell me if the price drops". */
export function ProductAlert({ productId, soldOut }: { productId: string; soldOut: boolean }) {
  const userId = useSession()?.user.id;
  const kind: AlertKind = soldOut ? 'back_in_stock' : 'price_drop';
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!userId) return;
    listProductAlerts(supabase, productId).then((kinds) => setOn(kinds.includes(kind)))
      .catch((e: unknown) => console.warn('could not load alerts', e instanceof Error ? e.message : e));
  }, [userId, productId, kind]);

  const toggle = () => {
    if (!userId) { router.push('/login'); return; }
    const next = !on;
    setOn(next);
    setFailed(false);
    setProductAlert(supabase, productId, kind, next).catch(() => { setOn(!next); setFailed(true); });
  };

  const label = on
    ? (soldOut ? "We'll tell you when it's back" : "We'll tell you if the price drops")
    : (soldOut ? "Tell me when it's back" : 'Tell me if the price drops');
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={soldOut ? 'Back-in-stock alert' : 'Price-drop alert'}
      accessibilityHint={failed ? 'Could not save. Try again.' : undefined} onPress={toggle}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, alignSelf: 'flex-start' }}>
      <BellIcon color={on ? colors.brandOrange : colors.ink} size={18} />
      <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }}>{label}{failed ? ' · not saved, try again' : ''}</Text>
    </Pressable>
  );
}
