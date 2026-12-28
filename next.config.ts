import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "aredhood.com" },
    ],
  },
  async headers() {
    return [{ source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  async redirects() {
    return [
      { source: "/admin", destination: "/sk/admin", permanent: false },
      {
        // Keep legacy Slovak article links working after locale prefixes were added.
        source: "/clanky/:slug",
        destination: "/sk/clanky/:slug",
        permanent: true,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
