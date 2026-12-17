import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@toymigo/core', '@toymigo/api', '@toymigo/design-tokens'],
  // Uploads go through server actions; a banner save can carry two 5 MB images, the default cap is 1 MB.
  experimental: { serverActions: { bodySizeLimit: '11mb' } },
};
export default config;
