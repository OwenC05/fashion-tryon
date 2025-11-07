/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**'
      },
      {
        protocol: 'http',
        hostname: '**'
      }
    ]
  },
  env: {
    NEXT_PUBLIC_IS_MOCK: process.env.FASHN_API_KEY ? 'false' : 'true'
  }
};

module.exports = nextConfig;
