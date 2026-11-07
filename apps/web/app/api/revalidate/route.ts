import { revalidateTag } from 'next/cache';
import { z } from 'zod';

// Called by the console after a publish (and by a DB webhook later) to refresh cached pages.
const schema = z.object({ tags: z.array(z.enum(['catalogue', 'content'])).min(1) });

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get('x-revalidate-secret') !== secret) {
    return Response.json({ error: { code: 'unauthorized', message: 'Not allowed.' } }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: { code: 'invalid_request', message: 'Bad tags.' } }, { status: 400 });
  for (const tag of parsed.data.tags) revalidateTag(tag, 'max');
  return Response.json({ revalidated: parsed.data.tags });
}
