import { defineConfig } from "vite";

// Little Learners is served by the Avianaa site at /little-learners/.
// `vite build` writes straight into the site's public/ folder, so `next build`
// copies it into ./out with everything else (see the root "prebuild" script).
export default defineConfig({
  base: "/little-learners/",
  publicDir: "public", // story videos (public/stories, made by tools/film)
  server: { fs: { allow: [".."] } }, // the Avianaa logo is imported from ../public/brand
  build: {
    target: "es2020",
    outDir: "../public/little-learners",
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
    rollupOptions: { output: { manualChunks: { phaser: ["phaser"] } } },
  },
});
