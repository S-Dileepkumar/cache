import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function githubPagesExtras(): Plugin {
  return {
    name: "github-pages-extras",
    closeBundle() {
      const outDir = resolve(import.meta.dirname, "dist");
      const indexHtml = resolve(outDir, "index.html");
      const notFoundHtml = resolve(outDir, "404.html");
      const noJekyll = resolve(outDir, ".nojekyll");
      if (existsSync(indexHtml)) {
        copyFileSync(indexHtml, notFoundHtml);
      }
      writeFileSync(noJekyll, "");
    },
  };
}

export default defineConfig({
  root: resolve(import.meta.dirname, "gh-pages"),
  base: "./",
  publicDir: resolve(import.meta.dirname, "public"),
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  server: {
    fs: {
      allow: [import.meta.dirname],
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
  },
  plugins: [tailwindcss(), viteReact(), githubPagesExtras()],
});
