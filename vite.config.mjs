import { offlineApp } from "./scripts/pwa/build.mjs";
import { fileURLToPath } from "node:url";

export default {
  plugins: [offlineApp],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  base: "./",
  optimizeDeps: { include: ["pdf-lib", "leaflet", "topojson-client"] },
};
