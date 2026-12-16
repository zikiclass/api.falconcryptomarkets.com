/** @type {import('next').NextConfig} */

const nextConfig = {
  reactStrictMode: true,
  trailingSlash: true,

  images: {
    unoptimized: true,
  },

  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "https://api.falconcryptomarkets.com/api/:path*",
        // destination: "http://localhost/backend/api/:path*",
      },
    ];
  },
};

export default nextConfig;
