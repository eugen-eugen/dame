/*  The App Shell: bootstraps the client -- i18n, Game Controller,
    Board View, and Local Persistence -- and provides the control bar
    and the dialogs for the resume offer, the result, the help, and the
    unavailable-room rejection ([[FV.app-shell]]).  */

import "../css/board.css";

import { createGameController } from "./logic/game-controller.js";
import { clearGame, createPersistence, loadGame } from "./persistence/persistence.js";
import { createBoardView } from "./ui/board-view.js";
import { currentLanguage, initI18n, onLanguageChange, setLanguage, t } from "./i18n.js";
import { parseOnlineRoom } from "./utils/url-util.js";

initI18n();

const controller = createGameController({ mode: "Local" });
createPersistence(controller);
createBoardView({ root: document.getElementById("board"), controller });

const status = document.getElementById("status");
const langSelect = document.getElementById("langSelect");
const resultText = document.getElementById("resultText");
const roomText = document.getElementById("roomText");
const resultDialog = document.getElementById("resultDialog");
const resumeDialog = document.getElementById("resumeDialog");
const helpDialog = document.getElementById("helpDialog");
const roomDialog = document.getElementById("roomDialog");

const RESULT_KEYS = {
  WhiteWins: "result.whiteWins",
  BlackWins: "result.blackWins",
  Draw: "result.draw",
};

function colorName(color) {
  return t(`color.${color.toLowerCase()}`);
}

function statusText(state) {
  if (state.status === "DrawOffered") {
    return t("status.drawOffered", { color: colorName(state.drawOfferedBy) });
  }
  if (state.status === "Finished") return t(RESULT_KEYS[state.result]);
  return t("status.toMove", { color: colorName(state.position.colorToMove) });
}

/*  Renders the status line and the state-dependent control buttons, and
    announces a finished Game through the result dialog.  */
function render() {
  const state = controller.state();
  status.textContent = statusText(state);
  const inProgress = state.status === "InProgress";
  const offered = state.status === "DrawOffered";
  document.getElementById("offerDrawButton").hidden = !inProgress;
  document.getElementById("resignButton").hidden = !inProgress;
  document.getElementById("acceptButton").hidden = !offered;
  document.getElementById("declineButton").hidden = !offered;
  if (state.status === "Finished") {
    resultText.textContent = t(RESULT_KEYS[state.result]);
    if (!resultDialog.open) resultDialog.showModal();
  }
}

document.getElementById("newGameButton").addEventListener("click", () => controller.newGame());
document.getElementById("offerDrawButton").addEventListener("click", () => controller.offerDraw());
document.getElementById("resignButton").addEventListener("click", () => controller.resign());
document.getElementById("acceptButton").addEventListener("click", () => controller.answerDraw(true));
document.getElementById("declineButton").addEventListener("click", () => controller.answerDraw(false));
document.getElementById("helpButton").addEventListener("click", () => helpDialog.showModal());
document.getElementById("helpCloseButton").addEventListener("click", () => helpDialog.close());
document.getElementById("resultNewGameButton").addEventListener("click", () => {
  resultDialog.close();
  controller.newGame();
});
document.getElementById("resumeResumeButton").addEventListener("click", () => {
  resumeDialog.close();
  controller.resume(savedGame);
});
document.getElementById("resumeNewButton").addEventListener("click", () => {
  resumeDialog.close();
  clearGame();
  controller.newGame();
});
document.getElementById("roomLocalButton").addEventListener("click", () => {
  roomDialog.close();
  controller.newGame();
});
langSelect.value = currentLanguage();
langSelect.addEventListener("change", () => setLanguage(langSelect.value));

controller.on("change", render);
/*  The dynamic texts re-render in the new language; the static ones are
    swept by the i18n module itself.  */
onLanguageChange(() => {
  langSelect.value = currentLanguage();
  render();
  renderRoom();
});

/*  A Room link without a reachable Room is rejected: the person is
    informed and offered a Local Game instead.  The online adapter of
    the online-play task takes over the reachability check later.  */
const roomId = parseOnlineRoom();
function renderRoom() {
  if (roomId) roomText.textContent = t("room.text", { room: roomId });
}

/*  An unfinished Game saved on the device is offered for resuming;
    otherwise a new Game starts right away. A Room link takes
    precedence, its fresh Local Game starting behind the room dialog.  */
const savedGame = roomId ? null : loadGame();
if (savedGame) {
  resumeDialog.showModal();
} else {
  controller.newGame();
}

if (roomId) {
  renderRoom();
  roomDialog.showModal();
}