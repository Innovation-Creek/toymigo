import 'server-only';
import type { requireStaff } from './staff';

type Client = Awaited<ReturnType<typeof requireStaff>>['client'];
export type Bucket = 'product-media' | 'content-media';

/** Uploads a staff image; returns its path, or an error message for the form. */
export async function putImage(client: Client, bucket: Bucket, name: string, image: File): Promise<{ path: string } | { error: string }> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 5 * 1024 * 1024) return { error: 'images must be JPG, PNG or WebP under 5 MB.' };
  const path = `${name}-${crypto.randomUUID().slice(0, 8)}.${image.type.split('/')[1]}`;
  const up = await client.storage.from(bucket).upload(path, image, { contentType: image.type });
  return up.error ? { error: 'the image upload failed.' } : { path };
}

/** Deletes files whose rows are gone. A leftover file is harmless, so this logs instead of failing the save. */
export async function dropImages(client: Client, bucket: Bucket, paths: (string | null | undefined)[]) {
  const wanted = paths.filter((p): p is string => !!p);
  if (!wanted.length) return;
  const rm = await client.storage.from(bucket).remove(wanted);
  // Storage reports success with no rows when the caller can't see the file, so check what it removed.
  if (rm.error || rm.data.length < wanted.length) console.error('image file left in storage', bucket, wanted, rm.error?.message ?? 'not all removed');
}

export const isFile = (v: FormDataEntryValue | null): v is File => v instanceof File && v.size > 0;
