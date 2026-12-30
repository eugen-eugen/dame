/*  The Board View: renders the Position into the DOM grid of 64 Squares
    and turns taps and drags into Move requests to the Game Controller,
    highlighting legal targets, obliged Pieces, and the last Move; the
    grid reorients to a chosen Color at the bottom, and the online
    Adapter's turn event gates the input of Spectators and of the Color
    not to move ([[FV.board-view]], [[DECISION:dom-board]]).  */

import { isDark, toFileRank, toSquare } from "../../../shared/squares.js";
import { EVENTS } from "../constants/events.js";
import { GameStatus } from "../constants/states.js";

/*  The Squares in grid order: rank 8 down to 1 over file a to h, so
    White sits at the bottom; a flipped Board reverses this order.  */
function gridOrder(flipped) {
   const squares = [];
   for (let rank = 8; rank >= 1; rank--) {
      for (let file = 1; file <= 8; file++) squares.push(toSquare(file, rank));
   }
   return flipped ? squares.reverse() : squares;
}

/*  The Square a Path lands on after the given prefix: the first segment
    of a fresh Move (prefix 2, the start Square), the next Jump of a
    pending Capture otherwise.  */
function landingOf(path, prefix) {
   const rest = path.slice(prefix + 1);
   const cut = rest.search(/[-x]/);
   return cut < 0 ? rest : rest.slice(0, cut);
}

export function createBoardView({ root, controller, network = null, flipped = false }) {
   const cells = new Map();
   let dragFrom = null;
   /*  the cached input gate: a Local Game always plays, an online Game
      only while the turn event reports the own Color to move  */
   let mayPlay = true;
   if (network) {
      network.on(EVENTS.TURN, (detail) => {
         mayPlay = detail?.canPlay === true;
      });
   }

   function build() {
      root.textContent = "";
      cells.clear();
      for (const name of gridOrder(flipped)) {
         const { file, rank } = toFileRank(name);
         const cell = document.createElement("button");
         cell.type = "button";
         cell.className = isDark(file, rank) ? "square dark" : "square light";
         cell.dataset.square = name;
         cell.setAttribute("aria-label", name);
         root.append(cell);
         cells.set(name, cell);
      }
   }

   function render() {
      const state = controller.state();
      const prefix = state.pending ? state.pending.path.length : 2;
      const landings = new Set(state.targets.map((path) => landingOf(path, prefix)));

      /*  the Squares visited by the last Move or the pending Capture  */
      const trail = new Set();
      const last = state.moves[state.moves.length - 1];
      if (last) for (const square of last.split(/[-x]/)) trail.add(square);
      if (state.pending) for (const square of state.pending.path.split(/[-x]/)) trail.add(square);

      const obliged = new Set(state.capturing);
      for (const [name, cell] of cells) {
         const piece = state.position?.pieces.find((candidate) => candidate.square === name);
         cell.classList.toggle("selected", name === state.selected);
         cell.classList.toggle("target", landings.has(name));
         cell.classList.toggle("capturing", obliged.has(name));
         cell.classList.toggle("last", trail.has(name));
         cell.textContent = "";
         if (piece) {
            const marker = document.createElement("span");
            marker.className = `piece ${piece.color.toLowerCase()} ${piece.kind.toLowerCase()}`;
            cell.append(marker);
         }
      }
   }

   /*  Turns a tap on the given Square into a Move request: a highlighted
      landing executes the Move up to that Square, Jump by Jump for a
      multi-jump Capture, a Piece of the Color to move is selected.  */
   function tap(square) {
      const state = controller.state();
      if (state.status !== GameStatus.IN_PROGRESS || !mayPlay) return;
      const prefix = state.pending ? state.pending.path.length : 2;
      const path = state.targets.find((candidate) => landingOf(candidate, prefix) === square);
      if (path) {
         controller.move(path.slice(0, prefix + 1 + square.length));
      } else if (!state.pending) {
         controller.select(square);
      }
   }

   root.addEventListener("click", (event) => {
      const cell = event.target.closest("[data-square]");
      if (cell) tap(cell.dataset.square);
   });

   /*  Drag-and-drop: pressing a Piece of the Color to move selects it,
      dropping it onto a highlighted Square performs the Move.  */
   root.addEventListener("pointerdown", (event) => {
      const cell = event.target.closest("[data-square]");
      if (!cell) return;
      const state = controller.state();
      if (state.status !== GameStatus.IN_PROGRESS || state.pending || !mayPlay) return;
      const piece = state.position?.pieces.find((candidate) => candidate.square === cell.dataset.square);
      if (piece && piece.color === state.position.colorToMove) {
         dragFrom = cell.dataset.square;
         controller.select(cell.dataset.square);
      }
   });

   root.addEventListener("pointerup", (event) => {
      const from = dragFrom;
      dragFrom = null;
      if (!from) return;
      const cell = event.target.closest("[data-square]");
      if (!cell || cell.dataset.square === from) return; /*  a plain tap, handled by click  */
      tap(cell.dataset.square);
   });

   controller.on(EVENTS.CHANGE, render);

   /*  Reorients the grid so that the given Color sits at the bottom --
      an online player sees the own Color, a Spectator White.  */
   function setFlipped(next) {
      if (next === flipped) return;
      flipped = next;
      build();
      render();
   }

   build();
   render();

   return { setFlipped };
}
