/*  The checkers Rule Engine over the Position and Move shapes of the
    Data Model: pure domain logic without DOM, storage, or network, so
    the same file runs in the browser and in the Cloudflare Worker
    ([[DECISION:shared-rule-engine]]).  */

import { isDark, toFileRank, toSquare } from "./squares.js";

/*  The initial Position of a new Local Game: a man per Color on the
    dark Squares of ranks 1-3 (White) resp. 6-8 (Black), Black to move.  */
export function createInitialPosition() {
  const pieces = [];
  for (const rank of [1, 2, 3, 6, 7, 8]) {
    for (let file = 1; file <= 8; file++) {
      if (!isDark(file, rank)) continue;
      const color = rank < 4 ? "White" : "Black";
      pieces.push({ square: toSquare(file, rank), color, kind: "Man" });
    }
  }
  return { colorToMove: "Black", pieces };
}

/*  The diagonal deltas a Piece moves along: a Man forward only, a King
    in all four diagonal directions.  */
function deltas(color, kind) {
  const forward = color === "White" ? 1 : -1;
  if (kind === "Man") return [[-1, forward], [1, forward]];
  return [[-1, forward], [1, forward], [-1, -forward], [1, -forward]];
}

/*  The back rank a Man of the given Color promotes on.  */
function backRank(color) {
  return color === "White" ? 8 : 1;
}

/*  The Jumps available to the Piece at the given Square: over each
    adjacent opposing Piece not yet jumped, onto the free Square behind
    it.  */
function jumpsFrom(board, piece, square, jumped) {
  const { file, rank } = toFileRank(square);
  const jumps = [];
  for (const [df, dr] of deltas(piece.color, piece.kind)) {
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

/*  Collects the Captures of the Piece at the given Square: a Capture
    runs on while a further Jump is possible, jumps each Piece once,
    keeps the jumped Pieces as blockers, and ends when a Man reaches the
    back rank.  */
function captureMoves(board, piece, square, jumped, visited, moves) {
  const jumps = jumpsFrom(board, piece, square, jumped);
  if (jumps.length === 0 && jumped.size > 0) {
    moves.push({ path: visited.join("x"), square, jumped: [...jumped] });
    return;
  }
  for (const { over, target } of jumps) {
    const nextJumped = new Set(jumped);
    nextJumped.add(over);
    const nextVisited = [...visited, target];
    if (piece.kind === "Man" && toFileRank(target).rank === backRank(piece.color)) {
      moves.push({ path: nextVisited.join("x"), square: target, jumped: [...nextJumped] });
      continue;
    }
    captureMoves(board, piece, target, nextJumped, nextVisited, moves);
  }
}

/*  Collects the Steps of the Piece at the given Square.  */
function stepMoves(board, piece, square, moves) {
  const { file, rank } = toFileRank(square);
  for (const [df, dr] of deltas(piece.color, piece.kind)) {
    const targetFile = file + df;
    const targetRank = rank + dr;
    if (targetFile < 1 || targetFile > 8 || targetRank < 1 || targetRank > 8) continue;
    const target = toSquare(targetFile, targetRank);
    if (board.has(target)) continue;
    moves.push({ path: `${square}-${target}`, square: target, jumped: [] });
  }
}

/*  All legal Moves of the Color to move: every maximal Capture when any
    exists (a Capture is mandatory and must run to its end), else every
    Step.  */
function movesOf(position) {
  const board = new Map(position.pieces.map((piece) => [piece.square, piece]));
  const steps = [];
  const captures = [];
  for (const piece of position.pieces) {
    if (piece.color !== position.colorToMove) continue;
    const rest = new Map(board);
    rest.delete(piece.square);
    stepMoves(rest, piece, piece.square, steps);
    captureMoves(rest, piece, piece.square, new Set(), [piece.square], captures);
  }
  return captures.length > 0 ? captures : steps;
}

/*  The legal Moves of the Color to move, as Paths.  */
export function legalMoves(position) {
  return movesOf(position).map((move) => move.path);
}

/*  True when the given Path is a legal Move of the given Color: the
    Color must be the one to move, and the Path must be one of the
    generated legal Moves.  */
export function isLegalMove(position, path, color) {
  if (color !== position.colorToMove) return false;
  return movesOf(position).some((move) => move.path === path);
}

/*  Applies the Move with the given Path to the Position, returning a
    new Position with the jumped Pieces removed and a Man promoted on the
    back rank; an illegal or malformed Path leaves the Position
    unchanged.  */
export function applyMove(position, path) {
  const move = movesOf(position).find((candidate) => candidate.path === path);
  if (!move) return position;
  const start = path.slice(0, path.search(/[-x]/));
  const jumped = new Set(move.jumped);
  const pieces = [];
  for (const piece of position.pieces) {
    if (jumped.has(piece.square)) continue;
    if (piece.square === start) {
      const promoted = piece.kind === "Man" && toFileRank(move.square).rank === backRank(piece.color);
      pieces.push({ square: move.square, color: piece.color, kind: promoted ? "King" : piece.kind });
      continue;
    }
    pieces.push(piece);
  }
  const colorToMove = position.colorToMove === "White" ? "Black" : "White";
  return { colorToMove, pieces };
}

/*  The start Squares of the Pieces obliged to capture, empty when no
    Capture exists.  */
export function capturingPieces(position) {
  const starts = new Set();
  for (const move of movesOf(position)) {
    const cut = move.path.indexOf("x");
    if (cut >= 0) starts.add(move.path.slice(0, cut));
  }
  return [...starts];
}

/*  The Result of the Position: the winning Color when the Color to move
    has no legal Move, else null.  */
export function result(position) {
  if (legalMoves(position).length > 0) return null;
  return position.colorToMove === "White" ? "BlackWins" : "WhiteWins";
}