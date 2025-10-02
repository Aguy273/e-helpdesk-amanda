/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};

export default nextConfig;
