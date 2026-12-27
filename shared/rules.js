/*  The checkers Rule Engine over the Position and Move shapes of the
    Data Model: pure domain logic without DOM, storage, or network, so
    the same file runs in the browser and in the Cloudflare Worker
    ([[DECISION:shared-rule-engine]]).  The engine plays the English
    draughts, or -- when the Position stamps `variant: "Russian"` -- the
    Russian draughts; an absent variant reads as the English one.  */

import { isDark, toFileRank, toSquare } from "./squares.js";

/*  The initial Position of a new Game: a man per Color on the dark
    Squares of ranks 1-3 (White) resp. 6-8 (Black), Black to move, in the
    given variant.  */
export function createInitialPosition(variant = "English") {
  const pieces = [];
  for (const rank of [1, 2, 3, 6, 7, 8]) {
    for (let file = 1; file <= 8; file++) {
      if (!isDark(file, rank)) continue;
      const color = rank < 4 ? "White" : "Black";
      pieces.push({ square: toSquare(file, rank), color, kind: "Man" });
    }
  }
  return {
    colorToMove: "Black",
    pieces,
    variant: variant === "Russian" ? "Russian" : "English",
  };
}

/*  The four diagonal directions.  */
const ALL_DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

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

/*  The Jumps of the Russian variant: a Man jumps forward only over an
    adjacent opposing Piece, a King flies -- it slides over the free
    Squares up to a whole run of uncaptured opposing Pieces, jumps the
    entire run at once, and lands on any free Square behind the run that
    it has not visited yet.  */
function russianJumps(board, piece, square, jumped, visited) {
  const { file, rank } = toFileRank(square);
  const jumps = [];
  if (piece.kind === "Man") {
    const forward = piece.color === "White" ? 1 : -1;
    for (const df of [-1, 1]) {
      const landFile = file + 2 * df;
      const landRank = rank + 2 * forward;
      if (landFile < 1 || landFile > 8 || landRank < 1 || landRank > 8) continue;
      const over = toSquare(file + df, rank + forward);
      const target = toSquare(landFile, landRank);
      const victim = board.get(over);
      if (!victim || victim.color === piece.color || jumped.has(over)) continue;
      if (board.has(target)) continue;
      jumps.push({ over: [over], target });
    }
    return jumps;
  }
  for (const [df, dr] of ALL_DIAGONALS) {
    /*  slide over the free Squares up to the first Piece  */
    let scanFile = file + df;
    let scanRank = rank + dr;
    while (
      scanFile >= 1 && scanFile <= 8 && scanRank >= 1 && scanRank <= 8 &&
      !board.has(toSquare(scanFile, scanRank))
    ) {
      scanFile += df;
      scanRank += dr;
    }
    if (scanFile < 1 || scanFile > 8 || scanRank < 1 || scanRank > 8) continue;
    const first = toSquare(scanFile, scanRank);
    /*  a friendly or already jumped Piece blocks the run  */
    if (board.get(first).color === piece.color || jumped.has(first)) continue;
    /*  collect the whole run of uncaptured opposing Pieces  */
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
    /*  land on any free, not yet visited Square behind the run  */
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

/*  Collects the Captures of the Piece at the given Square: a Capture
    runs on while a further Jump is possible, jumps each Piece once,
    keeps the jumped Pieces as blockers, and ends when a Man reaches the
    back rank -- in the Russian variant the promoted Man instead goes on
    capturing as a King, and the Move carries the `promoted` flag.  */
function captureMoves(board, piece, square, jumped, visited, moves, russian, promoted = false) {
  const jumps = russian
    ? russianJumps(board, piece, square, jumped, visited)
    : jumpsFrom(board, piece, square, jumped);
  if (jumps.length === 0 && jumped.size > 0) {
    moves.push({ path: visited.join("x"), square, jumped: [...jumped], promoted });
    return;
  }
  for (const { over, target } of jumps) {
    const nextJumped = new Set(jumped);
    for (const square of Array.isArray(over) ? over : [over]) nextJumped.add(square);
    const nextVisited = [...visited, target];
    if (piece.kind === "Man" && toFileRank(target).rank === backRank(piece.color)) {
      if (russian) {
        /*  a Man promoted inside a Capture goes on capturing as a King  */
        captureMoves(
          board, { ...piece, kind: "King" }, target, nextJumped, nextVisited, moves, russian, true,
        );
        continue;
      }
      moves.push({ path: nextVisited.join("x"), square: target, jumped: [...nextJumped] });
      continue;
    }
    captureMoves(board, piece, target, nextJumped, nextVisited, moves, russian, promoted);
  }
}

/*  Collects the Steps of the Piece at the given Square: one Square in
    the allowed directions, while a Russian King slides on over the free
    Squares of the whole diagonal.  */
function stepMoves(board, piece, square, moves, russian) {
  const { file, rank } = toFileRank(square);
  const king = piece.kind === "King";
  const dirs = king || russian ? ALL_DIAGONALS : deltas(piece.color, "Man");
  const slide = russian && king;
  for (const [df, dr] of dirs) {
    let targetFile = file + df;
    let targetRank = rank + dr;
    while (targetFile >= 1 && targetFile <= 8 && targetRank >= 1 && targetRank <= 8) {
      const target = toSquare(targetFile, targetRank);
      if (board.has(target)) break;
      moves.push({ path: `${square}-${target}`, square: target, jumped: [] });
      if (!slide) break;
      targetFile += df;
      targetRank += dr;
    }
  }
}

/*  All legal Moves of the Color to move: every maximal Capture when any
    exists (a Capture is mandatory and must run to its end; in the
    Russian variant only the Capture sequence taking the most Pieces),
    else every Step.  */
function movesOf(position) {
  const russian = position.variant === "Russian";
  const board = new Map(position.pieces.map((piece) => [piece.square, piece]));
  const steps = [];
  let captures = [];
  for (const piece of position.pieces) {
    if (piece.color !== position.colorToMove) continue;
    const rest = new Map(board);
    rest.delete(piece.square);
    stepMoves(rest, piece, piece.square, steps, russian);
    captureMoves(rest, piece, piece.square, new Set(), [piece.square], captures, russian);
  }
  if (russian && captures.length > 0) {
    const max = Math.max(...captures.map((move) => move.jumped.length));
    captures = captures.filter((move) => move.jumped.length === max);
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
    back rank (or inside a Russian Capture, where the Move carries the
    `promoted` flag); an illegal or malformed Path leaves the Position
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
      const promoted =
        move.promoted === true ||
        (piece.kind === "Man" && toFileRank(move.square).rank === backRank(piece.color));
      pieces.push({ square: move.square, color: piece.color, kind: promoted ? "King" : piece.kind });
      continue;
    }
    pieces.push(piece);
  }
  const next = {
    colorToMove: position.colorToMove === "White" ? "Black" : "White",
    pieces,
  };
  if (position.variant) next.variant = position.variant;
  return next;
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