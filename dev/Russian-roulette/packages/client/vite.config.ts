import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? "/",
  build: { copyPublicDir: false },
  plugins: [react(), {
    name: "deck-runtime-art",
    apply: "build",
    generateBundle() {
      // Both the ZIP and the hosted game use the same art. Leave alternate
      // source atlases and experimental models out of both distributions.
      const assets = [
        "deck.svg",
        "assets/cinematic/bar-room.glb",
        "assets/cinematic/card-table.glb",
        "assets/cinematic/playing-card.glb",
        "assets/cinematic/characters.glb",
        "assets/cinematic/toy-roulette.glb",
        "assets/cinematic/characters/noir-gambler-atlas-alpha.png",
        "assets/cinematic/effects/water-stream.png",
        "assets/cinematic/effects/water-mist.png",
        "assets/cinematic/effects/water-splash.png"
      ];
      for (const fileName of assets) {
        this.emitFile({ type: "asset", fileName, source: readFileSync(new URL("./public/" + fileName, import.meta.url)) });
      }
    }
  }],
  server: {
    port: 5173,
    strictPort: true
  },
  resolve: {
    alias: {
      "@rrld/shared": new URL("../shared/src/index.ts", import.meta.url).pathname
    }
  }
});
