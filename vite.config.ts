import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig({
  plugins: [
    tsConfigPaths(), // resolves the "@/..." alias from tsconfig.json
    tanstackStart({
      // Use src/server.ts (our SSR error wrapper) as the server entry.
      server: { entry: "server" },
    }),
    viteReact(), // must come after tanstackStart
    tailwindcss(),
    nitro(), // production server build; auto-selects the Vercel preset when built on Vercel
  ],
  resolve: {
    dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-start"],
  },
  server: {
    // Allow sharing the dev server through tunnels (localtunnel / cloudflared).
    allowedHosts: [".loca.lt", ".trycloudflare.com"],
  },
  preview: {
    port: 8080,
    host: "localhost",
    // Allow sharing the built preview through tunnels (localtunnel / cloudflared).
    allowedHosts: [".loca.lt", ".trycloudflare.com"],
  },
});
