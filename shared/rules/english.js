import { toFileRank, toSquare } from "../squares.js";
import { Color, GameVariant } from "../constants/states.js";

const DIAGONALS = [
   [-1, -1],
   [-1, 1],
   [1, -1],
   [1, 1],
];

function stepDirections(piece) {
   if (piece.kind === "King") return DIAGONALS;
   const forward = piece.color === Color.WHITE ? 1 : -1;
   return [
      [-1, forward],
      [1, forward],
   ];
}

function jumpsFrom(board, piece, square, jumped) {
   const { file, rank } = toFileRank(square);
   const jumps = [];
   for (const [df, dr] of stepDirections(piece)) {
      const landFile = file + 2 * df;
      const landRank = rank + 2 * dr;
      if (landFile < 1 || landFile > 8 || landRank < 1 || landRank > 8) continue;
      const over = toSquare(file + df, rank + dr);
      const target = toSquare(landFile, landRank);
      const victim = board.get(over);
      if (!victim || victim.color === piece.color || jumped.has(over)) continue;
      if (board.has(target)) continue;
      jumps.push({ over, target });
   }
   return jumps;
}

export const englishRules = {
   variant: GameVariant.ENGLISH,
   stepDirections,
   slides: () => false,
   jumpsFrom,
   maximalCapture: false,
   promoteDuringCapture: false,
};
