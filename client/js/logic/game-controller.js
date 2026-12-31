/*  The Game Controller: owns the state of the current Game -- status,
    Position, Moves, and the pending Draw Offer -- and applies Moves,
    Draw Offers, and Resignations through the Rule Engine, emits
    change events, and resumes saved Games, so rendering and transport
    stay independent of the game state ([[FV.game-controller]]).  */

import { EVENTS } from "../constants/events.js";
import { Color, GameMode, GameResult, GameStatus, GameVariant } from "../constants/states.js";
import { rulesFor } from "../../../shared/rules.js";
import { createEmitter } from "../utils/emitter.js";
import { createStateMachine } from "../utils/state-machine.js";

export function createGameController({ mode = GameMode.LOCAL, position = null } = {}) {
   const { on, emit } = createEmitter();
   const statusMachine = createStateMachine(position ? GameStatus.IN_PROGRESS : GameStatus.CREATED);

   let game = {
      mode,
      result: null,
      drawOfferedBy: null,
      position,
      moves: [],
      selected: null,
      pending: null,
   };

   for (const fromState of Object.values(GameStatus)) {
      statusMachine.registerTransition({
         fromState,
         toState: GameStatus.IN_PROGRESS,
         handler: ({ detail }) => {
            if (fromState === GameStatus.IN_PROGRESS) {
               emit(EVENTS.ABANDON, state());
            }
            game = {
               mode,
               result: null,
               drawOfferedBy: null,
               position: rulesFor(detail.variant).createInitialPosition(),
               moves: [],
               selected: null,
               pending: null,
            };
            emit(EVENTS.CHANGE);
         },
         condition: ({ detail }) => detail?.operation === "new-game",
      });
   }
   statusMachine.registerTransition({
      fromState: GameStatus.IN_PROGRESS,
      toState: GameStatus.IN_PROGRESS,
      handler: ({ detail }) => {
         game.position = detail.position;
         game.moves.push(detail.path);
         game.selected = null;
         game.pending = null;
         emit(EVENTS.CHANGE);
      },
      condition: ({ detail }) => detail?.operation === "move",
   });
   statusMachine.registerTransition({
      fromState: GameStatus.IN_PROGRESS,
      toState: GameStatus.FINISHED,
      handler: ({ detail }) => {
         game.position = detail.position;
         game.moves.push(detail.path);
         game.selected = null;
         game.pending = null;
         game.result = detail.result;
         emit(EVENTS.CHANGE);
      },
      condition: ({ detail }) => detail?.operation === "winning-move",
   });
   statusMachine.registerTransition({
      fromState: GameStatus.IN_PROGRESS,
      toState: GameStatus.IN_PROGRESS,
      handler: ({ detail }) => {
         game.pending = detail.pending;
         emit(EVENTS.CHANGE);
      },
      condition: ({ detail }) => detail?.operation === "continue-capture",
   });
   statusMachine.registerTransition({
      fromState: GameStatus.IN_PROGRESS,
      toState: GameStatus.DRAW_OFFERED,
      handler: () => {
         game.drawOfferedBy = game.position.colorToMove;
         game.selected = null;
         emit(EVENTS.CHANGE);
      },
   });
   statusMachine.registerTransition({
      fromState: GameStatus.DRAW_OFFERED,
      toState: GameStatus.FINISHED,
      handler: () => {
         game.drawOfferedBy = null;
         game.result = GameResult.DRAW;
         emit(EVENTS.CHANGE);
      },
   });
   statusMachine.registerTransition({
      fromState: GameStatus.DRAW_OFFERED,
      toState: GameStatus.IN_PROGRESS,
      handler: () => {
         game.drawOfferedBy = null;
         emit(EVENTS.CHANGE);
      },
   });
   statusMachine.registerTransition({
      fromState: GameStatus.IN_PROGRESS,
      toState: GameStatus.FINISHED,
      handler: () => {
         game.result = game.position.colorToMove === Color.WHITE ? GameResult.BLACK_WINS : GameResult.WHITE_WINS;
         emit(EVENTS.CHANGE);
      },
      condition: ({ detail }) => detail?.operation === "resign",
   });

   /*  The legal Move Paths of the selected Piece, or the continuations
      of the pending multi-jump Capture.  */
   function targetPaths() {
      if (!game.position) {
         return [];
      }
      const paths = rulesFor(game.position.variant).legalMoves(game.position);
      if (game.pending) {
         return paths.filter((path) => path.startsWith(game.pending.path + "x"));
      }
      if (!game.selected) {
         return [];
      }
      return paths.filter((path) => {
         const cut = path.search(/[-x]/);
         return cut > 0 && path.slice(0, cut) === game.selected;
      });
   }

   function state() {
      return {
         mode: game.mode,
         status: statusMachine.currentState,
         result: game.result,
         drawOfferedBy: game.drawOfferedBy,
         position: game.position,
         moves: [...game.moves],
         selected: game.selected,
         pending: game.pending,
         targets: targetPaths(),
         capturing:
            statusMachine.currentState === GameStatus.IN_PROGRESS
               ? rulesFor(game.position.variant).capturingPieces(game.position)
               : [],
      };
   }

   /*  Sets up the initial Position for a new Local Game in the given
      variant, abandoning an unfinished one first.  */
   function newGame(variant = GameVariant.ENGLISH) {
      statusMachine.transition(statusMachine.currentState, GameStatus.IN_PROGRESS, {
         variant,
         operation: "new-game",
      });
   }

   /*  Selects the Piece of the Color to move at the given Square, or
      clears the selection; a pending Capture must run to its end.  */
   function select(square) {
      if (statusMachine.currentState !== GameStatus.IN_PROGRESS || game.pending) {
         return;
      }
      const piece = game.position.pieces.find((candidate) => candidate.square === square);
      game.selected = piece && piece.color === game.position.colorToMove ? square : null;
      emit(EVENTS.CHANGE);
   }

   /*  Performs the Move with the given Path: a legal Path is applied and
      the turn passed, a strict prefix of a legal Capture keeps the
      multi-jump Capture pending, and any other Path is rejected with the
      Position unchanged.  */
   function move(path) {
      if (statusMachine.currentState !== GameStatus.IN_PROGRESS) {
         return;
      }
      const rules = rulesFor(game.position.variant);
      if (rules.isLegalMove(game.position, path, game.position.colorToMove)) {
         const nextPosition = rules.applyMove(game.position, path);
         const result = rules.result(nextPosition);
         const nextState = result ? GameStatus.FINISHED : GameStatus.IN_PROGRESS;
         statusMachine.transition(GameStatus.IN_PROGRESS, nextState, {
            operation: result ? "winning-move" : "move",
            path,
            position: nextPosition,
            result,
         });
      } else if (
         path.includes("x") &&
         rules.legalMoves(game.position).some((legal) => legal.startsWith(path + "x"))
      ) {
         const cut = path.search(/[-x]/);
         const pending = { path, square: path.slice(cut + 1) };
         statusMachine.transition(GameStatus.IN_PROGRESS, GameStatus.IN_PROGRESS, {
            operation: "continue-capture",
            pending,
         });
      }
   }

   /*  Records the Draw Offer of the Color to move.  */
   function offerDraw() {
      if (statusMachine.currentState !== GameStatus.IN_PROGRESS) {
         return;
      }
      statusMachine.transition(GameStatus.IN_PROGRESS, GameStatus.DRAW_OFFERED);
   }

   /*  Answers the pending Draw Offer: accepting ends the Game as a draw,
      declining returns it to the Color to move.  */
   function answerDraw(accept) {
      if (statusMachine.currentState !== GameStatus.DRAW_OFFERED) {
         return;
      }
      const nextState = accept ? GameStatus.FINISHED : GameStatus.IN_PROGRESS;
      statusMachine.transition(GameStatus.DRAW_OFFERED, nextState);
   }

   /*  Ends the Game as a win for the opponent of the Color to move.  */
   function resign() {
      if (statusMachine.currentState !== GameStatus.IN_PROGRESS) {
         return;
      }
      statusMachine.transition(GameStatus.IN_PROGRESS, GameStatus.FINISHED, { operation: "resign" });
   }

   /*  Injects a saved Game -- the { position, moves, status, result }
      snapshot of the Local Persistence -- into a fresh Game, deriving
      the Draw Offerer of a DrawOffered Game from the Color to move.  */
   function resume(saved) {
      game = {
         mode,
         result: saved.result,
         drawOfferedBy: saved.status === GameStatus.DRAW_OFFERED ? saved.position.colorToMove : null,
         position: saved.position,
         moves: [...saved.moves],
         selected: null,
         pending: null,
      };
      statusMachine.restore(saved.status);
      emit(EVENTS.CHANGE);
   }

   return { newGame, select, move, offerDraw, answerDraw, resign, resume, state, on };
}
