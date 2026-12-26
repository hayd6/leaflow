import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: {
        home: resolve("index.html"),
        qr: resolve("qr.html"),
        admin: resolve("admin/qr.html"),
      },
    },
  },
});
