# Running the demo locally

Everything runs on your machine against the local Supabase stack. Payments and couriers are **stubs**: no money moves and no courier is ordered.

## Start

```bash
pnpm install
colima start                      # or Docker Desktop
supabase start                    # local stack on ports 54421–54429
pnpm demo:reset                   # migrations + seed + demo images
cp supabase/functions/.env.example supabase/functions/.env
pnpm functions                    # Edge Functions (keep running)
```

Create `apps/web/.env.local` and `apps/console/.env.local` (see `.env.example`; the publishable key comes from `supabase status`), and `apps/mobile/.env` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. On a phone, use your computer's LAN IP instead of `127.0.0.1`.

```bash
pnpm --filter web dev             # storefront  http://localhost:3000
pnpm --filter console dev         # console     http://localhost:3001
pnpm --filter mobile start        # Expo (press w for web, or scan with Expo Go)
```

## Demo accounts (local seed only)

| Who | Email | Password |
| --- | --- | --- |
| Customer | `customer@toymigo.test` | `toymigo-demo` |
| Admin (all staff roles) | `admin@toymigo.test` | `toymigo-demo` |

The admin enrols an authenticator app (TOTP) on first console sign-in; the console shows a QR code and the key.

## Script

1. **Storefront or app**: browse, open *Trail Buggy UTV*, add to cart, log in as the customer, check out.
2. Pick **Home (Accra)**: one Yango line. Pick **Grandma (Kumasi)**: choose Speedaf or EMS (EMS disappears for the 125 cm buggy: size limit).
3. Promo `DEMO10` gives 10% off, applied on the server.
4. **Pay**: the demo page stands in for Paystack and sends a signed webhook; the order page flips to *Payment confirmed* live.
5. **Console**: sign in as admin, open the order, *Mark packing* → *Mark ready for dispatch* → *Book Yango courier* → *Refresh courier status* (stub courier moves one step per refresh). The customer's tracking screen updates live.
6. For a Kumasi order: the order lands in **Fulfilment → To book**; enter a waybill and cost on the order.
7. **Catalogue**: change a price or restock; the storefront refreshes via the revalidate hook. **Content**: edit the announcement bar.

## Checks

```bash
pnpm lint && pnpm typecheck && pnpm test   # unit tests
supabase test db                            # pgTAP: RLS, money, stock, state machine
pnpm e2e                                    # HTTP end-to-end checkout (needs functions running)
pnpm load                                   # checkout load test (LOAD_USERS, LOAD_SECONDS; staging needs LOAD_ALLOW_HOST=<its host>; reset the demo after)
```
