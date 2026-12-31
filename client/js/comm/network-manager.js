/*  The Online Adapter: wraps the multiplay room client -- the stable
    client identity, the Room lifecycle, and the Move relay -- and
    forwards validated Moves, Draw Offers, and Resignations to the Game
    controller, so the controller and the rendering stay independent of
    the transport ([[FV.online-adapter]], [[FR.relay-move]]).  */

import { createRoomClient, fetchRecentRooms, getClientId } from "multiplay";
import { rulesFor } from "../../../shared/rules.js";
import { SessionState } from "../../../shared/session-state.js";
import { EVENTS } from "../constants/events.js";
import { Color, GameMode, GameResult, GameStatus, RoomPart } from "../constants/states.js";
import { serverUrl } from "./server-config.js";
import { createEmitter } from "../utils/emitter.js";
import { action, createMachine, guard, interpret, state, transition } from "robot3";

const CLIENT_ID_PREFIX = "checkers.clientId.v1.";
const ROOM_TTL_MS = 3600_000;

export function createNetworkManager({ controller }) {
   const { on, emit } = createEmitter();
   const clientId = getClientId({ storageKeyPrefix: CLIENT_ID_PREFIX });
   const roomClient = createRoomClient({ serverUrl: serverUrl(), getClientId: () => clientId });

   /*  the Room's SessionState (null until the init_state is adopted),
      the own Color (null while a Spectator or not yet joined), the
      number of Moves already sent, the status before the last change,
      and the flag suppressing the echo of a remotely applied Move  */
   let sessionState = null;
   let ownColor = null;

   /** @type {number} Number of moves already sent to the Room. */
   let sentCount = 0;

   let statusTransitionHandled = false;
   let applyingRemote = false;
   let lastTurn = null;

   function sendMoves(state) {
      let number = sentCount;
      for (const path of state.moves.slice(sentCount)) {
         roomClient.sendMove({ clientId, number: ++number, path });
      }
      sentCount = state.moves.length;
   }

   const statusStates = {
      [GameStatus.CREATED]: state(
         transition(
            GameStatus.CREATED,
            GameStatus.CREATED,
            action((_context, event) => sendMoves(event.state)),
         ),
         transition(
            GameStatus.IN_PROGRESS,
            GameStatus.IN_PROGRESS,
            action((_context, event) => {
               sentCount = event.state.moves.length;
            }),
         ),
      ),
      [GameStatus.IN_PROGRESS]: state(
         transition(
            GameStatus.IN_PROGRESS,
            GameStatus.IN_PROGRESS,
            action((_context, event) => sendMoves(event.state)),
         ),
         transition(
            GameStatus.DRAW_OFFERED,
            GameStatus.DRAW_OFFERED,
            action((_context, event) => {
               sendMoves(event.state);
               roomClient.sendMove({
                  clientId,
                  number: event.state.moves.length + 1,
                  kind: "offer-draw",
               });
            }),
         ),
         transition(
            GameStatus.FINISHED,
            GameStatus.FINISHED,
            guard((_context, event) => event.state.moves.length > sentCount),
            action((_context, event) => sendMoves(event.state)),
         ),
         transition(
            GameStatus.FINISHED,
            GameStatus.FINISHED,
            guard((_context, event) => event.state.moves.length <= sentCount),
            action((_context, event) => {
               sendMoves(event.state);
               roomClient.sendMove({
                  clientId,
                  number: event.state.moves.length + 1,
                  kind: "resign",
               });
            }),
         ),
      ),
      [GameStatus.DRAW_OFFERED]: state(
         transition(
            GameStatus.DRAW_OFFERED,
            GameStatus.DRAW_OFFERED,
            action((_context, event) => sendMoves(event.state)),
         ),
         transition(
            GameStatus.IN_PROGRESS,
            GameStatus.IN_PROGRESS,
            guard((_context, event) => event.state.moves.length < sentCount),
            action((_context, event) => {
               sentCount = event.state.moves.length;
            }),
         ),
         transition(
            GameStatus.IN_PROGRESS,
            GameStatus.IN_PROGRESS,
            guard((_context, event) => event.state.moves.length >= sentCount),
            action((_context, event) => {
               sendMoves(event.state);
               roomClient.sendMove({
                  clientId,
                  number: event.state.moves.length + 1,
                  kind: "answer-draw",
                  accept: false,
               });
            }),
         ),
         transition(
            GameStatus.FINISHED,
            GameStatus.FINISHED,
            action((_context, event) => {
               sendMoves(event.state);
               roomClient.sendMove({
                  clientId,
                  number: event.state.moves.length + 1,
                  kind: "answer-draw",
                  accept: event.state.result === GameResult.DRAW,
               });
            }),
         ),
      ),
      [GameStatus.FINISHED]: state(
         transition(
            GameStatus.FINISHED,
            GameStatus.FINISHED,
            action((_context, event) => sendMoves(event.state)),
         ),
         transition(
            GameStatus.IN_PROGRESS,
            GameStatus.IN_PROGRESS,
            action((_context, event) => {
               sentCount = event.state.moves.length;
            }),
         ),
      ),
   };

   function createStatusService(initialStatus) {
      return interpret(createMachine(initialStatus, statusStates), () => {
         statusTransitionHandled = true;
      });
   }

   let statusService = createStatusService(controller.state().status);

   /*  Announces the turn to the subscribers: the local person may or may
      not play, and the event carries the flag only when it changed
      since the last announcement.  */
   function announceTurn() {
      const mayPlay = canPlay();
      if (mayPlay !== lastTurn) {
         lastTurn = mayPlay;
         emit(EVENTS.TURN, { canPlay: mayPlay });
      }
   }

   /*  Adopts the init_state payload: reconstructs the Room's SessionState
      from it, keeps the own Color, and seeds the stored Game into the
      controller.  */
   function adopt(room) {
      const gameInRoom = room.game ?? { moves: [], status: GameStatus.IN_PROGRESS, result: null };
      const moves = Array.isArray(gameInRoom.moves) ? gameInRoom.moves : [];
      const parts = room.parts && typeof room.parts === "object" ? room.parts : {};
      sessionState = new SessionState(moves, parts, gameInRoom.position?.variant);
      ownColor = room.part === RoomPart.WHITE || room.part === RoomPart.BLACK ? room.part : null;
      sentCount = moves.length;
      const status = gameInRoom.status === GameStatus.FINISHED ? GameStatus.FINISHED : GameStatus.IN_PROGRESS;
      statusService = createStatusService(status);
      controller.resume({
         position: gameInRoom.position ?? null,
         moves: [...moves],
         status,
         result: gameInRoom.result ?? null,
      });
      emit(EVENTS.INIT);
   }

   /*  Forwards the locally performed Moves and the Draw/Resign actions of
      the local person to the Room, suppressing the echo of a remotely
      applied one.  */
   controller.on(EVENTS.CHANGE, () => {
      const state = controller.state();
      if (applyingRemote) {
         applyingRemote = false;
         sentCount = state.moves.length;
         statusService = createStatusService(state.status);
         return;
      }
      const currentStatus = statusService.machine.current;
      statusTransitionHandled = false;
      statusService.send({ type: state.status, state });
      if (!statusTransitionHandled) {
         throw new Error(`Unsupported online status transition: ${currentStatus} -> ${state.status}`);
      }
   });
   controller.on(EVENTS.CHANGE, announceTurn);

   /*  Applies a received `move` only when it is authorized and legal: the
      sender owns the Color to move according to the parts, the number is
      the next one, and the Rule Engine accepts a plain Move; the kind
      Messages carry the Draw Offer, its answer, or a Resignation.  */
   roomClient.on("move", (data) => {
      const state = controller.state();
      if (!data || typeof data !== "object" || !state.position || !sessionState) {
         return;
      }
      if (data.number !== state.moves.length + 1) {
         return;
      }
      const color = sessionState.parts[data.fromClient];
      if (color !== Color.WHITE && color !== Color.BLACK) {
         return;
      }
      let apply = null;
      if (data.kind === "offer-draw") {
         if (state.status === GameStatus.IN_PROGRESS && color === state.position.colorToMove) {
            apply = () => controller.offerDraw();
         }
      } else if (data.kind === "answer-draw") {
         if (state.status === GameStatus.DRAW_OFFERED && color !== state.drawOfferedBy) {
            apply = () => controller.answerDraw(data.accept === true);
         }
      } else if (data.kind === "resign") {
         if (state.status === GameStatus.IN_PROGRESS && color === state.position.colorToMove) {
            apply = () => controller.resign();
         }
      } else if (
         state.status === GameStatus.IN_PROGRESS &&
         color === state.position.colorToMove &&
         rulesFor(state.position.variant).isLegalMove(state.position, data.path, color)
      ) {
         apply = () => controller.move(data.path);
      }
      if (apply) {
         applyingRemote = true;
         apply();
      }
   });

   const presence = () => {
      emit(EVENTS.PRESENCE);
   };
   roomClient.on("player-count", presence);
   /*  A joiner that arrived after our own init_state comes with the
      session presence payload (the part assignments) in the roster
      update, so its Moves stay authorized.  */
   roomClient.on("peer-joined", (data) => {
      if (sessionState && data && data.presence && typeof data.presence === "object") {
         sessionState.parts = { ...sessionState.parts, ...data.presence };
      }
      presence();
   });
   roomClient.on("peer-left", presence);

   /*  Creates or joins a Room and adopts its init_state payload, so a
      Game in progress is seeded into the controller.  The Room config
      (e.g. the Game variant) is forwarded to the server.  */
   async function createRoom(config = {}) {
      const room = await roomClient.createRoom(config);
      adopt(room);
      return roomClient.roomId;
   }

   async function joinRoom(roomId) {
      const room = await roomClient.joinRoom(roomId);
      adopt(room);
      return roomClient.roomId;
   }

   /*  The own Rooms that have not expired yet.  */
   async function listRooms() {
      const rooms = await fetchRecentRooms({ serverUrl: serverUrl(), getClientId: () => clientId });
      const now = Date.now();
      return rooms.filter((room) => room && room.roomId && now - (room.createdAt ?? 0) <= ROOM_TTL_MS);
   }

   /*  True when the local person may play: a Local Game always, an online
      Game only for the seated Color while it is that Color's turn.  */
   function canPlay() {
      const state = controller.state();
      if (state.mode !== GameMode.ONLINE) {
         return true;
      }
      return ownColor !== null && ownColor === state.position?.colorToMove;
   }

   return {
      on,
      createRoom,
      joinRoom,
      listRooms,
      get canPlay() {
         return canPlay();
      },
      playerCount: () => roomClient.playerCount,
      get ownColor() {
         return ownColor;
      },
   };
}
