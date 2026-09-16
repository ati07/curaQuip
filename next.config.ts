import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        // Vercel Blob public URLs: https://<storeId>.public.blob.vercel-storage.com/…
        protocol: 'https',
        hostname: '**.public.blob.vercel-storage.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // Standalone output is for self-hosting / Docker. On Vercel it breaks the
  // platform's own file-tracing step (missing .next/*.nft.json), so only enable
  // it off-Vercel. Vercel sets process.env.VERCEL at build time.
  ...(process.env.VERCEL ? {} : { output: 'standalone' as const }),
  transpilePackages: ['motion'],
  // Next.js 16 enables Turbopack by default; an empty config adopts its defaults.
  turbopack: {},
};

export default nextConfig;
