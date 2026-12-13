import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/conferences", destination: "/talks", permanent: true },
    ];
  },
  async headers() {
    return [{
      source: "/",
      headers: [{
        key: "Link",
        value: [
          '</sitemap.xml>; rel="https://www.sitemaps.org/protocol.html"; type="application/xml"',
          '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
          '</index.md>; rel="alternate"; type="text/markdown"',
        ].join(", "),
      }],
    }];
  },
};

export default nextConfig;
