/*  Tests for the Board View: the 64-square DOM grid and the tap-tap
    interaction driving the Game Controller ([[CON.dom-board]]).  */

import { describe, expect, test } from "vitest";

import { Color, GameMode } from "../../../shared/constants/states.js";
import { createGameController } from "../../js/logic/game-controller.js";
import { createBoardView } from "../../js/ui/board-view.js";
import { createEmitter } from "../../js/utils/emitter.js";
import { EVENTS } from "../../js/constants/events.js";

/*  Mounts a fresh Local Game into the document and returns the pieces
    needed to drive it.  */
function mount() {
   document.body.innerHTML = '<section id="board" class="board"></section>';
   const root = document.getElementById("board");
   const controller = createGameController({ mode: GameMode.LOCAL });
   const view = createBoardView({ root, controller });
   controller.newGame();
   return { root, controller, view };
}

describe("Board View grid", () => {
   test("renders 64 squares and the initial 24 pieces", () => {
      const { root } = mount();
      expect(root.querySelectorAll("[data-square]")).toHaveLength(64);
      expect(root.querySelectorAll(".piece")).toHaveLength(24);
      expect(root.querySelector('[data-square="a1"]').classList.contains("dark")).toBe(true);
   });
});

describe("Board View interaction", () => {
   test("highlights the legal targets of a selected piece", () => {
      const { root } = mount();
      root.querySelector('[data-square="b6"]').click();
      const targets = [...root.querySelectorAll(".target")].map((cell) => cell.dataset.square);
      expect(targets.sort()).toEqual(["a5", "c5"]);
   });

   test("performs a tap-tap move through the controller", () => {
      const { root, controller } = mount();
      root.querySelector('[data-square="b6"]').click();
      root.querySelector('[data-square="a5"]').click();
      expect(controller.state().moves).toEqual(["b6-a5"]);
      expect(controller.state().position.colorToMove).toBe(Color.WHITE);
   });
});

describe("Board View orientation and gating", () => {
   test("setFlipped reorients the grid to the other Color at the bottom", () => {
      const { root, view } = mount();
      const firstSquare = () => root.querySelector("[data-square]").dataset.square;
      expect(firstSquare()).toBe("a8");
      view.setFlipped(true);
      expect(firstSquare()).toBe("h1");
      view.setFlipped(false);
      expect(firstSquare()).toBe("a8");
   });

   test("gates the input by the turn event", () => {
      document.body.innerHTML = '<section id="board" class="board"></section>';
      const root = document.getElementById("board");
      const controller = createGameController({ mode: GameMode.LOCAL });
      const network = createEmitter();
      createBoardView({ root, controller, network });
      network.emit(EVENTS.TURN, { canPlay: false });
      controller.newGame();
      root.querySelector('[data-square="b6"]').click();
      expect(controller.state().selected).toBe(null);
      expect(root.querySelectorAll(".target")).toHaveLength(0);
   });
});
