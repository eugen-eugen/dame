/*  Tests for the Local Persistence: the stored snapshot under its
    key, malformed and failing storage entries, the subscription to the
    Game controller, and a Game surviving a reload ([[FV.local-
    persistence]]).  */

import { afterEach, describe, expect, test, vi } from "vitest";

import { createGameController } from "../../js/logic/game-controller.js";
import { createPersistence, loadGame, saveGame } from "../../js/persistence/persistence.js";

/*  A localStorage stub recording everything written to it.  */
function stubStorage() {
   const store = new Map();
   vi.stubGlobal("localStorage", {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key),
   });
   return store;
}

afterEach(() => {
   vi.unstubAllGlobals();
   vi.restoreAllMocks();
});

describe("Local Persistence", () => {
   test("stores the snapshot of a Game under the save key", () => {
      const store = stubStorage();
      saveGame({
         position: { colorToMove: "Black", pieces: [] },
         moves: ["f6-g5"],
         status: "InProgress",
         result: null,
         selected: "f6" /*  transient state stays out of the snapshot  */,
         pending: null,
         targets: [],
         capturing: [],
      });
      const stored = JSON.parse(store.get("checkers.save.v1"));
      expect(stored).toEqual({
         position: { colorToMove: "Black", pieces: [] },
         moves: ["f6-g5"],
         status: "InProgress",
         result: null,
      });
   });

   test("loads the stored Game and returns null when none is stored", () => {
      stubStorage();
      expect(loadGame()).toBe(null);
      const game = { position: { colorToMove: "White", pieces: [] }, moves: [], status: "InProgress", result: null };
      saveGame(game);
      expect(loadGame()).toEqual(game);
   });

   test("keeps the variant of a Russian Game across the reload", () => {
      stubStorage();
      const game = {
         position: { colorToMove: "Black", pieces: [], variant: "Russian" },
         moves: ["b6-a5"],
         status: "InProgress",
         result: null,
      };
      saveGame(game);
      expect(loadGame()).toEqual(game);
   });

   test("discards a malformed stored Game with a console warning", () => {
      const store = stubStorage();
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      store.set("checkers.save.v1", "{not json");
      expect(loadGame()).toBe(null);
      expect(warn).toHaveBeenCalled();
      expect(store.has("checkers.save.v1")).toBe(false);
   });

   test("degrades to a console warning when the storage write fails", () => {
      vi.stubGlobal("localStorage", {
         getItem: () => null,
         setItem: () => {
            throw new Error("quota");
         },
         removeItem: () => {},
      });
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      expect(() =>
         saveGame({ position: { colorToMove: "Black", pieces: [] }, moves: [], status: "InProgress", result: null }),
      ).not.toThrow();
      expect(warn).toHaveBeenCalled();
   });

   test("saves after the first Move, removes on finish and on abandon", () => {
      const store = stubStorage();
      const controller = createGameController({ mode: "Local" });
      createPersistence(controller);
      controller.newGame();
      expect(store.has("checkers.save.v1")).toBe(false); /*  no Move yet  */
      controller.move("f6-g5");
      expect(store.has("checkers.save.v1")).toBe(true);
      controller.resign();
      expect(store.has("checkers.save.v1")).toBe(false); /*  finished  */
      controller.newGame();
      controller.move("f6-g5");
      expect(store.has("checkers.save.v1")).toBe(true);
      controller.newGame(); /*  abandons the unfinished Game  */
      expect(store.has("checkers.save.v1")).toBe(false);
   });

   test("does not store an Online Game", () => {
      const store = stubStorage();
      const controller = createGameController({ mode: "Online" });
      createPersistence(controller);
      controller.newGame();
      controller.move("f6-g5");
      expect(store.has("checkers.save.v1")).toBe(false);
      controller.newGame(); /*  abandons the Online Game  */
      expect(store.has("checkers.save.v1")).toBe(false);
   });
});

describe("Resume After Reload", () => {
   test("resumes the stored Position with the Color to move", () => {
      stubStorage();
      const controller = createGameController({ mode: "Local" });
      createPersistence(controller);
      controller.newGame();
      controller.move("f6-g5");
      controller.move("c3-d4");

      /*  a reload: a fresh controller resumes the stored Game  */
      const reloaded = createGameController({ mode: "Local" });
      const saved = loadGame();
      expect(saved).not.toBe(null);
      reloaded.resume(saved);

      const state = reloaded.state();
      expect(state.status).toBe("InProgress");
      expect(state.moves).toEqual(["f6-g5", "c3-d4"]);
      expect(state.position.colorToMove).toBe("Black");
      expect(state.position).toEqual(controller.state().position);
   });
});
