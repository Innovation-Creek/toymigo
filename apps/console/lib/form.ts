import { toPesewas } from '@toymigo/core';
import { z } from 'zod';

/** Form fields with blank inputs dropped, so optional zod fields see undefined. */
export const fields = (form: FormData) => Object.fromEntries([...form].filter(([, v]) => typeof v !== 'string' || v.trim() !== ''));

export const cedis = (v: FormDataEntryValue | null | undefined) => {
  try { return toPesewas(String(v ?? '')); } catch { return null; }
};

// Ghana keeps UTC all year, so a datetime-local value is read as UTC.
export const accraTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/).transform((v) => new Date(`${v}:00Z`).toISOString());
export const toLocalInput = (iso: string | null | undefined) => (iso ? iso.slice(0, 16) : '');

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const contentStatus = z.enum(['draft', 'scheduled', 'published', 'archived']);

/** Status plus publish time: scheduled needs a time; anything else clears it. */
export function withSchedule<T extends { status: z.infer<typeof contentStatus>; publishAt?: string | undefined }>(v: T) {
  if (v.status === 'scheduled' && !v.publishAt) return null;
  return { status: v.status, publish_at: v.status === 'scheduled' ? v.publishAt ?? null : null };
}

/** Where banners show; only placements the apps render are offered. */
export const BANNER_PLACEMENTS = { home_hero: 'Home hero' } as const;
