import { defineConfig } from "vitest/config";

export default defineConfig({
   test: {
      environment: "jsdom",
      globals: true,
      include: ["test/**/*.test.js"],

      /*  the skeleton has no tests yet, which must not fail the build  */
      passWithNoTests: true,
      coverage: {
         provider: "v8",
         reporter: ["text", "json", "html"],
         include: ["js/**/*.js"],
      },
   },
});
