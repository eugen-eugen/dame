/*  The client entry point: wires the Game Controller to the Board View
    and provides the minimal local controls -- Draw Offer, Resignation,
    the Draw Offer answer, the Result announcement, and New Game --
    until the App Shell grows the full control bar ([[FV.app-shell]]).  */

import "../css/board.css";

import { createGameController } from "./logic/game-controller.js";
import { createBoardView } from "./ui/board-view.js";

const RESULTS = { WhiteWins: "White wins", BlackWins: "Black wins", Draw: "Draw" };

const controller = createGameController({ mode: "Local" });
createBoardView({ root: document.getElementById("board"), controller });

const status = document.getElementById("status");
const controls = document.getElementById("controls");

function statusText(state) {
  if (state.status === "Finished") return `Result: ${RESULTS[state.result]}`;
  if (state.status === "DrawOffered") return `${state.drawOfferedBy} offered a draw.`;
  return `${state.position.colorToMove} to move.`;
}

function button(label, handler) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.addEventListener("click", handler);
  return element;
}

function renderControls() {
  const state = controller.state();
  status.textContent = statusText(state);
  controls.textContent = "";
  if (state.status === "InProgress") {
    controls.append(button("Offer draw", () => controller.offerDraw()));
    controls.append(button("Resign", () => controller.resign()));
  }
  if (state.status === "DrawOffered") {
    controls.append(button("Accept", () => controller.answerDraw(true)));
    controls.append(button("Decline", () => controller.answerDraw(false)));
  }
  if (state.status === "Finished") {
    controls.append(button("New game", () => controller.newGame()));
  }
}

controller.on("change", renderControls);
controller.newGame();