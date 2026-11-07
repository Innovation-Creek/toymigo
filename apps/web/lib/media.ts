import { mediaUrl } from '@toymigo/api';
import { env } from './env';

export const productImage = (path: string) => mediaUrl(env.url, 'product-media', path);
