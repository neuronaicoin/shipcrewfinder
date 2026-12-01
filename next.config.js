const nextConfig = {
  reactStrictMode: true,
  // Pages opened in the last 30 seconds re-open instantly when going back or switching tabs.
  experimental: { staleTimes: { dynamic: 30 } },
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
