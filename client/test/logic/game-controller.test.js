/*  Tests for the Game Controller: Move application, Game-end Result,
    Draw Offer and its answer, Resignation, abandon of an unfinished
    Game, and the multi-jump Capture entered Jump by Jump.  */

import { describe, expect, test } from "vitest";

import { Color, GameMode, GameResult, GameStatus, GameVariant } from "../../../shared/constants/states.js";
import { createGameController } from "../../js/logic/game-controller.js";

/*  A Position with the given Color to move and one Piece per
    [mark, square] pair; the pieces of the other Color are gone, so a
    crafted endgame is easy to set up.  */
function position(colorToMove, ...pieces) {
   return {
      colorToMove,
      pieces: pieces.map(([mark, square]) => ({
         square,
         color: mark.startsWith("W") ? Color.WHITE : Color.BLACK,
         kind: mark.endsWith("K") ? "King" : "Man",
      })),
   };
}

/*  A Game ready for a Move, optionally with a crafted Position.  */
function game(colorToMove = Color.WHITE, ...pieces) {
   const controller = createGameController({
      mode: GameMode.LOCAL,
      position: pieces.length > 0 ? position(colorToMove, ...pieces) : null,
   });
   if (pieces.length === 0) controller.newGame();
   return controller;
}

describe("Game Controller moves", () => {
   test("applies a legal move, passes the turn, and records the move", () => {
      const controller = game();
      controller.select("f6");
      controller.move("f6-g5");
      const state = controller.state();
      expect(state.status).toBe(GameStatus.IN_PROGRESS);
      expect(state.moves).toEqual(["f6-g5"]);
      expect(state.selected).toBe(null);
      expect(state.position.colorToMove).toBe(Color.WHITE);
   });

   test("rejects an illegal move, leaving the position unchanged", () => {
      const controller = game();
      controller.select("f6");
      controller.move("f6-g5");
      const before = controller.state().position;
      controller.move("d6-e5"); /*  a Black move on White's turn  */
      const state = controller.state();
      expect(state.position).toBe(before);
      expect(state.moves).toEqual(["f6-g5"]);
   });

   test("enters the multi-jump capture Jump by Jump and finishes it", () => {
      const controller = game(Color.WHITE, ["W", "e1"], ["B", "f2"], ["B", "f4"], ["W", "h8"]);
      controller.select("e1");
      expect(controller.state().targets).toEqual(["e1xg3xe5"]);
      controller.move("e1xg3"); /*  strict prefix, keeps the capture pending  */
      const mid = controller.state();
      expect(mid.pending).toEqual({ path: "e1xg3", square: "g3" });
      expect(mid.moves).toEqual([]); /*  the partial jump is not a Move yet  */
      expect(mid.position.colorToMove).toBe(Color.WHITE); /*  the turn is not passed yet  */
      expect(mid.position.pieces.some((piece) => piece.square === "f2")).toBe(true);
      controller.move("e1xg3xe5"); /*  the full path ends the capture  */
      const end = controller.state();
      expect(end.pending).toBe(null);
      expect(end.moves).toEqual(["e1xg3xe5"]);
      expect(end.position.colorToMove).toBe(Color.BLACK);
      expect(end.position.pieces.some((piece) => piece.square === "f2")).toBe(false);
   });
});

describe("Game Controller game end", () => {
   test("ends the game as a win when no piece of the opponent is left", () => {
      const controller = game(Color.BLACK, ["W", "a1"], ["B", "b2"], ["B", "c3"], ["B", "h8"]);
      controller.move("h8-g7"); /*  after it, the White man at a1 is stuck  */
      const state = controller.state();
      expect(state.status).toBe(GameStatus.FINISHED);
      expect(state.result).toBe(GameResult.BLACK_WINS);
   });

   test("offers and accepts a draw", () => {
      const controller = game();
      controller.move("f6-g5");
      controller.offerDraw();
      const offered = controller.state();
      expect(offered.status).toBe(GameStatus.DRAW_OFFERED);
      expect(offered.drawOfferedBy).toBe(Color.WHITE);
      controller.answerDraw(true);
      const state = controller.state();
      expect(state.status).toBe(GameStatus.FINISHED);
      expect(state.result).toBe(GameResult.DRAW);
   });

   test("declines a draw and continues play", () => {
      const controller = game();
      controller.move("f6-g5");
      controller.offerDraw();
      controller.answerDraw(false);
      const state = controller.state();
      expect(state.status).toBe(GameStatus.IN_PROGRESS);
      expect(state.drawOfferedBy).toBe(null);
      expect(state.position.colorToMove).toBe(Color.WHITE);
      controller.move("c3-d4"); /*  play continues  */
      expect(controller.state().moves).toEqual(["f6-g5", "c3-d4"]);
   });

   test("resigns the game for the opponent of the color to move", () => {
      const controller = game();
      controller.move("f6-g5"); /*  White to move now  */
      controller.resign();
      const state = controller.state();
      expect(state.status).toBe(GameStatus.FINISHED);
      expect(state.result).toBe(GameResult.BLACK_WINS);
   });

   test("abandons an unfinished game when a new game starts", () => {
      const controller = game();
      controller.move("f6-g5");
      const abandoned = [];
      controller.on("abandon", (state) => abandoned.push(state));
      controller.newGame();
      expect(abandoned).toHaveLength(1);
      expect(abandoned[0].moves).toEqual(["f6-g5"]);
      expect(abandoned[0].status).toBe(GameStatus.IN_PROGRESS);
      const state = controller.state();
      expect(state.status).toBe(GameStatus.IN_PROGRESS);
      expect(state.moves).toEqual([]);
   });

   test("starts a new Game in the requested variant", () => {
      const controller = game();
      controller.newGame(GameVariant.RUSSIAN);
      expect(controller.state().position.variant).toBe(GameVariant.RUSSIAN);
      controller.newGame();
      expect(controller.state().position.variant).toBe(GameVariant.ENGLISH);
   });
});

describe("Game Controller resume", () => {
   test("injects a saved Game with its status and moves", () => {
      const controller = game();
      controller.move("f6-g5");
      controller.move("c3-d4");
      const saved = {
         position: controller.state().position,
         moves: controller.state().moves,
         status: GameStatus.IN_PROGRESS,
         result: null,
      };
      const reloaded = createGameController({ mode: GameMode.LOCAL });
      reloaded.resume(saved);
      const state = reloaded.state();
      expect(state.status).toBe(GameStatus.IN_PROGRESS);
      expect(state.moves).toEqual(["f6-g5", "c3-d4"]);
      expect(state.position.colorToMove).toBe(Color.BLACK);
   });

   test("derives the draw offerer of a DrawOffered saved Game", () => {
      const controller = game();
      controller.move("f6-g5"); /*  White to move  */
      controller.offerDraw();
      const saved = {
         position: controller.state().position,
         moves: controller.state().moves,
         status: GameStatus.DRAW_OFFERED,
         result: null,
      };
      const reloaded = createGameController({ mode: GameMode.LOCAL });
      reloaded.resume(saved);
      const state = reloaded.state();
      expect(state.status).toBe(GameStatus.DRAW_OFFERED);
      expect(state.drawOfferedBy).toBe(Color.WHITE);
   });
});
