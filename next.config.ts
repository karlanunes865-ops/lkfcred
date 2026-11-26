import type { NextConfig } from "next";

const nextConfig: NextConfig =
  process.env.STATIC_EXPORT === "1"
      ? {
          experimental: { webpackBuildWorker: false, cpus: 1 },
        output: "export",
        trailingSlash: true,
      }
      : {
          experimental: { webpackBuildWorker: false, cpus: 1 },
        output: "standalone",
        async rewrites() {
          return {
            beforeFiles: [
              {
                source: "/",
                has: [{ type: "host", value: "lkfconsig.lkfcred.com" }],
                destination: "/credito-consignado",
              },
              {
                source: "/",
                has: [{ type: "host", value: "inss.lkfcred.com" }],
                destination: "/credito-consignado-inss",
              },
            ],
          };
        },
        async headers() {
          return [
            {
              source: "/:path(|credito-consignado|credito-consignado-inss)",
              headers: [
                {
                  key: "Cache-Control",
                  value: "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0",
                },
                {
                  key: "Pragma",
                  value: "no-cache",
                },
                {
                  key: "Expires",
                  value: "0",
                },
              ],
            },
          ];
        },
      };

export default nextConfig;
