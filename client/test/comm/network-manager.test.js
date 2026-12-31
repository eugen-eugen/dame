/*  Tests for the Online Adapter: the Room lifecycle and the validated
    Move relay against a mocked multiplay room client
    ([[FV.online-adapter]]).  */

import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("multiplay", () => {
   const state = {
      listeners: new Map(),
      sent: [],
      createRoomImpl: async () => ({}),
      joinRoomImpl: async () => {
         throw new Error("Room not found");
      },
      recentRooms: [],
   };
   return {
      __state: state,
      createRoomClient: () => ({
         createRoom: (config) => state.createRoomImpl(config),
         joinRoom: (roomId) => state.joinRoomImpl(roomId),
         sendMove: (data) => state.sent.push(data),
         on: (event, callback) => {
            if (!state.listeners.has(event)) {
               state.listeners.set(event, []);
            }
            state.listeners.get(event).push(callback);
         },
         off: () => {},
         disconnect: () => {},
         get roomId() {
            return "room-1";
         },
         get playerCount() {
            return 2;
         },
         get players() {
            return [];
         },
         get ownClientId() {
            return "client-1";
         },
      }),
      fetchRecentRooms: async () => state.recentRooms,
      getClientId: () => "client-1",
   };
});

import { __state } from "multiplay";

import {
   Color,
   GameMode,
   GameResult,
   GameStatus,
   GameVariant,
   RoomPart,
} from "../../../shared/constants/states.js";
import { createNetworkManager } from "../../js/comm/network-manager.js";
import { createGameController } from "../../js/logic/game-controller.js";
import { EVENTS } from "../../js/constants/events.js";
import { rulesFor } from "../../../shared/rules.js";

beforeEach(() => {
   __state.sent.length = 0;
   __state.listeners.clear();
});

/*  The init_state payload of a Room with the two Colors seated.  */
function initPayload(part) {
   return {
      clientId: "client-1",
      playerCount: 2,
      players: [
         { clientId: "w", playerName: "White" },
         { clientId: "b", playerName: "Black" },
      ],
      game: {
         position: rulesFor().createInitialPosition(),
         moves: [],
         status: GameStatus.IN_PROGRESS,
         result: null,
      },
      parts: { w: RoomPart.WHITE, b: RoomPart.BLACK },
      part,
   };
}

/*  An Online controller with a fresh Network manager, ready to adopt
    the Room of the given part.  */
function setup(part = RoomPart.BLACK) {
   const controller = createGameController({ mode: GameMode.ONLINE });
   controller.newGame();
   const network = createNetworkManager({ controller });
   __state.createRoomImpl = async () => initPayload(part);
   return { controller, network };
}

/*  Emits a Room message to the adapter.  */
function emit(event, data) {
   for (const callback of __state.listeners.get(event) ?? []) callback(data);
}

describe("Online adapter Room flow", () => {
   test("creates the Room, seeds the Game, and reports the own Color", async () => {
      const { controller, network } = setup(RoomPart.BLACK);
      const roomId = await network.createRoom();
      expect(roomId).toBe("room-1");
      expect(network.ownColor).toBe(Color.BLACK);
      expect(controller.state().status).toBe(GameStatus.IN_PROGRESS);
      expect(controller.state().moves).toEqual([]);
   });

   test("forwards the Room config of the variant to the creation", async () => {
      const { network } = setup(RoomPart.BLACK);
      let config = null;
      __state.createRoomImpl = async (cfg) => {
         config = cfg;
         return initPayload(RoomPart.BLACK);
      };
      await network.createRoom({ variant: GameVariant.RUSSIAN });
      expect(config).toEqual({ variant: GameVariant.RUSSIAN });
   });

   test("propagates a failed join of an unavailable Room", async () => {
      const { network } = setup();
      await expect(network.joinRoom("gone")).rejects.toThrow("Room not found");
   });

   test("lists the own Rooms that have not expired", async () => {
      const { network } = setup();
      __state.recentRooms = [
         { roomId: "fresh", createdAt: Date.now() },
         { roomId: "stale", createdAt: Date.now() - 7200_000 },
      ];
      const rooms = await network.listRooms();
      expect(rooms.map((room) => room.roomId)).toEqual(["fresh"]);
   });
});

describe("Online adapter move relay", () => {
   test("applies a legal remote Move of the Color to move without resending it", async () => {
      const { controller, network } = setup(RoomPart.WHITE);
      await network.createRoom();
      emit("move", { number: 1, path: "f6-g5", fromClient: "b" });
      expect(controller.state().moves).toEqual(["f6-g5"]);
      expect(__state.sent).toEqual([]);
   });

   test("applies a remote Move of a joiner seated after the own init_state", async () => {
      const controller = createGameController({ mode: GameMode.ONLINE });
      controller.newGame();
      const network = createNetworkManager({ controller });
      /*  the host seated alone as White, like the Room of a fresh link  */
      __state.createRoomImpl = async () => ({
         clientId: "client-1",
         playerCount: 1,
         players: [{ clientId: "w", playerName: "White" }],
         game: {
            position: rulesFor().createInitialPosition(),
            moves: [],
            status: GameStatus.IN_PROGRESS,
            result: null,
         },
         parts: { w: RoomPart.WHITE },
         part: RoomPart.WHITE,
      });
      await network.createRoom();
      /*  Black opens the Game, and the joiner is the Black seat  */
      emit("move", { number: 1, path: "f6-g5", fromClient: "g" });
      expect(controller.state().moves).toEqual([]);
      /*  the roster update seats the joiner as Black  */
      emit("peer-joined", {
         players: [
            { clientId: "w", playerName: "White" },
            { clientId: "g", playerName: "Mira" },
         ],
         joined: [{ clientId: "g", playerName: "Mira" }],
         presence: { w: RoomPart.WHITE, g: RoomPart.BLACK },
      });
      emit("move", { number: 1, path: "f6-g5", fromClient: "g" });
      expect(controller.state().moves).toEqual(["f6-g5"]);
   });

   test("discards a remote Move of the wrong Color, a stale number, or an illegal Path", async () => {
      const { controller, network } = setup(RoomPart.WHITE);
      await network.createRoom();
      emit("move", { number: 1, path: "f6-g5", fromClient: "w" }); /*  White is not to move  */
      emit("move", { number: 9, path: "f6-g5", fromClient: "b" }); /*  a stale number  */
      emit("move", { number: 1, path: "c3-c4", fromClient: "b" }); /*  an illegal Path  */
      expect(controller.state().moves).toEqual([]);
   });

   test("discards a Move of a Spectator", async () => {
      const { controller, network } = setup(RoomPart.SPECTATOR);
      await network.createRoom();
      emit("move", { number: 1, path: "f6-g5", fromClient: "s" });
      expect(controller.state().moves).toEqual([]);
   });

   test("sends the own Move with the client id and the next number", async () => {
      const { controller, network } = setup(RoomPart.WHITE);
      await network.createRoom();
      emit("move", { number: 1, path: "f6-g5", fromClient: "b" });
      const position = controller.state().position;
      const path = rulesFor(position.variant).legalMoves(position)[0];
      controller.move(path);
      expect(__state.sent).toEqual([{ clientId: "client-1", number: 2, path }]);
   });

   test("resets the sent move number when a finished game is restarted", async () => {
      const { controller, network } = setup(RoomPart.BLACK);
      await network.createRoom();
      const firstPosition = controller.state().position;
      const firstPath = rulesFor(firstPosition.variant).legalMoves(firstPosition)[0];
      controller.move(firstPath);
      controller.resign();
      controller.newGame();
      const position = controller.state().position;
      const path = rulesFor(position.variant).legalMoves(position)[0];

      controller.move(path);

      expect(__state.sent).toEqual([
         { clientId: "client-1", number: 1, path: firstPath },
         { clientId: "client-1", number: 2, kind: "resign" },
         { clientId: "client-1", number: 1, path },
      ]);
   });
});

describe("Online adapter draw and resign", () => {
   test("applies a remote offer-draw and its accepted answer-draw", async () => {
      const { controller, network } = setup(RoomPart.BLACK);
      await network.createRoom();
      emit("move", { number: 1, kind: "offer-draw", fromClient: "b" });
      expect(controller.state().status).toBe(GameStatus.DRAW_OFFERED);
      expect(controller.state().drawOfferedBy).toBe(Color.BLACK);
      emit("move", { number: 1, kind: "answer-draw", accept: true, fromClient: "w" });
      expect(controller.state().status).toBe(GameStatus.FINISHED);
      expect(controller.state().result).toBe(GameResult.DRAW);
   });

   test("discards the answer-draw of the offerer and an offer of the wrong Color", async () => {
      const { controller, network } = setup(RoomPart.BLACK);
      await network.createRoom();
      emit("move", { number: 1, kind: "offer-draw", fromClient: "w" }); /*  not to move  */
      expect(controller.state().status).toBe(GameStatus.IN_PROGRESS);
      emit("move", { number: 1, kind: "offer-draw", fromClient: "b" });
      emit("move", { number: 1, kind: "answer-draw", accept: true, fromClient: "b" });
      expect(controller.state().status).toBe(GameStatus.DRAW_OFFERED);
   });

   test("applies a remote resignation of the Color to move", async () => {
      const { controller, network } = setup(RoomPart.BLACK);
      await network.createRoom();
      emit("move", { number: 1, kind: "resign", fromClient: "b" });
      expect(controller.state().status).toBe(GameStatus.FINISHED);
      expect(controller.state().result).toBe(GameResult.WHITE_WINS);
   });

   test("sends the local draw offer, its answer, and a resignation", async () => {
      const { controller, network } = setup(RoomPart.BLACK);
      await network.createRoom();
      controller.offerDraw();
      expect(__state.sent).toEqual([{ clientId: "client-1", number: 1, kind: "offer-draw" }]);
      controller.answerDraw(false);
      expect(__state.sent[1]).toEqual({
         clientId: "client-1",
         number: 1,
         kind: "answer-draw",
         accept: false,
      });
      controller.resign();
      expect(__state.sent[2]).toEqual({ clientId: "client-1", number: 1, kind: "resign" });
   });
});

describe("Online adapter input gating", () => {
   test("gates local input by the seated Color", async () => {
      const { controller, network } = setup(RoomPart.BLACK);
      await network.createRoom();
      expect(network.canPlay).toBe(true); /*  own Color, own turn  */
      emit("move", { number: 1, path: "f6-g5", fromClient: "b" });
      expect(network.canPlay).toBe(false); /*  White is to move  */
   });

   test("always allows a Local Game", () => {
      const controller = createGameController({ mode: GameMode.LOCAL });
      controller.newGame();
      const network = createNetworkManager({ controller });
      expect(network.canPlay).toBe(true);
   });

   test("keeps a Spectator from playing", async () => {
      const { network } = setup(RoomPart.SPECTATOR);
      await network.createRoom();
      expect(network.canPlay).toBe(false);
   });

   test("announces the turn as an event when the right to move changes", async () => {
      const { network } = setup(RoomPart.BLACK);
      const turns = [];
      network.on(EVENTS.TURN, (detail) => turns.push(detail.canPlay));
      await network.createRoom();
      emit("move", { number: 1, path: "f6-g5", fromClient: "b" });
      expect(turns).toEqual([true, false]);
   });
});
