import { mediaUrl } from '@toymigo/api';
import { ActionForm } from '@/components/action-form';
import { CONTENT_NAV, Field, StatusPill, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { env } from '@/lib/env';
import { BANNER_PLACEMENTS, toLocalInput } from '@/lib/form';
import { requireStaff } from '@/lib/staff';
import { clearBannerDesktop, removeBanner, saveBanner } from '../actions';

export const metadata = { title: 'Banners' };

type Banner = {
  id: string; placement: string; title: string | null; alt: string | null; link_url: string | null; sort_order: number;
  starts_at: string | null; ends_at: string | null; status: string; image_mobile_path: string; image_desktop_path: string | null;
};

const IMAGE_HINT = 'JPG, PNG or WebP, up to 5 MB';
const img = (path: string) => mediaUrl(env.url, 'content-media', path);

function BannerFields({ b }: { b: Banner | null }) {
  const label = b?.title || b?.alt || 'new banner';
  return (<>
    {b && <input type="hidden" name="id" value={b.id} />}
    <Field label="Shows on">
      <select name="placement" defaultValue={b?.placement ?? 'home_hero'} className="field">
        {Object.entries(BANNER_PLACEMENTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Field>
    <Field label="Title (optional)" className="min-w-48 flex-1"><input name="title" defaultValue={b?.title ?? ''} maxLength={120} className="field" /></Field>
    <Field label="Image description (alt text)" className="min-w-64 flex-1"><input name="alt" required defaultValue={b?.alt ?? ''} maxLength={200} placeholder="Child driving a red ride-on jeep on grass" className="field" /></Field>
    <Field label="Link"><input name="linkUrl" defaultValue={b?.link_url ?? ''} placeholder="/c/off-road" className="field w-40" /></Field>
    <Field label="Position"><input name="sortOrder" type="number" min={0} defaultValue={b?.sort_order ?? 1} className="field w-20" /></Field>
    <Field label="From"><input name="startsAt" type="datetime-local" defaultValue={toLocalInput(b?.starts_at)} className="field" /></Field>
    <Field label="Until"><input name="endsAt" type="datetime-local" defaultValue={toLocalInput(b?.ends_at)} className="field" /></Field>
    <Field label="Status">
      <select name="status" defaultValue={b?.status ?? 'draft'} aria-label={`Status of ${label}`} className="field">
        <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
      </select>
    </Field>
    <Field label={b ? 'Replace phone image' : 'Phone image'} hint={`${IMAGE_HINT}. Wide, about 2:1.`}>
      <input name="imageMobile" type="file" required={!b} accept="image/jpeg,image/png,image/webp" className="text-sm font-normal" />
    </Field>
    <Field label={b?.image_desktop_path ? 'Replace desktop image' : 'Desktop image (optional)'} hint={`${IMAGE_HINT}. Wider, about 3:1.`}>
      <input name="imageDesktop" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm font-normal" />
    </Field>
  </>);
}

export default async function Banners() {
  const { client, user, roles } = await requireStaff('content_editor');
  const { data: banners } = await client.from('banners')
    .select('id, placement, title, alt, link_url, sort_order, starts_at, ends_at, status, image_mobile_path, image_desktop_path')
    .order('placement').order('sort_order');
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Content</h1>
      <SubNav items={CONTENT_NAV} current="/content/banners" />
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Banners</h2>
        <p className="text-sm text-ink-subtle">Published banners inside their dates show in position order wherever a &ldquo;Hero banners&rdquo; section sits on the home screen. Times are Accra time. The desktop image is used on wide screens when there is one.</p>
        {(banners ?? []).map((b) => (
          <div key={b.id} className="flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-3">
              <img src={img(b.image_mobile_path)} alt={b.alt ?? ''} className="h-20 w-40 rounded-lg bg-cream object-cover" />
              {b.image_desktop_path && <img src={img(b.image_desktop_path)} alt="" className="h-20 w-60 rounded-lg bg-cream object-cover" />}
              <StatusPill status={b.status} />
              <span className="text-sm text-ink-subtle">{BANNER_PLACEMENTS[b.placement as keyof typeof BANNER_PLACEMENTS] ?? b.placement}</span>
            </div>
            <ActionForm action={saveBanner} imagesTo="content-media" className="flex flex-wrap items-end gap-2">
              <BannerFields b={b} />
              <button className="btn btn-secondary">Save</button>
            </ActionForm>
            <div className="flex gap-4">
              {b.image_desktop_path && (
                <ActionForm action={clearBannerDesktop}>
                  <input type="hidden" name="id" value={b.id} />
                  <button className="text-sm font-semibold text-brand-orange-text underline">Remove desktop image</button>
                </ActionForm>
              )}
              <ActionForm action={removeBanner}>
                <input type="hidden" name="id" value={b.id} />
                <button className="text-sm font-semibold text-brand-orange-text underline">Delete banner<span className="sr-only"> {b.title || b.alt}</span></button>
              </ActionForm>
            </div>
          </div>
        ))}
        <ActionForm action={saveBanner} imagesTo="content-media" className="flex flex-wrap items-end gap-2 rounded-xl bg-cream p-4">
          <h3 className="w-full font-semibold">New banner</h3>
          <BannerFields b={null} />
          <button className="btn">Add</button>
        </ActionForm>
      </section>
    </Shell>
  );
}
