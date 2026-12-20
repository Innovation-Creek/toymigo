import { zoneOutlineText, type GeoPolygon } from '@toymigo/core';
import { ActionForm } from '@/components/action-form';
import { Field, SETTINGS_NAV, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { saveZone } from '../actions';

export const metadata = { title: 'Accra zone' };

/** The outline drawn to scale (north up), so a swapped or stray corner is easy to spot. */
function Outline({ polygon }: { polygon: GeoPolygon }) {
  const ring = polygon.coordinates[0] ?? [];
  const lngs = ring.map((p) => p[0] ?? 0);
  const lats = ring.map((p) => p[1] ?? 0);
  const [minX, maxX, minY, maxY] = [Math.min(...lngs), Math.max(...lngs), Math.min(...lats), Math.max(...lats)];
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const points = ring.map(([x = 0, y = 0]) => `${((x - minX) / span) * 280 + 10},${((maxY - y) / span) * 280 + 10}`).join(' ');
  return (
    <svg viewBox="0 0 300 300" className="h-64 w-64 rounded-xl bg-cream" role="img" aria-label={`Outline with ${Math.max(ring.length - 1, 0)} corners`}>
      <polygon points={points} className="fill-tint-yellow stroke-brand-blue" strokeWidth={2} />
    </svg>
  );
}

export default async function Zone() {
  const { client, user, roles } = await requireStaff('admin');
  const { data: zones, error } = await client.from('delivery_zones').select('id, name, polygon, is_active, carrier_code').order('created_at');
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Settings</h1>
      <SubNav items={SETTINGS_NAV} current="/settings/zone" />
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Accra zone</h2>
        <p className="text-sm text-ink-subtle">
          Addresses whose map pin falls inside this outline get same-day Yango delivery; everyone else chooses Speedaf or Ghana Post EMS.
          To get a corner, right-click the spot in Google Maps and click the numbers at the top of the menu to copy them, then paste one corner per line, going round the edge.
        </p>
        {error && <p role="alert">Could not load the zone.</p>}
        {(zones ?? []).map((z) => {
          const polygon = z.polygon as unknown as GeoPolygon; // the table checks it is a Polygon; saveZone writes only parsed outlines
          return (
            <ActionForm key={z.id} action={saveZone} className="flex flex-wrap items-start gap-4 border-t border-border pt-3">
              <input type="hidden" name="id" value={z.id} />
              <div className="flex flex-col gap-2">
                <span className="font-bold">{z.name} · {z.carrier_code}</span>
                <Field label="Corners (latitude, longitude)">
                  <textarea name="outline" rows={12} required defaultValue={zoneOutlineText(polygon)} className="w-72 rounded-xl border border-border p-3 font-mono text-sm" />
                </Field>
                <Field label="Switched on">
                  <select name="isActive" defaultValue={z.is_active ? 'true' : 'false'} className="field"><option value="true">On</option><option value="false">Off</option></select>
                </Field>
                <button className="btn self-start">Save zone</button>
              </div>
              <figure className="flex flex-col gap-1">
                <Outline polygon={polygon} />
                <figcaption className="text-xs text-ink-subtle">Saved outline, north at the top</figcaption>
              </figure>
            </ActionForm>
          );
        })}
      </section>
    </Shell>
  );
}
