/*  Tests for the Server configuration: the production default and the
    `?server=` override of the Room server URL ([[FV.online-adapter]]).  */

import { describe, expect, test } from "vitest";

import { serverUrl } from "../../js/comm/server-config.js";

describe("Server configuration", () => {
   test("defaults to the production server", () => {
      expect(serverUrl("")).toBe("https://dame.jemo-prog.workers.dev");
   });

   test("the ?server= parameter overrides the default", () => {
      expect(serverUrl("?server=https://checkers.example")).toBe("https://checkers.example");
   });
});
