import { defineConfig } from "vite";
import { VitePluginNode } from "vite-plugin-node";

export default defineConfig({
  server: {
    port: 3000
  },
  plugins: [
    ...VitePluginNode({
      adapter: "express",
      appPath: "./src/index.ts",
      exportName: "viteNodeApp"
    })
  ],
  build: {
    target: "node20",
    ssr: "./src/index.ts",
    outDir: "dist"
  }
});
