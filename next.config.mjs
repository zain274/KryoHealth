const security = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  images: { unoptimized: true, remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
  poweredByHeader: false,
  async redirects() { return [{ source: "/about", destination: "/about-us", permanent: true }, { source: "/contact", destination: "/contact-us", permanent: true }, { source: "/privacy", destination: "/privacy-policy", permanent: true }, { source: "/terms", destination: "/terms-and-conditions", permanent: true }]; },
  async headers() { return [{ source: "/:path*", headers: security }]; },
};
export default nextConfig;
