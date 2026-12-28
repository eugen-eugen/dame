/*  The locale parity check: en.json and de.json must carry identical
    key sets, so no text falls back to its key in either language
    ([[FR.switch-language]]).  */

import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

function keysOf(file) {
   const messages = JSON.parse(readFileSync(`i18n/${file}`, "utf8"));
   return Object.keys(messages).sort();
}

describe("locale files", () => {
   test("en.json and de.json have identical key sets", () => {
      expect(keysOf("de.json")).toEqual(keysOf("en.json"));
   });

   test("no message is empty", () => {
      for (const file of ["en.json", "de.json"]) {
         const messages = JSON.parse(readFileSync(`i18n/${file}`, "utf8"));
         for (const [key, value] of Object.entries(messages)) {
            expect(value, `${file}:${key}`).not.toBe("");
         }
      }
   });
});
