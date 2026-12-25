import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@toymigo/core', '@toymigo/api', '@toymigo/design-tokens'],
};
export default config;
