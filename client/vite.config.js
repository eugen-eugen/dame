import { defineConfig } from "vite";

export default defineConfig({
   base: "/checkers/",
   build: {
      outDir: "dist",
      rollupOptions: {
         input: {
            main: "./index.html",
         },
      },
   },
});
