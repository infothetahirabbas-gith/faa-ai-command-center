import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/login", has: [{ type: "query", key: "setup", value: "super-admin" }], destination: "/tahir", permanent: false },
      { source: "/login", has: [{ type: "query", key: "invite", value: "(?<invite>.*)" }], destination: "/tahir/?invite=:invite", permanent: false },
      { source: "/login", destination: "/tahir", permanent: false },
    ];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        // Camera/microphone self only: voice agent + face enrollment need
        // them, third parties never do.
        { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=(self)" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      ],
    }];
  },
};
export default nextConfig;
