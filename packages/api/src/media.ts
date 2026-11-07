// shortcut: plain public object URLs; switch to /render/image/ (Storage transforms, WebP per
// size) once the hosted project has image transformations on.
export function mediaUrl(supabaseUrl: string, bucket: 'product-media' | 'content-media', path: string): string {
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;
}
