/*  Tests for the Server configuration: the dev default and the `?server=`
    override of the Room server URL ([[FV.online-adapter]]).  */

import { describe, expect, test } from "vitest";

import { serverUrl } from "../../js/comm/server-config.js";

describe("Server configuration", () => {
  test("defaults to the dev server", () => {
    expect(serverUrl("")).toBe("http://127.0.0.1:8787");
  });

  test("the ?server= parameter overrides the default", () => {
    expect(serverUrl("?server=https://checkers.example")).toBe("https://checkers.example");
  });
});