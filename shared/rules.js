/*  The common checkers Rule Engine over the Position and Move shapes of
    the Data Model: pure domain logic without DOM, storage, or network,
    so the same file runs in the browser and in the Cloudflare Worker
    ([[DECISION:shared-rule-engine]]).  */

import { isDark, toFileRank, toSquare } from "./squares.js";
import { Color, GameResult, GameVariant } from "./constants/states.js";
import { englishRules } from "./rules/english.js";
import { russianRules } from "./rules/russian.js";

/*  The back rank a Man of the given Color promotes on.  */
function backRank(color) {
   return color === Color.WHITE ? 8 : 1;
}

/*  The initial Position of a new Game: a Man per Color on the dark
    Squares of ranks 1-3 (White) resp. 6-8 (Black), Black to move, in the
    given variant.  */
function createInitialPosition(variant) {
   const pieces = [];
   for (const rank of [1, 2, 3, 6, 7, 8]) {
      for (let file = 1; file <= 8; file++) {
         if (!isDark(file, rank)) continue;
         const color = rank < 4 ? Color.WHITE : Color.BLACK;
         pieces.push({ square: toSquare(file, rank), color, kind: "Man" });
      }
   }
   return {
      colorToMove: Color.BLACK,
      pieces,
      variant,
   };
}

/*  The Jumps of the Piece at the given Square: the Capture continues
    through the selected variant's rule policy until no further Jump is
    possible.  */
function captureMoves(board, piece, square, jumped, visited, moves, rules, promoted = false) {
   const jumps = rules.jumpsFrom(board, piece, square, jumped, visited);
   if (jumps.length === 0 && jumped.size > 0) {
      moves.push({ path: visited.join("x"), square, jumped: [...jumped], promoted });
      return;
   }
   for (const { over, target } of jumps) {
      const nextJumped = new Set(jumped);
      for (const captured of Array.isArray(over) ? over : [over]) nextJumped.add(captured);
      const nextVisited = [...visited, target];
      if (piece.kind === "Man" && toFileRank(target).rank === backRank(piece.color)) {
         if (rules.promoteDuringCapture) {
            captureMoves(board, { ...piece, kind: "King" }, target, nextJumped, nextVisited, moves, rules, true);
         } else {
            moves.push({ path: nextVisited.join("x"), square: target, jumped: [...nextJumped] });
         }
         continue;
      }
      captureMoves(board, piece, target, nextJumped, nextVisited, moves, rules, promoted);
   }
}

/*  Collects the Steps of the Piece at the given Square according to the
    selected variant's movement directions and sliding rules.  */
function stepMoves(board, piece, square, moves, rules) {
   const { file, rank } = toFileRank(square);
   for (const [df, dr] of rules.stepDirections(piece)) {
      let targetFile = file + df;
      let targetRank = rank + dr;
      while (targetFile >= 1 && targetFile <= 8 && targetRank >= 1 && targetRank <= 8) {
         const target = toSquare(targetFile, targetRank);
         if (board.has(target)) break;
         moves.push({ path: `${square}-${target}`, square: target, jumped: [] });
         if (!rules.slides(piece)) break;
         targetFile += df;
         targetRank += dr;
      }
   }
}

/*  All legal Moves of the Color to move: every maximal Capture when any
    exists, else every Step.  */
function movesOf(position, rules) {
   const board = new Map(position.pieces.map((piece) => [piece.square, piece]));
   const steps = [];
   let captures = [];
   for (const piece of position.pieces) {
      if (piece.color !== position.colorToMove) continue;
      const rest = new Map(board);
      rest.delete(piece.square);
      stepMoves(rest, piece, piece.square, steps, rules);
      captureMoves(rest, piece, piece.square, new Set(), [piece.square], captures, rules);
   }
   if (rules.maximalCapture && captures.length > 0) {
      const max = Math.max(...captures.map((move) => move.jumped.length));
      captures = captures.filter((move) => move.jumped.length === max);
   }
   return captures.length > 0 ? captures : steps;
}

function createRuleSet(rules) {
   return {
      createInitialPosition: () => createInitialPosition(rules.variant),
      legalMoves: (position) => movesOf(position, rules).map((move) => move.path),
      isLegalMove: (position, path, color) =>
         color === position.colorToMove && movesOf(position, rules).some((move) => move.path === path),
      applyMove: (position, path) => {
         const move = movesOf(position, rules).find((candidate) => candidate.path === path);
         if (!move) return position;
         const start = path.slice(0, path.search(/[-x]/));
         const jumped = new Set(move.jumped);
         const pieces = [];
         for (const piece of position.pieces) {
            if (jumped.has(piece.square)) continue;
            if (piece.square === start) {
               const promoted =
                  move.promoted === true ||
                  (piece.kind === "Man" && toFileRank(move.square).rank === backRank(piece.color));
               pieces.push({ square: move.square, color: piece.color, kind: promoted ? "King" : piece.kind });
               continue;
            }
            pieces.push(piece);
         }
         const next = {
            colorToMove: position.colorToMove === Color.WHITE ? Color.BLACK : Color.WHITE,
            pieces,
         };
         if (position.variant) next.variant = position.variant;
         return next;
      },
      capturingPieces: (position) => {
         const starts = new Set();
         for (const move of movesOf(position, rules)) {
            const cut = move.path.indexOf("x");
            if (cut >= 0) starts.add(move.path.slice(0, cut));
         }
         return [...starts];
      },
      result: (position) => {
         if (movesOf(position, rules).length > 0) return null;
         return position.colorToMove === Color.WHITE ? GameResult.BLACK_WINS : GameResult.WHITE_WINS;
      },
   };
}

const englishRuleSet = createRuleSet(englishRules);
const russianRuleSet = createRuleSet(russianRules);

/*  The rule operations for a variant; unknown variants use English
    checkers, matching the initial Position behavior.  */
export function rulesFor(variant = GameVariant.ENGLISH) {
   return variant === GameVariant.RUSSIAN ? russianRuleSet : englishRuleSet;
}
