import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

/*  "multiplay/server" imports "cloudflare:workers", which only exists
    inside a Worker runtime  */
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "cloudflare:workers") {
      return {
        url: "data:text/javascript,export class DurableObject { constructor(ctx) { this.ctx = ctx; } }",
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
});
const { checkersSessionStore } = await import("../src/shared/checkers-session.js");
hooks.deregister();

test("createSession keeps the room creation options as config", () => {
  const session = checkersSessionStore.createSession({ hostClientId: "a" });
  assert.deepEqual(session, { config: { hostClientId: "a" }, state: null });
});
