/*  Tests for the Board View: the 64-square DOM grid and the tap-tap
    interaction driving the Game Controller ([[CON.dom-board]]).  */

import { describe, expect, test } from "vitest";

import { createGameController } from "../../js/logic/game-controller.js";
import { createBoardView } from "../../js/ui/board-view.js";

/*  Mounts a fresh Local Game into the document and returns the pieces
    needed to drive it.  */
function mount() {
  document.body.innerHTML = '<section id="board" class="board"></section>';
  const root = document.getElementById("board");
  const controller = createGameController({ mode: "Local" });
  createBoardView({ root, controller });
  controller.newGame();
  return { root, controller };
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
    expect(controller.state().position.colorToMove).toBe("White");
  });
});