import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { Color, GameStatus, GameVariant, RoomPart } from "../../shared/constants/states.js";

/*  "multiplay/server" imports "cloudflare:workers", which only exists
    inside a Worker runtime  */
const hooks = registerHooks({
   /**
    * Module-resolve hook: stubs the "cloudflare:workers" import, which only
    * exists inside a Worker runtime, so the store can be loaded under
    * `node --test`.
    *
    * @param {string} specifier - the module specifier being resolved
    * @param {Object} context - the resolution context
    * @param {Function} nextResolve - the default resolve function
    * @returns {Object|undefined} a stub module for "cloudflare:workers",
    *    otherwise the default resolution
    */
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
const { checkersSessionStore: store } = await import("../src/shared/checkers-session.js");
hooks.deregister();

/**
 * Sends a join as the multiplay worker does on a WebSocket upgrade.
 *
 * @param {Object} session - the room session
 * @param {string} clientId - the joining client id
 * @returns {Object} the init_state payload for the joiner
 */
function join(session, clientId) {
   return store.createInitState(session, { clientId });
}

test("createSession seeds the host as White", () => {
   const session = store.createSession({ clientId: "host-1" });
   assert.deepEqual(session, {
      config: { clientId: "host-1" },
      state: { moves: [], parts: { "host-1": RoomPart.WHITE } },
   });
});

test("Colors Assigned in Join Order", () => {
   const session = store.createSession({ clientId: "a" });
   assert.equal(join(session, "a").part, RoomPart.WHITE);
   assert.equal(join(session, "b").part, RoomPart.BLACK);
   assert.equal(join(session, "c").part, RoomPart.SPECTATOR);
   assert.deepEqual(join(session, "d").parts, {
      a: RoomPart.WHITE,
      b: RoomPart.BLACK,
      c: RoomPart.SPECTATOR,
      d: RoomPart.SPECTATOR,
   });
});

test("Rejoin Keeps the Color", () => {
   const session = store.createSession({ clientId: "a" });
   join(session, "a");
   join(session, "b");
   join(session, "c");
   // Device B reloads the page and rejoins with its persistent client id:
   assert.equal(join(session, "b").part, RoomPart.BLACK);
   // Device C remains a Spectator:
   assert.equal(join(session, "c").part, RoomPart.SPECTATOR);
});

test("Spectator Move Discarded", () => {
   const session = store.createSession({ clientId: "a" });
   join(session, "a");
   join(session, "b");
   join(session, "c");
   // Device C (Spectator) sends the legal-looking Move f6-g5:
   store.applyMove(session, { number: 1, path: "f6-g5", color: Color.BLACK, clientId: "c" });
   // The stored Game of the Room contains no Move:
   assert.deepEqual(session.state.moves, []);
});

test("Only the Color to Move Moves", () => {
   const session = store.createSession({ clientId: "a" });
   join(session, "a");
   join(session, "b");
   // White tries to move first, while Black is to move:
   store.applyMove(session, { number: 1, path: "f6-g5", color: Color.WHITE, clientId: "a" });
   assert.deepEqual(session.state.moves, []);
   // A client without a part cannot move either:
   store.applyMove(session, { number: 1, path: "f6-g5", color: Color.BLACK, clientId: "nobody" });
   assert.deepEqual(session.state.moves, []);
});

test("Move numbering and legality are enforced", () => {
   const session = store.createSession({ clientId: "a" });
   join(session, "a");
   join(session, "b");
   // Not the next number yet:
   store.applyMove(session, { number: 2, path: "f6-g5", color: Color.BLACK, clientId: "b" });
   assert.deepEqual(session.state.moves, []);
   // A legal Black Step lands:
   store.applyMove(session, { number: 1, path: "f6-g5", color: Color.BLACK, clientId: "b" });
   assert.deepEqual(session.state.moves, ["f6-g5"]);
   // A replay of the already applied number is ignored:
   store.applyMove(session, { number: 1, path: "f6-g5", color: Color.BLACK, clientId: "b" });
   assert.deepEqual(session.state.moves, ["f6-g5"]);
   // An illegal Path is ignored:
   store.applyMove(session, { number: 2, path: "a1-c3", color: Color.WHITE, clientId: "a" });
   assert.deepEqual(session.state.moves, ["f6-g5"]);
   // White answers with a legal Step:
   store.applyMove(session, { number: 2, path: "e3-d4", color: Color.WHITE, clientId: "a" });
   assert.deepEqual(session.state.moves, ["f6-g5", "e3-d4"]);
});

test("init_state carries the envelope, game, parts, and part", () => {
   const session = store.createSession({ clientId: "a" });
   join(session, "a");
   join(session, "b");
   store.applyMove(session, { number: 1, path: "f6-g5", color: Color.BLACK, clientId: "b" });
   const players = [
      { clientId: "a", playerName: "Alpha" },
      { clientId: "b", playerName: "Bravo" },
      { clientId: "c", playerName: "Charlie" },
   ];
   const init = store.createInitState(session, {
      roomId: "room-1",
      clientId: "c",
      playerCount: 3,
      players,
   });
   assert.equal(init.roomId, "room-1");
   assert.equal(init.clientId, "c");
   assert.equal(init.playerCount, 3);
   assert.deepEqual(init.players, players);
   assert.equal(init.part, RoomPart.SPECTATOR);
   assert.deepEqual(init.parts, { a: RoomPart.WHITE, b: RoomPart.BLACK, c: RoomPart.SPECTATOR });
   assert.deepEqual(init.game.moves, ["f6-g5"]);
   assert.equal(init.game.position.colorToMove, Color.WHITE);
   assert.equal(init.game.status, GameStatus.IN_PROGRESS);
   assert.equal(init.game.result, null);
});

test("Full state and config changes are ignored", () => {
   const session = store.createSession({ clientId: "a" });
   store.applyFullState(session, { pieces: "hacked" });
   store.applyConfig(session, { injected: true });
   assert.deepEqual(session, {
      config: { clientId: "a" },
      state: { moves: [], parts: { a: RoomPart.WHITE } },
   });
});

test("A Russian Room Stamps the Variant", () => {
   const session = store.createSession({ clientId: "host-1", variant: GameVariant.RUSSIAN });
   assert.deepEqual(session.state, {
      moves: [],
      parts: { "host-1": RoomPart.WHITE },
      variant: GameVariant.RUSSIAN,
   });
   assert.equal(join(session, "host-1").game.position.variant, GameVariant.RUSSIAN);
   const english = store.createSession({ clientId: "host-1" });
   assert.equal(join(english, "host-1").game.position.variant, GameVariant.ENGLISH);
});

test("Moves Follow the Room Variant", () => {
   /**
    * Plays one Move for the given client as the next sequential number.
    *
    * @param {Object} session - the room session
    * @param {string} clientId - the moving client id
    * @param {string} path - the Move Path
    * @returns {void}
    */
   const play = (session, clientId, path) =>
      store.applyMove(session, {
         clientId,
         number: session.state.moves.length + 1,
         path,
      });
   /*  The last Move captures backward -- a Russian-legal reply only;
      the preceding Moves are legal in both variants.  */
   const sequence = [
      ["guest-1", "b6-c5"],
      ["host-1", "a3-b4"],
      ["guest-1", "c5xa3"],
      ["host-1", "c3-b4"],
      ["guest-1", "a3xc5"],
   ];
   /**
    * Joins the two clients and plays the whole test sequence of Moves.
    *
    * @param {Object} session - the room session
    * @returns {Object} the session after the sequence
    */
   const playSequence = (session) => {
      join(session, "host-1");
      join(session, "guest-1");
      for (const [clientId, path] of sequence) play(session, clientId, path);
      return session;
   };
   assert.equal(
      playSequence(store.createSession({ clientId: "host-1", variant: GameVariant.RUSSIAN })).state.moves.length,
      5,
   );
   assert.equal(playSequence(store.createSession({ clientId: "host-1" })).state.moves.length, 4);
});
