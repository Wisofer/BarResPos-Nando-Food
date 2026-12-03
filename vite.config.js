import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import electron from "vite-plugin-electron";
import renderer from "vite-plugin-electron-renderer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
delete process.env.ELECTRON_RUN_AS_NODE;

// https://vite.dev/config/
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwindcss(),
    electron([
      {
        // Punto de entrada del proceso principal (Main Process)
        entry: "electron/main.js",
      },
      {
        // Punto de entrada del script de precarga (Preload Script)
        entry: "electron/preload.js",
        onstart(options) {
          // Recargar la ventana del Renderer cuando el preload cambie
          options.reload();
        },
        vite: {
          build: {
            rollupOptions: {
              output: {
                format: "cjs",
                entryFileNames: "[name].js",
              },
            },
          },
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/hubs": {
        target: "http://127.0.0.1:5000",
        ws: true,
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    },
    watch: {
      ignored: ['**/release/**'],
    },
  },
});
