import { expect, test } from "vitest";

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
    cases, e.g. position("White", ["W", "d4"], ["B", "h8"]).  */
function position(colorToMove, ...pieces) {
   return {
      colorToMove,
      pieces: pieces.map(([mark, square]) => ({
         square,
         color: mark.startsWith("W") ? "White" : "Black",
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
   return { ...position(colorToMove, ...pieces), variant: "Russian" };
}

/*  The Paths sorted, so the tests do not depend on the generation order.  */
function sorted(paths) {
   return [...paths].sort();
}

test("Initial Setup", () => {
   const initial = createInitialPosition();
   expect(initial.colorToMove).toBe("Black");
   expect(squaresOf(initial, "White")).toEqual([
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
   expect(squaresOf(initial, "Black")).toEqual([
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
   expect(after.colorToMove).toBe("White");
   expect(squaresOf(after, "Black")).toContain("g5");
   expect(isLegalMove(after, "d6-e5", "Black")).toBe(false);
   expect(applyMove(after, "d6-e5")).toEqual(after);
});

test("Man Steps Only Forward", () => {
   const pos = position("White", ["W", "d4"], ["B", "h8"]);
   expect(sorted(legalMoves(pos))).toEqual(["d4-c5", "d4-e5"]);
});

test("Man Cannot Capture Backward", () => {
   const pos = position("White", ["W", "e5"], ["B", "d4"], ["B", "h8"]);
   expect(isLegalMove(pos, "e5xc3", "White")).toBe(false);
   expect(sorted(legalMoves(pos))).toEqual(["e5-d6", "e5-f6"]);
});

test("King Steps One Square", () => {
   const pos = position("White", ["WK", "d4"], ["B", "h8"]);
   expect(sorted(legalMoves(pos))).toEqual(["d4-c3", "d4-c5", "d4-e3", "d4-e5"]);
});

test("King Captures Backward", () => {
   const pos = position("White", ["WK", "e5"], ["B", "d4"], ["B", "h8"]);
   expect(legalMoves(pos)).toEqual(["e5xc3"]);
});

test("King Cannot Capture From Distance", () => {
   const pos = position("White", ["WK", "a1"], ["B", "d4"], ["B", "h8"]);
   expect(isLegalMove(pos, "a1xe5", "White")).toBe(false);
   expect(legalMoves(pos)).toEqual(["a1-b2"]);
});

test("Capture Is Mandatory", () => {
   const pos = position("White", ["W", "c3"], ["W", "g3"], ["B", "d4"], ["B", "h8"]);
   expect(isLegalMove(pos, "g3-h4", "White")).toBe(false);
   expect(applyMove(pos, "g3-h4")).toEqual(pos);
   expect(capturingPieces(pos)).toEqual(["c3"]);
});

test("Shorter Capture May Be Chosen", () => {
   const pos = position("White", ["W", "a5"], ["W", "e1"], ["B", "b6"], ["B", "f2"], ["B", "f4"]);
   expect(sorted(legalMoves(pos))).toEqual(["a5xc7", "e1xg3xe5"]);
   const after = applyMove(pos, "a5xc7");
   expect(after.colorToMove).toBe("Black");
   expect(squaresOf(after, "Black")).not.toContain("b6");
});

test("Capture Continues to the End", () => {
   const pos = position("White", ["W", "e1"], ["B", "f2"], ["B", "f4"], ["B", "h8"]);
   expect(isLegalMove(pos, "e1xg3", "White")).toBe(false);
   expect(applyMove(pos, "e1xg3")).toEqual(pos);
   expect(legalMoves(pos)).toEqual(["e1xg3xe5"]);
   const after = applyMove(pos, "e1xg3xe5");
   expect(after.colorToMove).toBe("Black");
   expect(squaresOf(after, "Black")).not.toContain("f2");
   expect(squaresOf(after, "Black")).not.toContain("f4");
});

test("Jumped Piece Not Jumped Again", () => {
   const pos = position("White", ["WK", "c3"], ["B", "d4"], ["B", "h8"]);
   expect(legalMoves(pos)).toEqual(["c3xe5"]);
   const after = applyMove(pos, "c3xe5");
   expect(after.colorToMove).toBe("Black");
   expect(squaresOf(after, "Black")).not.toContain("d4");
   expect(squaresOf(after, "White")).toContain("e5");
   expect(squaresOf(after, "White")).not.toContain("c3");
});

test("Promotion at the End of a Step", () => {
   const pos = position("White", ["W", "c7"], ["B", "a3"]);
   const after = applyMove(pos, "c7-d8");
   expect(after.pieces).toContainEqual({ square: "d8", color: "White", kind: "King" });
});

test("Promotion Ends a Capture", () => {
   const pos = position("White", ["W", "b6"], ["B", "c7"], ["B", "e7"], ["B", "a3"]);
   expect(legalMoves(pos)).toEqual(["b6xd8"]);
   const after = applyMove(pos, "b6xd8");
   expect(after.pieces).toContainEqual({ square: "d8", color: "White", kind: "King" });
   expect(squaresOf(after, "Black")).not.toContain("c7");
   expect(squaresOf(after, "Black")).toContain("e7");
   expect(after.colorToMove).toBe("Black");
});

test("No Legal Move Loses", () => {
   const pos = position("Black", ["W", "a1"], ["B", "b2"], ["B", "c3"], ["B", "h8"]);
   const after = applyMove(pos, "h8-g7");
   expect(result(after)).toBe("BlackWins");
});

test("Malformed and illegal Paths", () => {
   const initial = createInitialPosition();
   expect(isLegalMove(initial, "", "Black")).toBe(false);
   expect(isLegalMove(initial, "f6 g5", "Black")).toBe(false);
   expect(isLegalMove(initial, "f6-g5", "White")).toBe(false);
   expect(isLegalMove(initial, "e1xg3", "Black")).toBe(false);
   expect(applyMove(initial, "f6-g5x")).toEqual(initial);
   expect(applyMove(initial, "zz")).toEqual(initial);
});

test("No Captures and no Result yet", () => {
   const initial = createInitialPosition();
   expect(capturingPieces(initial)).toEqual([]);
   expect(result(initial)).toBeNull();
});

test("The Variant Stamps the Position", () => {
   expect(createInitialPosition().variant).toBe("English");
   expect(createInitialPosition("Russian").variant).toBe("Russian");
   expect(createInitialPosition("Nonsense").variant).toBe("English");
   const after = applyMove(createInitialPosition("Russian"), "f6-g5");
   expect(after.variant).toBe("Russian");
   expect(after.colorToMove).toBe("White");
});

test("A Russian Man Steps Forward Only", () => {
   const pos = russianPosition("White", ["W", "d4"]);
   expect(sorted(legalMoves(pos))).toEqual(["d4-c5", "d4-e5"]);
   const blackPos = russianPosition("Black", ["B", "d5"]);
   expect(sorted(legalMoves(blackPos))).toEqual(["d5-c4", "d5-e4"]);
});

test("A Russian Man Captures in All Four Directions", () => {
   const pos = russianPosition("White", ["W", "d4"], ["B", "c5"], ["B", "c3"]);
   expect(sorted(legalMoves(pos))).toEqual(["d4xb2", "d4xb6"]);
   const blackPos = russianPosition("Black", ["B", "d5"], ["W", "c6"], ["W", "c4"]);
   expect(sorted(legalMoves(blackPos))).toEqual(["d5xb3", "d5xb7"]);
});

test("A Russian Man lands behind each capture and continues to the last one", () => {
   const pos = russianPosition("White", ["W", "d4"], ["B", "e3"], ["B", "g3"]);
   expect(legalMoves(pos)).toEqual(["d4xf2xh4"]);
   const after = applyMove(pos, "d4xf2xh4");
   expect(after.pieces).toEqual([{ square: "h4", color: "White", kind: "Man" }]);
   expect(after.colorToMove).toBe("Black");
});

test("A Russian King Slides Along the Diagonals", () => {
   const pos = russianPosition("White", ["WK", "e4"]);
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
   const pos = russianPosition("White", ["WK", "e4"], ["B", "d5"], ["B", "c6"]);
   expect(sorted(legalMoves(pos))).toEqual(["e4xa8", "e4xb7"]);
   const after = applyMove(pos, "e4xb7");
   expect(after.pieces).toEqual([{ square: "b7", color: "White", kind: "King" }]);
});

test("A Friendly Piece Blocks the King Run", () => {
   const pos = russianPosition("White", ["WK", "e4"], ["W", "d5"], ["B", "c6"]);
   /*  the King cannot leap over its own Man -- were the run open, its
      two-Piece Capture would win the maximal-Capture filter  */
   expect(sorted(legalMoves(pos))).toEqual(["d5xb7"]);
});

test("The Russian Maximal Capture Wins", () => {
   const pos = russianPosition("White", ["W", "c3"], ["B", "b4"], ["B", "d4"], ["B", "b6"]);
   expect(sorted(legalMoves(pos))).toEqual(["c3xa5xc7"]);
});

test("A Russian Man Promoted inside a Capture goes on as a King", () => {
   const pos = russianPosition("White", ["W", "b6"], ["B", "c7"], ["B", "e7"]);
   /*  the promoted King leaps e7 and may land on any free Square behind
      the jumped Piece  */
   expect(sorted(legalMoves(pos))).toEqual(["b6xd8xf6", "b6xd8xg5", "b6xd8xh4"]);
   const after = applyMove(pos, "b6xd8xf6");
   expect(after.pieces).toEqual([{ square: "f6", color: "White", kind: "King" }]);
   /*  the English variant ends the Capture at the promotion instead  */
   const english = position("White", ["W", "b6"], ["B", "c7"], ["B", "e7"]);
   expect(sorted(legalMoves(english))).toEqual(["b6xd8"]);
});
