import type { Client } from '@toymigo/api';

export type Bucket = 'product-media' | 'content-media';

const UPLOADED = /^uploads\/[0-9a-f-]{36}\.(jpeg|png|webp)$/;

/**
 * Browser side: sends the form's images straight to Storage and swaps each file for its path, because
 * the host caps a server action's request (4.5 MB on Vercel). Storage enforces the role, size and type.
 */
export async function uploadImages(client: Client, bucket: Bucket, form: FormData): Promise<{ paths: string[] } | { error: string }> {
  const files: [string, File][] = [];
  for (const [field, value] of [...form]) {
    if (!(value instanceof File)) continue;
    if (value.size === 0) form.delete(field);
    else files.push([field, value]);
  }
  if (files.some(([, f]) => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024)) return { error: 'Images must be JPG, PNG or WebP, up to 5 MB.' };
  const ups = await Promise.all(files.map(async ([field, file]) => {
    const path = `uploads/${crypto.randomUUID()}.${file.type.split('/')[1]}`;
    const { error } = await client.storage.from(bucket).upload(path, file, { contentType: file.type });
    if (error) return null;
    form.set(field, path);
    return path;
  }));
  const paths = ups.filter((p) => p !== null);
  if (paths.length === files.length) return { paths };
  await dropImages(client, bucket, paths);
  return { error: 'The image upload failed. Check your connection and try again.' };
}

/** Server side: gives an image from uploadImages its final name; returns its path, or an error message for the form. */
export async function putImage(client: Client, bucket: Bucket, name: string, uploaded: string): Promise<{ path: string } | { error: string }> {
  // Only fresh uploads: a path to an image already in use would be moved out from under it.
  const type = UPLOADED.exec(uploaded)?.[1];
  if (!type) return { error: 'the image upload failed.' };
  const path = `${name}-${crypto.randomUUID().slice(0, 8)}.${type}`;
  const { error } = await client.storage.from(bucket).move(uploaded, path);
  return error ? { error: 'the image upload failed.' } : { path };
}

/** Deletes files whose rows are gone. A leftover file is harmless, so this logs instead of failing the save. */
export async function dropImages(client: Client, bucket: Bucket, paths: (string | null | undefined)[]) {
  const wanted = paths.filter((p): p is string => !!p);
  if (!wanted.length) return;
  const rm = await client.storage.from(bucket).remove(wanted);
  // Storage reports success with no rows when the caller can't see the file, so check what it removed.
  if (rm.error || rm.data.length < wanted.length) console.error('image file left in storage', bucket, wanted, rm.error?.message ?? 'not all removed');
}

/** An image field that uploadImages filled in. */
export const isUploaded = (v: FormDataEntryValue | null): v is string => typeof v === 'string' && v !== '';
