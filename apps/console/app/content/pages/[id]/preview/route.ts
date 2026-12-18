import { redirect } from 'next/navigation';
import { z } from 'zod';
import { previewUrl, requireStaff } from '@/lib/staff';

/** Signs a fresh preview token for this page and sends the editor to the storefront (or the app with ?app=1). */
export async function GET(req: Request, { params }: RouteContext<'/content/pages/[id]/preview'>) {
  await requireStaff('content_editor');
  const id = z.guid().safeParse((await params).id);
  if (!id.success) return new Response('Not found', { status: 404 });
  const app = new URL(req.url).searchParams.get('app') === '1';
  const url = await previewUrl({ entity: 'pages', id: id.data }, app ? 'app' : 'web');
  if (!url) return new Response('Preview is not set up. Ask an admin to set WEB_URL and PREVIEW_SECRET.', { status: 503 });
  redirect(url);
}
