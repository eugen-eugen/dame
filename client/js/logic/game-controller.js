/*  The Game Controller: owns the state of the current Game -- status,
    Position, Moves, and the pending Draw Offer -- and applies Moves,
    Draw Offers, and Resignations through the Rule Engine, emits
    change events, and resumes saved Games, so rendering and transport
    stay independent of the game state ([[FV.game-controller]]).  */

import { EVENTS } from "../constants/events.js";
import { Color, GameMode, GameResult, GameStatus, GameVariant } from "../constants/states.js";
import { rulesFor } from "../../../shared/rules.js";
import { createEmitter } from "../utils/emitter.js";
import { action, createMachine, interpret, state as robotState, transition } from "robot3";

export function createGameController({ mode = GameMode.LOCAL, position = null } = {}) {
   const { on, emit } = createEmitter();
   let statusService;

   let game = {
      mode,
      result: null,
      drawOfferedBy: null,
      position,
      moves: [],
      selected: null,
      pending: null,
   };

   function startNewGame(event) {
      if (statusService.machine.current === GameStatus.IN_PROGRESS) {
         emit(EVENTS.ABANDON, state());
      }
      game = {
         mode,
         result: null,
         drawOfferedBy: null,
         position: rulesFor(event.variant).createInitialPosition(),
         moves: [],
         selected: null,
         pending: null,
      };
   }

   const gameStates = {
      [GameStatus.CREATED]: robotState(
         transition("new-game", GameStatus.IN_PROGRESS, action((_context, event) => startNewGame(event))),
      ),
      [GameStatus.IN_PROGRESS]: robotState(
         transition("new-game", GameStatus.IN_PROGRESS, action((_context, event) => startNewGame(event))),
         transition(
            "move",
            GameStatus.IN_PROGRESS,
            action((_context, event) => {
               game.position = event.position;
               game.moves.push(event.path);
               game.selected = null;
               game.pending = null;
            }),
         ),
         transition(
            "continue-capture",
            GameStatus.IN_PROGRESS,
            action((_context, event) => {
               game.pending = event.pending;
            }),
         ),
         transition(
            "winning-move",
            GameStatus.FINISHED,
            action((_context, event) => {
               game.position = event.position;
               game.moves.push(event.path);
               game.selected = null;
               game.pending = null;
               game.result = event.result;
            }),
         ),
         transition(
            "offer-draw",
            GameStatus.DRAW_OFFERED,
            action(() => {
               game.drawOfferedBy = game.position.colorToMove;
               game.selected = null;
            }),
         ),
         transition(
            "resign",
            GameStatus.FINISHED,
            action(() => {
               game.result =
                  game.position.colorToMove === Color.WHITE ? GameResult.BLACK_WINS : GameResult.WHITE_WINS;
            }),
         ),
      ),
      [GameStatus.DRAW_OFFERED]: robotState(
         transition("new-game", GameStatus.IN_PROGRESS, action((_context, event) => startNewGame(event))),
         transition(
            "accept-draw",
            GameStatus.FINISHED,
            action(() => {
               game.drawOfferedBy = null;
               game.result = GameResult.DRAW;
            }),
         ),
         transition(
            "decline-draw",
            GameStatus.IN_PROGRESS,
            action(() => {
               game.drawOfferedBy = null;
            }),
         ),
      ),
      [GameStatus.FINISHED]: robotState(
         transition("new-game", GameStatus.IN_PROGRESS, action((_context, event) => startNewGame(event))),
      ),
   };

   function notifyChange() {
      emit(EVENTS.CHANGE);
   }

   function createStatusService(initialStatus) {
      return interpret(createMachine(initialStatus, gameStates), notifyChange);
   }

   statusService = createStatusService(position ? GameStatus.IN_PROGRESS : GameStatus.CREATED);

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
         status: statusService.machine.current,
         result: game.result,
         drawOfferedBy: game.drawOfferedBy,
         position: game.position,
         moves: [...game.moves],
         selected: game.selected,
         pending: game.pending,
         targets: targetPaths(),
         capturing:
            statusService.machine.current === GameStatus.IN_PROGRESS
               ? rulesFor(game.position.variant).capturingPieces(game.position)
               : [],
      };
   }

   /*  Sets up the initial Position for a new Local Game in the given
      variant, abandoning an unfinished one first.  */
   function newGame(variant = GameVariant.ENGLISH) {
      statusService.send({ type: "new-game", variant });
   }

   /*  Selects the Piece of the Color to move at the given Square, or
      clears the selection; a pending Capture must run to its end.  */
   function select(square) {
      if (statusService.machine.current !== GameStatus.IN_PROGRESS || game.pending) {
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
      if (statusService.machine.current !== GameStatus.IN_PROGRESS) {
         return;
      }
      const rules = rulesFor(game.position.variant);
      if (rules.isLegalMove(game.position, path, game.position.colorToMove)) {
         const nextPosition = rules.applyMove(game.position, path);
         const result = rules.result(nextPosition);
         statusService.send({
            type: result ? "winning-move" : "move",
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
         statusService.send({ type: "continue-capture", pending });
      }
   }

   /*  Records the Draw Offer of the Color to move.  */
   function offerDraw() {
      if (statusService.machine.current !== GameStatus.IN_PROGRESS) {
         return;
      }
      statusService.send("offer-draw");
   }

   /*  Answers the pending Draw Offer: accepting ends the Game as a draw,
      declining returns it to the Color to move.  */
   function answerDraw(accept) {
      if (statusService.machine.current !== GameStatus.DRAW_OFFERED) {
         return;
      }
      statusService.send(accept ? "accept-draw" : "decline-draw");
   }

   /*  Ends the Game as a win for the opponent of the Color to move.  */
   function resign() {
      if (statusService.machine.current !== GameStatus.IN_PROGRESS) {
         return;
      }
      statusService.send("resign");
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
      statusService = createStatusService(saved.status);
      emit(EVENTS.CHANGE);
   }

   return { newGame, select, move, offerDraw, answerDraw, resign, resume, state, on };
}
