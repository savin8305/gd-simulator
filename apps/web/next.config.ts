import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@arenagd/shared'],
  images: {
    domains: ['api.dicebear.com'],
  },
};

export default nextConfig;
