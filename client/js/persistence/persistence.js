/*  The Local Persistence: stores the current Local Game as a JSON
    snapshot after every Move of an unfinished Game, loads it on start,
    and removes it when the Game finishes or is abandoned -- the only
    module accessing localStorage for Games. An Online Game is never
    stored: the Room is its only source ([[FV.local-persistence]]).  */

import { EVENTS } from "../constants/events.js";
import { Color, GameMode, GameStatus } from "../constants/states.js";

const SAVE_KEY = "checkers.save.v1";

/*  The stored fields of a Game: the Position, the Moves leading to it,
    its status, and its Result -- no transient selection state.  */
function snapshot(game) {
   return {
      position: game.position,
      moves: [...game.moves],
      status: game.status,
      result: game.result,
   };
}

/*  True when the parsed value carries a well-formed snapshot, so a
    corrupt or foreign entry is discarded instead of resumed.  */
function isSnapshot(game) {
   return (
      game != null &&
      typeof game === "object" &&
      game.position != null &&
      typeof game.position === "object" &&
      Array.isArray(game.position.pieces) &&
      (game.position.colorToMove === Color.WHITE || game.position.colorToMove === Color.BLACK) &&
      Array.isArray(game.moves) &&
      game.moves.every((path) => typeof path === "string") &&
      (game.status === GameStatus.IN_PROGRESS || game.status === GameStatus.DRAW_OFFERED) &&
      (game.result === null || typeof game.result === "string")
   );
}

/*  Stores the snapshot of the Game, degrading to a console warning
    when the write fails (quota, private mode).  */
export function saveGame(game) {
   try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot(game)));
   } catch {
      console.warn("checkers: the Game could not be saved");
   }
}

/*  The stored Game, or null when none is stored or the stored one is
    malformed -- a malformed entry is discarded with a console warning.  */
export function loadGame() {
   let raw;
   try {
      raw = localStorage.getItem(SAVE_KEY);
   } catch {
      return null;
   }
   if (raw == null) return null;
   try {
      const game = JSON.parse(raw);
      if (!isSnapshot(game)) throw new Error("malformed snapshot");
      return game;
   } catch {
      console.warn("checkers: a malformed saved Game was discarded");
      clearGame();
      return null;
   }
}

/*  Removes the stored Game.  */
export function clearGame() {
   try {
      localStorage.removeItem(SAVE_KEY);
   } catch {
      /*  nothing can be done about a failing removal  */
   }
}

/*  Subscribes the persistence to the Game controller: an unfinished
    Game with at least one Move is saved after every change, a finished
    Game and an abandoned one are removed.  */
export function createPersistence(controller) {
   controller.on(EVENTS.CHANGE, () => {
      const game = controller.state();
      if (game.mode !== GameMode.LOCAL) return;
      if (game.status === GameStatus.FINISHED) clearGame();
      else if (game.moves.length > 0) saveGame(game);
   });
   controller.on(EVENTS.ABANDON, (game) => {
      if (game.mode === GameMode.LOCAL) clearGame();
   });
}
