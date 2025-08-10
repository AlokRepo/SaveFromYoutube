import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        port: '',
        pathname: '/**',
      }
    ],
  },
  experimental: {
    // This is required for the dev server to accept requests from the
    // Cloud Workstations and Cloud Run preview URLs
    allowedDevOrigins: [
        '*.cluster-fkltigo73ncaixtmokrzxhwsfc.cloudworkstations.dev',
        '*.web.app',
        '*.firebaseapp.com',
    ],
    serverComponentsExternalPackages: ['@ffmpeg-installer/ffmpeg', 'fluent-ffmpeg'],
  },
};

export default nextConfig;
