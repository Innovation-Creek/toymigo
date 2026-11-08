import { Tabs } from 'expo-router';
import { Text, View } from 'react-native';
import { CartIcon, HeartIcon, HomeIcon, SearchIcon, UserIcon } from '@/components/icons';
import { useCart } from '@/lib/cart';
import { colors, fonts } from '@/lib/theme';

const ICON = { index: HomeIcon, search: SearchIcon, wishlist: HeartIcon, cart: CartIcon, profile: UserIcon } as const;

function Icon({ name, focused }: { name: string; focused: boolean }) {
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  return (
    <View style={{ width: 52, height: 40, borderRadius: 20, backgroundColor: focused ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {(() => { const I = ICON[name as keyof typeof ICON]; return <I color={focused ? colors.ink : colors.inkSubtle} />; })()}
      {name === 'cart' && count > 0 && (
        <View style={{ position: 'absolute', top: 0, right: 6, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.brandOrange, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 10, fontFamily: fonts.bold }}>{count}</Text>
        </View>
      )}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={({ route }) => ({
      headerShown: false,
      tabBarShowLabel: false,
      tabBarIcon: ({ focused }) => <Icon name={route.name} focused={focused} />,
      tabBarStyle: { position: 'absolute', left: 20, right: 20, bottom: 22, height: 68, borderRadius: 34, backgroundColor: colors.surface, borderTopWidth: 0, paddingTop: 14, marginHorizontal: 20, shadowColor: '#785F32', shadowOpacity: 0.16, shadowRadius: 30, elevation: 8 },
      sceneStyle: { backgroundColor: colors.cream },
    })}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarAccessibilityLabel: 'Home' }} />
      <Tabs.Screen name="search" options={{ title: 'Search', tabBarAccessibilityLabel: 'Search' }} />
      <Tabs.Screen name="wishlist" options={{ title: 'Wishlist', tabBarAccessibilityLabel: 'Wishlist' }} />
      {/* The cart has its own checkout panel at the bottom, so the tab bar steps aside (as designed). */}
      <Tabs.Screen name="cart" options={{ title: 'Cart', tabBarAccessibilityLabel: 'Cart', tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarAccessibilityLabel: 'Profile' }} />
      {/* Reachable route without a tab button (href: null would also drop its URL). */}
      <Tabs.Screen name="category/[slug]" options={{ tabBarButton: () => null, tabBarItemStyle: { display: 'none' } }} />
    </Tabs>
  );
}
