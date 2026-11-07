import { z } from 'zod';

// Public values only: inlined into the browser bundle at build time.
const parsed = z.object({
  url: z.url(),
  key: z.string().min(20),
  siteUrl: z.url(),
}).safeParse({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3001',
});
if (!parsed.success) {
  throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in apps/console/.env.local');
}
export const env = parsed.data;
