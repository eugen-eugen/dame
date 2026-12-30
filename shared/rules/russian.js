import { toFileRank, toSquare } from "../squares.js";
import { Color, GameVariant } from "../constants/states.js";

const DIAGONALS = [
   [-1, -1],
   [-1, 1],
   [1, -1],
   [1, 1],
];

function jumpsFrom(board, piece, square, jumped, visited) {
   const { file, rank } = toFileRank(square);
   const jumps = [];
   if (piece.kind === "Man") {
      for (const [df, dr] of DIAGONALS) {
         const landFile = file + 2 * df;
         const landRank = rank + 2 * dr;
         if (landFile < 1 || landFile > 8 || landRank < 1 || landRank > 8) continue;
         const over = toSquare(file + df, rank + dr);
         const target = toSquare(landFile, landRank);
         const victim = board.get(over);
         if (!victim || victim.color === piece.color || jumped.has(over)) continue;
         if (board.has(target)) continue;
         jumps.push({ over: [over], target });
      }
      return jumps;
   }
   for (const [df, dr] of DIAGONALS) {
      let scanFile = file + df;
      let scanRank = rank + dr;
      while (
         scanFile >= 1 &&
         scanFile <= 8 &&
         scanRank >= 1 &&
         scanRank <= 8 &&
         !board.has(toSquare(scanFile, scanRank))
      ) {
         scanFile += df;
         scanRank += dr;
      }
      if (scanFile < 1 || scanFile > 8 || scanRank < 1 || scanRank > 8) continue;
      const first = toSquare(scanFile, scanRank);
      if (board.get(first).color === piece.color || jumped.has(first)) continue;
      const run = [first];
      let runFile = scanFile + df;
      let runRank = scanRank + dr;
      while (runFile >= 1 && runFile <= 8 && runRank >= 1 && runRank <= 8) {
         const ahead = toSquare(runFile, runRank);
         const occupant = board.get(ahead);
         if (!occupant || occupant.color === piece.color || jumped.has(ahead)) break;
         run.push(ahead);
         runFile += df;
         runRank += dr;
      }
      let landFile = runFile;
      let landRank = runRank;
      while (landFile >= 1 && landFile <= 8 && landRank >= 1 && landRank <= 8) {
         const target = toSquare(landFile, landRank);
         if (board.has(target)) break;
         if (!visited.includes(target)) jumps.push({ over: run, target });
         landFile += df;
         landRank += dr;
      }
   }
   return jumps;
}

function stepDirections(piece) {
   if (piece.kind === "King") return DIAGONALS;
   const forward = piece.color === Color.WHITE ? 1 : -1;
   return [
      [-1, forward],
      [1, forward],
   ];
}

export const russianRules = {
   variant: GameVariant.RUSSIAN,
   stepDirections,
   slides: (piece) => piece.kind === "King",
   jumpsFrom,
   maximalCapture: true,
   promoteDuringCapture: true,
};
