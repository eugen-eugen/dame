/*  The App Shell: bootstraps the client -- i18n, Game Controller,
    Board View, Local Persistence, and the Online adapter -- and provides
    the control bar and the dialogs for the resume offer, the result,
    the help, the online Room, and the unavailable-room rejection
    ([[FV.app-shell]]).  */

import "../css/board.css";

import { createOnlineDialog } from "./components/online-dialog.js";
import { createNetworkManager } from "./comm/network-manager.js";
import { createGameController } from "./logic/game-controller.js";
import { clearGame, createPersistence, loadGame } from "./persistence/persistence.js";
import { createBoardView } from "./ui/board-view.js";
import { EVENTS } from "./constants/events.js";
import {
   AppFlowState,
   Color,
   GameMode,
   GameResult,
   GameStatus,
   GameVariant,
} from "./constants/states.js";
import { currentLanguage, initI18n, onLanguageChange, setLanguage, t } from "./i18n.js";
import { parseOnlineRoom } from "./utils/url-util.js";
import { action, createMachine, guard, interpret, state, transition } from "robot3";

initI18n();

/*  A Room link drives the online flow: `?online=new` creates a Room,
    `?online=<roomId>` joins it; without one the client plays Local.  */
const roomId = parseOnlineRoom();
const controller = createGameController({ mode: roomId ? GameMode.ONLINE : GameMode.LOCAL });
createPersistence(controller);
const network = createNetworkManager({ controller });
const board = createBoardView({
   root: document.getElementById("board"),
   controller,
   network,
});

const status = document.getElementById("status");
const presence = document.getElementById("presence");
const langSelect = document.getElementById("langSelect");
const variantSelect = document.getElementById("variantSelect");
const resultText = document.getElementById("resultText");
const roomText = document.getElementById("roomText");
const dialogClosed = "closed";
const dialogOpen = "open";
const dialogStates = {
   [dialogClosed]: state(transition("show", dialogOpen)),
   [dialogOpen]: state(
      transition("close", dialogClosed, guard((_context, event) => event.source === "programmatic")),
      transition("close", dialogClosed, guard((_context, event) => event.source === "native")),
   ),
};
const resultDialogElement = document.getElementById("resultDialog");
const resumeDialogElement = document.getElementById("resumeDialog");
const helpDialogElement = document.getElementById("helpDialog");
const roomDialogElement = document.getElementById("roomDialog");
const resultDialog = interpret(
   createMachine(resultDialogElement.open ? dialogOpen : dialogClosed, dialogStates),
   () => {},
);
const resumeDialog = interpret(
   createMachine(resumeDialogElement.open ? dialogOpen : dialogClosed, dialogStates),
   () => {},
);
const helpDialog = interpret(createMachine(helpDialogElement.open ? dialogOpen : dialogClosed, dialogStates), () => {});
const roomDialog = interpret(createMachine(roomDialogElement.open ? dialogOpen : dialogClosed, dialogStates), () => {});
for (const [dialogElement, dialogService] of [
   [resultDialogElement, resultDialog],
   [resumeDialogElement, resumeDialog],
   [helpDialogElement, helpDialog],
   [roomDialogElement, roomDialog],
]) {
   dialogElement.addEventListener("close", () => {
      if (dialogService.machine.current === dialogOpen && !dialogElement.open) {
         dialogService.send({ type: "close", source: "native" });
      }
   });
}
const onlineDialog = createOnlineDialog({
   dialog: document.getElementById("onlineDialog"),
   shareInput: document.getElementById("onlineShareLink"),
   copyButton: document.getElementById("onlineCopyButton"),
   closeButton: document.getElementById("onlineCloseButton"),
   roomList: document.getElementById("onlineRoomList"),
});

/*  Wires the modules together through the event catalogue: the adopted
    Room orients and announces the board, the roster updates the presence
    line, and a rejoin choice navigates to that Room.  */
network.on(EVENTS.INIT, () => {
   board.setFlipped(network.ownColor === Color.BLACK);
   renderPresence();
});
network.on(EVENTS.PRESENCE, renderPresence);
onlineDialog.on(EVENTS.REJOIN, (room) => {
   window.location.search = `?online=${room}`;
});

const RESULT_KEYS = {
   [GameResult.WHITE_WINS]: "result.whiteWins",
   [GameResult.BLACK_WINS]: "result.blackWins",
   [GameResult.DRAW]: "result.draw",
};

function colorName(color) {
   return t(`color.${color.toLowerCase()}`);
}

function statusText(state) {
   if (!state.position) {
      return "";
   }
   if (state.status === GameStatus.DRAW_OFFERED) {
      return t("status.drawOffered", { color: colorName(state.drawOfferedBy) });
   }
   if (state.status === GameStatus.FINISHED) {
      return t(RESULT_KEYS[state.result]);
   }
   return t("status.toMove", { color: colorName(state.position.colorToMove) });
}

/*  Renders the status line and the state-dependent control buttons, and
    announces a finished Game through the result dialog. The Draw and
    Resign controls stay hidden from the online person not entitled to
    use them: the offer from the Color not to move, the answer from the
    offerer.  */
function render() {
   const state = controller.state();
   status.textContent = statusText(state);
   const inProgress = state.status === GameStatus.IN_PROGRESS;
   const offered = state.status === GameStatus.DRAW_OFFERED;
   const online = state.mode === GameMode.ONLINE;
   const ownColor = network.ownColor;
   const mayOffer = inProgress && (!online || ownColor === state.position?.colorToMove);
   const mayAnswer = !offered || !online || ownColor !== state.drawOfferedBy;
   document.getElementById("newGameButton").hidden = online;
   document.getElementById("onlineButton").disabled = online;
   document.getElementById("offerDrawButton").hidden = !mayOffer;
   document.getElementById("resignButton").hidden = !mayOffer;
   document.getElementById("acceptButton").hidden = !offered || !mayAnswer;
   document.getElementById("declineButton").hidden = !offered || !mayAnswer;
   if (state.status === GameStatus.FINISHED) {
      resultText.textContent = t(RESULT_KEYS[state.result]);
      if (resultDialog.machine.current === dialogClosed) {
         resultDialog.send("show");
         resultDialogElement.showModal();
      }
   }
}

/*  Starts a new Game: a Local Game restarts in place, an online Game
    opens a fresh Room, the only coherent restart online.  */
function startNewGame() {
   if (controller.state().mode === GameMode.ONLINE) {
      appFlow.send("restart");
      return;
   }
   appFlow.send("restart");
}

/*  Shows the opponent presence of the online Game: the Color the player
    holds and the number of players seated in the Room, hidden for a
    Local Game.  */
function renderPresence() {
   if (controller.state().mode !== GameMode.ONLINE) {
      presence.hidden = true;
      return;
   }
   presence.hidden = false;
   const colorNames = {
      White: t("color.white"),
      Black: t("color.black"),
      Spectator: t("color.spectator"),
   };
   const own = colorNames[network.ownColor];
   const parts = [
      own ? t("presence.color", { color: own }) : "",
      t("presence.players", { count: network.playerCount() }),
   ];
   presence.textContent = parts.filter(Boolean).join(" ");
}

document.getElementById("newGameButton").addEventListener("click", startNewGame);
document.getElementById("onlineButton").addEventListener("click", () => {
   appFlow.send("open-online");
});
document.getElementById("offerDrawButton").addEventListener("click", () => controller.offerDraw());
document.getElementById("resignButton").addEventListener("click", () => controller.resign());
document.getElementById("acceptButton").addEventListener("click", () => controller.answerDraw(true));
document.getElementById("declineButton").addEventListener("click", () => controller.answerDraw(false));
document.getElementById("helpButton").addEventListener("click", () => {
   if (helpDialog.machine.current === dialogClosed) {
      helpDialog.send("show");
      helpDialogElement.showModal();
   }
});
document.getElementById("helpCloseButton").addEventListener("click", () => {
   if (helpDialog.machine.current === dialogOpen) {
      helpDialog.send({ type: "close", source: "programmatic" });
      helpDialogElement.close();
   }
});
document.getElementById("resultNewGameButton").addEventListener("click", () => {
   if (resultDialog.machine.current === dialogOpen) {
      resultDialog.send({ type: "close", source: "programmatic" });
      resultDialogElement.close();
   }
   startNewGame();
});
document.getElementById("resumeResumeButton").addEventListener("click", () => {
   appFlow.send({ type: "resume-choice", choice: "resume" });
});
document.getElementById("resumeNewButton").addEventListener("click", () => {
   appFlow.send({ type: "resume-choice", choice: "new-game" });
});
document.getElementById("roomLocalButton").addEventListener("click", () => {
   appFlow.send("continue-local");
});
langSelect.value = currentLanguage();
langSelect.addEventListener("change", () => setLanguage(langSelect.value));

/*  The Game variant of the control bar, remembered across sessions and
    passed on to every fresh Game or Room; an absent choice reads as the
    English draughts.  */
const VARIANT_KEY = "checkers.variant.v1";
function loadVariant() {
   try {
      return localStorage.getItem(VARIANT_KEY) === GameVariant.RUSSIAN ? GameVariant.RUSSIAN : GameVariant.ENGLISH;
   } catch {
      return GameVariant.ENGLISH;
   }
}
function currentVariant() {
   return variantSelect.value === GameVariant.RUSSIAN ? GameVariant.RUSSIAN : GameVariant.ENGLISH;
}
variantSelect.value = loadVariant();
variantSelect.addEventListener("change", () => {
   try {
      localStorage.setItem(VARIANT_KEY, variantSelect.value);
   } catch {
      /*  a private browsing mode may not allow storage  */
   }
});

controller.on(EVENTS.CHANGE, render);
/*  The dynamic texts re-render in the new language; the static ones are
    swept by the i18n module itself.  */
onLanguageChange(() => {
   langSelect.value = currentLanguage();
   render();
   renderRoom();
   renderPresence();
});

/*  A Room link whose Room cannot be reached is rejected: the person is
    informed and offered a Local Game instead.  */
function renderRoom() {
   if (roomId) {
      roomText.textContent = t("room.text", { room: roomId });
   }
}

const appFlowStates = {
   [AppFlowState.STARTING]: state(
      transition(
         "saved-game",
         AppFlowState.RESUME_PROMPT,
         action(() => {
            resumeDialog.send("show");
            resumeDialogElement.showModal();
         }),
      ),
      transition(
         "start-local",
         AppFlowState.LOCAL_GAME,
         action(() => controller.newGame(currentVariant())),
      ),
      transition("create-room", AppFlowState.CREATING_ROOM),
      transition("join-room", AppFlowState.JOINING_ROOM),
   ),
   [AppFlowState.RESUME_PROMPT]: state(
      transition(
         "resume-choice",
         AppFlowState.LOCAL_GAME,
         guard((_context, event) => event.choice === "resume"),
         action(() => {
            resumeDialog.send({ type: "close", source: "programmatic" });
            resumeDialogElement.close();
            controller.resume(savedGame);
         }),
      ),
      transition(
         "resume-choice",
         AppFlowState.LOCAL_GAME,
         guard((_context, event) => event.choice === "new-game"),
         action(() => {
            resumeDialog.send({ type: "close", source: "programmatic" });
            resumeDialogElement.close();
            clearGame();
            controller.newGame(currentVariant());
         }),
      ),
   ),
   [AppFlowState.LOCAL_GAME]: state(
      transition(
         "restart",
         AppFlowState.LOCAL_GAME,
         action(() => controller.newGame(currentVariant())),
      ),
      transition(
         "open-online",
         AppFlowState.CREATING_ROOM,
         action(() => {
            window.location.search = "?online=new";
         }),
      ),
   ),
   [AppFlowState.ONLINE_GAME]: state(
      transition(
         "restart",
         AppFlowState.CREATING_ROOM,
         action(() => {
            window.location.search = "?online=new";
         }),
      ),
   ),
   [AppFlowState.CREATING_ROOM]: state(
      transition(
         "created-room",
         AppFlowState.ONLINE_GAME,
         action((_context, event) => {
            onlineDialog.show(event.roomId, network.listRooms).catch((error) => {
               console.warn("checkers: own Rooms could not be listed", error);
            });
         }),
      ),
      transition(
         "create-failed",
         AppFlowState.ROOM_CREATION_FAILED,
         action((_context, event) => {
            console.warn("checkers: the Room could not be created", event.error);
         }),
      ),
   ),
   [AppFlowState.JOINING_ROOM]: state(
      transition("joined-room", AppFlowState.ONLINE_GAME),
      transition(
         "room-unavailable",
         AppFlowState.ROOM_UNAVAILABLE,
         action(() => {
            renderRoom();
            roomDialog.send("show");
            roomDialogElement.showModal();
         }),
      ),
   ),
   [AppFlowState.ROOM_UNAVAILABLE]: state(
      transition(
         "continue-local",
         AppFlowState.LOCAL_GAME,
         action(() => {
            roomDialog.send({ type: "close", source: "programmatic" });
            roomDialogElement.close();
            /*  a fresh page without the Room link resumes the Local mode  */
            window.location.search = "";
         }),
      ),
   ),
};
const appFlow = interpret(createMachine(AppFlowState.STARTING, appFlowStates), () => {});

/*  An unfinished Game saved on the device is offered for resuming;
    otherwise a new Game starts right away. A Room link takes precedence:
    its fresh Game starts behind the online flow, which either creates or
    joins the Room or rejects an unavailable one.  */
const savedGame = roomId ? null : loadGame();
if (savedGame) {
   appFlow.send("saved-game");
} else {
   const nextState =
      roomId === "new"
         ? AppFlowState.CREATING_ROOM
         : roomId
           ? AppFlowState.JOINING_ROOM
           : AppFlowState.LOCAL_GAME;
   const event =
      nextState === AppFlowState.CREATING_ROOM
         ? "create-room"
         : nextState === AppFlowState.JOINING_ROOM
           ? "join-room"
           : "start-local";
   appFlow.send(event);
}

if (roomId === "new") {
   network
      .createRoom({ variant: currentVariant() })
      .then((created) => appFlow.send({ type: "created-room", roomId: created }))
      .catch((error) => {
         if (appFlow.machine.current === AppFlowState.CREATING_ROOM) {
            appFlow.send({ type: "create-failed", error });
         } else {
            throw error;
         }
      });
} else if (roomId) {
   network.joinRoom(roomId).then(
      () => appFlow.send("joined-room"),
      () => appFlow.send("room-unavailable"),
   );
}
