# apps/mobile — customer app (Expo)

- Expo + Expo Router (file-based routes in `app/`), TypeScript strict, NativeWind with `@toymigo/design-tokens`.
- Tabs: Home, Shop, Cart, Account. Stack screens: `product/[slug]`, `checkout`, `order/[id]`, `info/[slug]`.
- Supabase client in `lib/supabase.ts` with session in `expo-secure-store`, auto-refresh tied to `AppState`.
- Data via `@toymigo/api` + TanStack Query; cart in Zustand persisted to AsyncStorage, synced to `carts` when signed in.
- Checkout: `delivery-options` → `checkout-create` → `WebBrowser.openAuthSessionAsync(authorization_url, 'toymigo://checkout/complete')` → order screen subscribed via Realtime. The app never marks anything paid.
- Delivery choice UI mirrors the web: Accra = single Yango line; elsewhere = Speedaf / Ghana Post EMS cards.
- Addresses: map pin (expo-location + map picker) plus GhanaPost GPS code field.
- Push: `expo-notifications`; save the Expo push token to `profiles.expo_push_token`.
- Content: render CMS blocks with one component per block type; ignore unknown types (old builds must not crash).
- Low-bandwidth first: small images from Storage transforms, skeleton loaders, offline-tolerant cart.
- Releases: EAS Update channels `staging` and `production`; native changes need EAS Build. Keep the app working against the previous backend release.
- Run `npx expo install --fix` after changing Expo SDK packages.
