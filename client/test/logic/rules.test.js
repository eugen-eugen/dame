import { expect, test } from "vitest";

import { Color, GameResult, GameVariant } from "../../../shared/constants/states.js";
import { rulesFor } from "../../../shared/rules.js";

function createInitialPosition(variant) {
   return rulesFor(variant).createInitialPosition();
}

function legalMoves(position) {
   return rulesFor(position.variant).legalMoves(position);
}

function isLegalMove(position, path, color) {
   return rulesFor(position.variant).isLegalMove(position, path, color);
}

function applyMove(position, path) {
   return rulesFor(position.variant).applyMove(position, path);
}

function capturingPieces(position) {
   return rulesFor(position.variant).capturingPieces(position);
}

function result(position) {
   return rulesFor(position.variant).result(position);
}

/*  Builds a Position from the `W`/`B`/`WK`/`BK` shorthand of the test
    cases, e.g. position(Color.WHITE, ["W", "d4"], ["B", "h8"]).  */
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

/*  The Squares occupied by the given Color, in board order.  */
function squaresOf(pos, color) {
   return pos.pieces.filter((piece) => piece.color === color).map((piece) => piece.square);
}

/*  The same Position in the Russian variant.  */
function russianPosition(colorToMove, ...pieces) {
   return { ...position(colorToMove, ...pieces), variant: GameVariant.RUSSIAN };
}

/*  The Paths sorted, so the tests do not depend on the generation order.  */
function sorted(paths) {
   return [...paths].sort();
}

test("Initial Setup", () => {
   const initial = createInitialPosition();
   expect(initial.colorToMove).toBe(Color.BLACK);
   expect(squaresOf(initial, Color.WHITE)).toEqual([
      "a1",
      "c1",
      "e1",
      "g1",
      "b2",
      "d2",
      "f2",
      "h2",
      "a3",
      "c3",
      "e3",
      "g3",
   ]);
   expect(squaresOf(initial, Color.BLACK)).toEqual([
      "b6",
      "d6",
      "f6",
      "h6",
      "a7",
      "c7",
      "e7",
      "g7",
      "b8",
      "d8",
      "f8",
      "h8",
   ]);
   expect(initial.pieces.every((piece) => piece.kind === "Man")).toBe(true);
});

test("Turn Passes After a Move", () => {
   const after = applyMove(createInitialPosition(), "f6-g5");
   expect(after.colorToMove).toBe(Color.WHITE);
   expect(squaresOf(after, Color.BLACK)).toContain("g5");
   expect(isLegalMove(after, "d6-e5", Color.BLACK)).toBe(false);
   expect(applyMove(after, "d6-e5")).toEqual(after);
});

test("Man Steps Only Forward", () => {
   const pos = position(Color.WHITE, ["W", "d4"], ["B", "h8"]);
   expect(sorted(legalMoves(pos))).toEqual(["d4-c5", "d4-e5"]);
});

test("Man Cannot Capture Backward", () => {
   const pos = position(Color.WHITE, ["W", "e5"], ["B", "d4"], ["B", "h8"]);
   expect(isLegalMove(pos, "e5xc3", Color.WHITE)).toBe(false);
   expect(sorted(legalMoves(pos))).toEqual(["e5-d6", "e5-f6"]);
});

test("King Steps One Square", () => {
   const pos = position(Color.WHITE, ["WK", "d4"], ["B", "h8"]);
   expect(sorted(legalMoves(pos))).toEqual(["d4-c3", "d4-c5", "d4-e3", "d4-e5"]);
});

test("King Captures Backward", () => {
   const pos = position(Color.WHITE, ["WK", "e5"], ["B", "d4"], ["B", "h8"]);
   expect(legalMoves(pos)).toEqual(["e5xc3"]);
});

test("King Cannot Capture From Distance", () => {
   const pos = position(Color.WHITE, ["WK", "a1"], ["B", "d4"], ["B", "h8"]);
   expect(isLegalMove(pos, "a1xe5", Color.WHITE)).toBe(false);
   expect(legalMoves(pos)).toEqual(["a1-b2"]);
});

test("Capture Is Mandatory", () => {
   const pos = position(Color.WHITE, ["W", "c3"], ["W", "g3"], ["B", "d4"], ["B", "h8"]);
   expect(isLegalMove(pos, "g3-h4", Color.WHITE)).toBe(false);
   expect(applyMove(pos, "g3-h4")).toEqual(pos);
   expect(capturingPieces(pos)).toEqual(["c3"]);
});

test("Shorter Capture May Be Chosen", () => {
   const pos = position(Color.WHITE, ["W", "a5"], ["W", "e1"], ["B", "b6"], ["B", "f2"], ["B", "f4"]);
   expect(sorted(legalMoves(pos))).toEqual(["a5xc7", "e1xg3xe5"]);
   const after = applyMove(pos, "a5xc7");
   expect(after.colorToMove).toBe(Color.BLACK);
   expect(squaresOf(after, Color.BLACK)).not.toContain("b6");
});

test("Capture Continues to the End", () => {
   const pos = position(Color.WHITE, ["W", "e1"], ["B", "f2"], ["B", "f4"], ["B", "h8"]);
   expect(isLegalMove(pos, "e1xg3", Color.WHITE)).toBe(false);
   expect(applyMove(pos, "e1xg3")).toEqual(pos);
   expect(legalMoves(pos)).toEqual(["e1xg3xe5"]);
   const after = applyMove(pos, "e1xg3xe5");
   expect(after.colorToMove).toBe(Color.BLACK);
   expect(squaresOf(after, Color.BLACK)).not.toContain("f2");
   expect(squaresOf(after, Color.BLACK)).not.toContain("f4");
});

test("Jumped Piece Not Jumped Again", () => {
   const pos = position(Color.WHITE, ["WK", "c3"], ["B", "d4"], ["B", "h8"]);
   expect(legalMoves(pos)).toEqual(["c3xe5"]);
   const after = applyMove(pos, "c3xe5");
   expect(after.colorToMove).toBe(Color.BLACK);
   expect(squaresOf(after, Color.BLACK)).not.toContain("d4");
   expect(squaresOf(after, Color.WHITE)).toContain("e5");
   expect(squaresOf(after, Color.WHITE)).not.toContain("c3");
});

test("Promotion at the End of a Step", () => {
   const pos = position(Color.WHITE, ["W", "c7"], ["B", "a3"]);
   const after = applyMove(pos, "c7-d8");
   expect(after.pieces).toContainEqual({ square: "d8", color: Color.WHITE, kind: "King" });
});

test("Promotion Ends a Capture", () => {
   const pos = position(Color.WHITE, ["W", "b6"], ["B", "c7"], ["B", "e7"], ["B", "a3"]);
   expect(legalMoves(pos)).toEqual(["b6xd8"]);
   const after = applyMove(pos, "b6xd8");
   expect(after.pieces).toContainEqual({ square: "d8", color: Color.WHITE, kind: "King" });
   expect(squaresOf(after, Color.BLACK)).not.toContain("c7");
   expect(squaresOf(after, Color.BLACK)).toContain("e7");
   expect(after.colorToMove).toBe(Color.BLACK);
});

test("No Legal Move Loses", () => {
   const pos = position(Color.BLACK, ["W", "a1"], ["B", "b2"], ["B", "c3"], ["B", "h8"]);
   const after = applyMove(pos, "h8-g7");
   expect(result(after)).toBe(GameResult.BLACK_WINS);
});

test("Malformed and illegal Paths", () => {
   const initial = createInitialPosition();
   expect(isLegalMove(initial, "", Color.BLACK)).toBe(false);
   expect(isLegalMove(initial, "f6 g5", Color.BLACK)).toBe(false);
   expect(isLegalMove(initial, "f6-g5", Color.WHITE)).toBe(false);
   expect(isLegalMove(initial, "e1xg3", Color.BLACK)).toBe(false);
   expect(applyMove(initial, "f6-g5x")).toEqual(initial);
   expect(applyMove(initial, "zz")).toEqual(initial);
});

test("No Captures and no Result yet", () => {
   const initial = createInitialPosition();
   expect(capturingPieces(initial)).toEqual([]);
   expect(result(initial)).toBeNull();
});

test("The Variant Stamps the Position", () => {
   expect(createInitialPosition().variant).toBe(GameVariant.ENGLISH);
   expect(createInitialPosition(GameVariant.RUSSIAN).variant).toBe(GameVariant.RUSSIAN);
   expect(createInitialPosition("Nonsense").variant).toBe(GameVariant.ENGLISH);
   const after = applyMove(createInitialPosition(GameVariant.RUSSIAN), "f6-g5");
   expect(after.variant).toBe(GameVariant.RUSSIAN);
   expect(after.colorToMove).toBe(Color.WHITE);
});

test("A Russian Man Steps Forward Only", () => {
   const pos = russianPosition(Color.WHITE, ["W", "d4"]);
   expect(sorted(legalMoves(pos))).toEqual(["d4-c5", "d4-e5"]);
   const blackPos = russianPosition(Color.BLACK, ["B", "d5"]);
   expect(sorted(legalMoves(blackPos))).toEqual(["d5-c4", "d5-e4"]);
});

test("A Russian Man Captures in All Four Directions", () => {
   const pos = russianPosition(Color.WHITE, ["W", "d4"], ["B", "c5"], ["B", "c3"]);
   expect(sorted(legalMoves(pos))).toEqual(["d4xb2", "d4xb6"]);
   const blackPos = russianPosition(Color.BLACK, ["B", "d5"], ["W", "c6"], ["W", "c4"]);
   expect(sorted(legalMoves(blackPos))).toEqual(["d5xb3", "d5xb7"]);
});

test("A Russian Man lands behind each capture and continues to the last one", () => {
   const pos = russianPosition(Color.WHITE, ["W", "d4"], ["B", "e3"], ["B", "g3"]);
   expect(legalMoves(pos)).toEqual(["d4xf2xh4"]);
   const after = applyMove(pos, "d4xf2xh4");
   expect(after.pieces).toEqual([{ square: "h4", color: Color.WHITE, kind: "Man" }]);
   expect(after.colorToMove).toBe(Color.BLACK);
});

test("A Russian King Slides Along the Diagonals", () => {
   const pos = russianPosition(Color.WHITE, ["WK", "e4"]);
   expect(sorted(legalMoves(pos))).toEqual([
      "e4-a8",
      "e4-b1",
      "e4-b7",
      "e4-c2",
      "e4-c6",
      "e4-d3",
      "e4-d5",
      "e4-f3",
      "e4-f5",
      "e4-g2",
      "e4-g6",
      "e4-h1",
      "e4-h7",
   ]);
});

test("A Russian King Jumps a Whole Run of Pieces", () => {
   const pos = russianPosition(Color.WHITE, ["WK", "e4"], ["B", "d5"], ["B", "c6"]);
   expect(sorted(legalMoves(pos))).toEqual(["e4xa8", "e4xb7"]);
   const after = applyMove(pos, "e4xb7");
   expect(after.pieces).toEqual([{ square: "b7", color: Color.WHITE, kind: "King" }]);
});

test("A Friendly Piece Blocks the King Run", () => {
   const pos = russianPosition(Color.WHITE, ["WK", "e4"], ["W", "d5"], ["B", "c6"]);
   /*  the King cannot leap over its own Man -- were the run open, its
      two-Piece Capture would win the maximal-Capture filter  */
   expect(sorted(legalMoves(pos))).toEqual(["d5xb7"]);
});

test("The Russian Maximal Capture Wins", () => {
   const pos = russianPosition(Color.WHITE, ["W", "c3"], ["B", "b4"], ["B", "d4"], ["B", "b6"]);
   expect(sorted(legalMoves(pos))).toEqual(["c3xa5xc7"]);
});

test("A Russian Man Promoted inside a Capture goes on as a King", () => {
   const pos = russianPosition(Color.WHITE, ["W", "b6"], ["B", "c7"], ["B", "e7"]);
   /*  the promoted King leaps e7 and may land on any free Square behind
      the jumped Piece  */
   expect(sorted(legalMoves(pos))).toEqual(["b6xd8xf6", "b6xd8xg5", "b6xd8xh4"]);
   const after = applyMove(pos, "b6xd8xf6");
   expect(after.pieces).toEqual([{ square: "f6", color: Color.WHITE, kind: "King" }]);
   /*  the English variant ends the Capture at the promotion instead  */
   const english = position(Color.WHITE, ["W", "b6"], ["B", "c7"], ["B", "e7"]);
   expect(sorted(legalMoves(english))).toEqual(["b6xd8"]);
});
