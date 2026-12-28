import { createSessionStore } from "multiplay/server";
import { rulesFor } from "../../../shared/rules.js";

/*  The checkers session store ([[FV.session-store]]): the session state
    holds the stored Moves as Paths plus the part assignments -- the host
    seeded as White at room creation -- and a received Move reaches the
    stored Game only when the shared Rule Engine accepts it.  */

/*  Replays the stored Move Paths over the initial Position of the
    Room variant.  */
function positionOf(state) {
   const rules = rulesFor(state.variant);
   let position = rules.createInitialPosition();
   for (const path of state.moves) {
      position = rules.applyMove(position, path);
   }
   return position;
}

export const checkersSessionStore = createSessionStore({
   createSession(options = {}) {
      const parts = {};
      if (options.clientId) {
         parts[options.clientId] = "White";
      }
      const state = { moves: [], parts };
      /*  the Room variant, absent meaning the English draughts  */
      if (options.variant === "Russian") state.variant = "Russian";
      return { config: { ...options }, state };
   },

   applyMove(session, data = {}) {
      const state = session && session.state;
      if (!state || !Array.isArray(state.moves)) return;
      if (data.number !== state.moves.length + 1) return;
      const color = state.parts[data.clientId];
      if (color !== "White" && color !== "Black") return;
      const position = positionOf(state);
      if (color !== position.colorToMove) return;
      if (!rulesFor(position.variant).isLegalMove(position, data.path, color)) return;
      state.moves.push(data.path);
   },

   /*  The stored Game changes only through validated Moves, never through
      a wholesale replacement from a client.  */
   applyFullState() {},

   applyConfig() {},

   createInitState(session, context = {}) {
      const state = session.state;
      if (context.clientId && !state.parts[context.clientId]) {
         state.parts[context.clientId] = Object.values(state.parts).includes("Black") ? "Spectator" : "Black";
      }
      const position = positionOf(state);
      const outcome = rulesFor(position.variant).result(position);
      return {
         roomId: context.roomId ?? null,
         clientId: context.clientId ?? null,
         playerCount: context.playerCount ?? 1,
         players: context.players ?? [],
         game: {
            position,
            moves: [...state.moves],
            status: outcome ? "Finished" : "Ongoing",
            result: outcome,
         },
         parts: { ...state.parts },
         part: state.parts[context.clientId] ?? null,
      };
   },

   roomMetadata(options = {}) {
      return { hostClientId: options.clientId ?? null };
   },

   /*  The part assignments are the store's presence payload, relayed with
      the roster broadcast, so a seated player authorizes the Moves of a
      joiner that arrived after its own init_state.  */
   presence(session) {
      const state = session && session.state;
      return state && state.parts ? { ...state.parts } : null;
   },
});
