import type { Client } from '@toymigo/api';
import { describe, expect, it } from 'vitest';
import { putImage, uploadImages } from './storage';

const UPLOAD = 'uploads/3f1b2c4d-5e6f-4a1b-8c2d-0e9f8a7b6c5d.png';

/** An in-memory bucket. `failOn` makes uploads of that content type fail. */
const fakeStorage = (files: string[] = [], failOn?: string) => {
  const stored = new Set(files);
  const bucket = {
    upload: async (path: string, file: File) => {
      if (file.type === failOn) return { data: null, error: { message: 'refused' } };
      stored.add(path);
      return { data: { path }, error: null };
    },
    move: async (from: string, to: string) => {
      if (!stored.delete(from)) return { data: null, error: { message: 'Object not found' } };
      stored.add(to);
      return { data: { message: 'ok' }, error: null };
    },
    remove: async (paths: string[]) => ({ data: paths.filter((p) => stored.delete(p)), error: null }),
  };
  return { client: { storage: { from: () => bucket } } as unknown as Client, stored };
};
const image = (type = 'image/png', size = 10) => new File([new Uint8Array(size)], 'photo', { type });
const formWith = (entries: Record<string, string | File>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(entries)) form.set(k, v);
  return form;
};

describe('uploadImages', () => {
  it('stores each image and leaves only its path in the form', async () => {
    const { client, stored } = fakeStorage();
    const form = formWith({ alt: 'Red jeep', imageMobile: image(), imageDesktop: image('image/webp') });
    const up = await uploadImages(client, 'content-media', form);
    expect(up).toEqual({ paths: [form.get('imageMobile'), form.get('imageDesktop')] });
    expect(form.get('imageMobile')).toMatch(/^uploads\/[0-9a-f-]{36}\.png$/);
    expect(form.get('imageDesktop')).toMatch(/^uploads\/[0-9a-f-]{36}\.webp$/);
    expect(form.get('alt')).toBe('Red jeep');
    expect(stored.size).toBe(2);
  });

  it('drops file inputs left empty', async () => {
    const form = formWith({ image: new File([], '') });
    expect(await uploadImages(fakeStorage().client, 'product-media', form)).toEqual({ paths: [] });
    expect(form.has('image')).toBe(false);
  });

  it('accepts an image of exactly 5 MB', async () => {
    expect(await uploadImages(fakeStorage().client, 'product-media', formWith({ image: image('image/jpeg', 5 * 1024 * 1024) }))).toHaveProperty('paths');
  });

  it.each([['a file over 5 MB', image('image/png', 5 * 1024 * 1024 + 1)], ['another file type', image('image/svg+xml')]])('refuses %s without storing anything', async (_, bad) => {
    const { client, stored } = fakeStorage();
    expect(await uploadImages(client, 'content-media', formWith({ imageMobile: image(), imageDesktop: bad }))).toHaveProperty('error');
    expect(stored.size).toBe(0);
  });

  it('removes the images already stored when another one fails', async () => {
    const { client, stored } = fakeStorage([], 'image/webp');
    expect(await uploadImages(client, 'content-media', formWith({ imageMobile: image(), imageDesktop: image('image/webp') }))).toHaveProperty('error');
    expect(stored.size).toBe(0);
  });
});

describe('putImage', () => {
  it('moves an upload to its final name', async () => {
    const { client, stored } = fakeStorage([UPLOAD]);
    const up = await putImage(client, 'product-media', 'red-jeep', UPLOAD);
    expect(up).toEqual({ path: expect.stringMatching(/^red-jeep-[0-9a-f]{8}\.png$/) });
    expect([...stored]).toEqual(['path' in up && up.path]);
  });

  it.each([['an image already in use', 'red-jeep-12345678.png'], ['a path outside uploads', `uploads/../red-jeep.png`]])('refuses %s', async (_, path) => {
    const { client, stored } = fakeStorage([path]);
    expect(await putImage(client, 'product-media', 'x', path)).toHaveProperty('error');
    expect([...stored]).toEqual([path]);
  });

  it('refuses an upload that is not there', async () => {
    expect(await putImage(fakeStorage().client, 'product-media', 'x', UPLOAD)).toHaveProperty('error');
  });
});
