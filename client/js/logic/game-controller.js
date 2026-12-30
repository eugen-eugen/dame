/*  The Game Controller: owns the state of the current Game -- status,
    Position, Moves, and the pending Draw Offer -- and applies Moves,
    Draw Offers, and Resignations through the Rule Engine, emits
    change events, and resumes saved Games, so rendering and transport
    stay independent of the game state ([[FV.game-controller]]).  */

import { EVENTS } from "../constants/events.js";
import { Color, GameMode, GameResult, GameStatus, GameVariant } from "../constants/states.js";
import { rulesFor } from "../../../shared/rules.js";
import { createEmitter } from "../utils/emitter.js";

export function createGameController({ mode = GameMode.LOCAL, position = null } = {}) {
   const { on, emit } = createEmitter();

   let game = {
      mode,
      status: position ? GameStatus.IN_PROGRESS : GameStatus.CREATED,
      result: null,
      drawOfferedBy: null,
      position,
      moves: [],
      selected: null,
      pending: null,
   };

   /*  The legal Move Paths of the selected Piece, or the continuations
      of the pending multi-jump Capture.  */
   function targetPaths() {
      if (!game.position) return [];
      const paths = rulesFor(game.position.variant).legalMoves(game.position);
      if (game.pending) return paths.filter((path) => path.startsWith(game.pending.path + "x"));
      if (!game.selected) return [];
      return paths.filter((path) => {
         const cut = path.search(/[-x]/);
         return cut > 0 && path.slice(0, cut) === game.selected;
      });
   }

   function state() {
      return {
         mode: game.mode,
         status: game.status,
         result: game.result,
         drawOfferedBy: game.drawOfferedBy,
         position: game.position,
         moves: [...game.moves],
         selected: game.selected,
         pending: game.pending,
         targets: targetPaths(),
         capturing:
            game.status === GameStatus.IN_PROGRESS
               ? rulesFor(game.position.variant).capturingPieces(game.position)
               : [],
      };
   }

   /*  Sets up the initial Position for a new Local Game in the given
      variant, abandoning an unfinished one first.  */
   function newGame(variant = GameVariant.ENGLISH) {
      if (game.status === GameStatus.IN_PROGRESS) emit(EVENTS.ABANDON, state());
      game = {
         mode,
         status: GameStatus.IN_PROGRESS,
         result: null,
         drawOfferedBy: null,
         position: rulesFor(variant).createInitialPosition(),
         moves: [],
         selected: null,
         pending: null,
      };
      emit(EVENTS.CHANGE);
   }

   /*  Selects the Piece of the Color to move at the given Square, or
      clears the selection; a pending Capture must run to its end.  */
   function select(square) {
      if (game.status !== GameStatus.IN_PROGRESS || game.pending) return;
      const piece = game.position.pieces.find((candidate) => candidate.square === square);
      game.selected = piece && piece.color === game.position.colorToMove ? square : null;
      emit(EVENTS.CHANGE);
   }

   /*  Performs the Move with the given Path: a legal Path is applied and
      the turn passed, a strict prefix of a legal Capture keeps the
      multi-jump Capture pending, and any other Path is rejected with the
      Position unchanged.  */
   function move(path) {
      if (game.status !== GameStatus.IN_PROGRESS) return;
      const rules = rulesFor(game.position.variant);
      if (rules.isLegalMove(game.position, path, game.position.colorToMove)) {
         game.position = rules.applyMove(game.position, path);
         game.moves.push(path);
         game.selected = null;
         game.pending = null;
         const winner = rules.result(game.position);
         if (winner) {
            game.status = GameStatus.FINISHED;
            game.result = winner;
         }
         emit(EVENTS.CHANGE);
      } else if (path.includes("x") && rules.legalMoves(game.position).some((legal) => legal.startsWith(path + "x"))) {
         const cut = path.search(/[-x]/);
         game.pending = { path, square: path.slice(cut + 1) };
         emit(EVENTS.CHANGE);
      }
   }

   /*  Records the Draw Offer of the Color to move.  */
   function offerDraw() {
      if (game.status !== GameStatus.IN_PROGRESS) return;
      game.status = GameStatus.DRAW_OFFERED;
      game.drawOfferedBy = game.position.colorToMove;
      game.selected = null;
      emit(EVENTS.CHANGE);
   }

   /*  Answers the pending Draw Offer: accepting ends the Game as a draw,
      declining returns it to the Color to move.  */
   function answerDraw(accept) {
      if (game.status !== GameStatus.DRAW_OFFERED) return;
      game.drawOfferedBy = null;
      if (accept) {
         game.status = GameStatus.FINISHED;
         game.result = GameResult.DRAW;
      } else {
         game.status = GameStatus.IN_PROGRESS;
      }
      emit(EVENTS.CHANGE);
   }

   /*  Ends the Game as a win for the opponent of the Color to move.  */
   function resign() {
      if (game.status !== GameStatus.IN_PROGRESS) return;
      game.status = GameStatus.FINISHED;
      game.result = game.position.colorToMove === Color.WHITE ? GameResult.BLACK_WINS : GameResult.WHITE_WINS;
      emit(EVENTS.CHANGE);
   }

   /*  Injects a saved Game -- the { position, moves, status, result }
      snapshot of the Local Persistence -- into a fresh Game, deriving
      the Draw Offerer of a DrawOffered Game from the Color to move.  */
   function resume(saved) {
      game = {
         mode,
         status: saved.status,
         result: saved.result,
         drawOfferedBy: saved.status === GameStatus.DRAW_OFFERED ? saved.position.colorToMove : null,
         position: saved.position,
         moves: [...saved.moves],
         selected: null,
         pending: null,
      };
      emit(EVENTS.CHANGE);
   }

   return { newGame, select, move, offerDraw, answerDraw, resign, resume, state, on };
}
