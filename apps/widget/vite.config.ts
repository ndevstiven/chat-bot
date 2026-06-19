import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [
    preact({
      include: [/\.(mdx|js|jsx|ts|tsx)$/]
    }),
    tailwindcss()
  ],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
      react: "preact/compat",
      "react-dom/test-utils": "preact/test-utils",
      "react-dom": "preact/compat",
      "react/jsx-runtime": "preact/jsx-runtime"
    }
  },
  build: {
    target: "es2020",
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        index: resolve(__dirname, "index.html"),
        loader: resolve(__dirname, "src/loader.ts")
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === "loader" ? "loader.js" : "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]"
      }
    }
  }
});
