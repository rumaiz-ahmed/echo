/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { parseClientEnv } from "./src/env.ts";

export default defineConfig(({ mode }) => {
  // Fail the build early, with a clear message, if a public variable is missing.
  parseClientEnv(loadEnv(mode, process.cwd(), "VITE_"));
  return {
    plugins: [tanstackRouter({
        target: "react",
        autoCodeSplitting: true,
        // The home page is what everyone sees first: keep it in the main bundle
        // so it doesn't wait for a second request. Other routes stay lazy.
        codeSplittingOptions: { splitBehavior: ({ routeId }) => (routeId === "/" ? [] : undefined) },
      }), react(), tailwindcss()],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
    server: {
      port: 5173,
      strictPort: true,
      // In dev, API calls go to wrangler pages dev (Functions + the FEED binding).
      proxy: { "/api": "http://127.0.0.1:8788" },
    },
    build: { target: "es2022", sourcemap: false, manifest: true },
  };
});
