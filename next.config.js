const path = require('path');

const nextConfig = {
  reactStrictMode: true,
  // Pages opened in the last 30 seconds re-open instantly when going back or switching tabs.
  experimental: { staleTimes: { dynamic: 30 }, serverActions: { bodySizeLimit: '3mb' } },
  // Links load a page only when tapped, not every link on screen in advance (see lib/link-no-prefetch.tsx)
  webpack: (config) => {
    config.resolve.alias = { ...(config.resolve.alias || {}), 'next/link$': path.resolve(__dirname, 'lib/link-no-prefetch.tsx') };
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

module.exports = nextConfig;
