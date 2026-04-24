import { resolve } from "node:path";

import { resolveConfigSync, applyEnv, getString, getNumber } from "@povio/resolve-config";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const env = resolveConfigSync({ module: "config", stage: process.env.STAGE, target: "resolved" });
applyEnv(env, "__");

// https://vite.dev/config/
export default defineConfig({
  base: getString(env, "VITE_BASE_URL"),
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) {
            return;
          }
          if (id.includes("react/") || id.includes("react-dom/")) {
            return "vendor-react";
          }
          if (id.includes("@radix-ui/")) {
            return "vendor-radix";
          }
          if (id.includes("@tanstack/")) {
            return "vendor-tanstack";
          }
          if (id.includes("lucide-react")) {
            return "vendor-lucide";
          }
          // Split remaining vendors to avoid large chunks (~400KB max)
          let h = 0;
          for (let i = 0; i < id.length; i++) {
            h = (h << 5) - h + id.charCodeAt(i);
          }
          const names = ["vendor-misc-a", "vendor-misc-b", "vendor-misc-c"];
          return names[Math.abs(h) % names.length];
        },
      },
    },
  },
  plugins: [
    tanstackRouter({
      autoCodeSplitting: true,
      target: "react",
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: [
      { find: "@", replacement: resolve(__dirname, "./src") },
      { find: /^~\//, replacement: `${resolve(__dirname, "../api/src")}/` },
    ],
  },
  server: {
    port: getNumber(env, "VITE_PORT"),
    proxy: getString(env, "VITE_API_PROXY_DOMAIN")
      ? {
          [`${getString(env, "VITE_API_PREFIX")}`]: {
            changeOrigin: true,
            target: getString(env, "VITE_API_PROXY_DOMAIN"),
          },
        }
      : undefined,
  },
});
