import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

// Nitro picks the hosting target automatically (e.g. Vercel when built there, Node locally).
export default defineConfig({
  // Bildoptimierung von Vercel nur nutzen, wenn wirklich auf Vercel gebaut wird
  define: { __VERCEL_IMAGES__: JSON.stringify(!!process.env["VERCEL"]) },
  server: { host: "127.0.0.1", port: 8080 },
  resolve: {
    tsconfigPaths: true,
    dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/query-core"],
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      // Use src/server.ts (our SSR error wrapper) as the server entry.
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    nitro({
      // Sicherheits-Header für jede Seite (unsichtbar für Besucher)
      routeRules: {
        "/**": {
          headers: {
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
          },
        },
      },
      vercel: {
        config: {
          version: 3,
          // Verkleinert die großen Cover von dreimetadaten.de (siehe coverUrl in src/lib/data.ts)
          images: {
            sizes: [64, 128, 256, 384, 640, 1080],
            domains: ["dreimetadaten.de"],
            remotePatterns: [],
            formats: ["image/webp"],
            minimumCacheTTL: 60 * 60 * 24 * 30,
            dangerouslyAllowSVG: false,
          },
        },
      },
    }),
    viteReact(),
  ],
});
