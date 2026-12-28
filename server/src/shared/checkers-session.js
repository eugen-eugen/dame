import { createSessionStore } from "multiplay/server";
import { rulesFor } from "../../../shared/rules.js";

/*  The checkers session store ([[FV.session-store]]): the session state
    holds the stored Moves as Paths plus the part assignments -- the host
    seeded as White at room creation -- and a received Move reaches the
    stored Game only when the shared Rule Engine accepts it.  */

/**
 * The canonical shape of a room session state: the recorded Move Paths
 * plus the part assignments, and the draughts variant when the Room is
 * Russian. The factory materializes the state as a plain, JSON-
 * serializable object -- the shape the Durable Object storage
 * round-trip and the strict deep-equal assertions rely on -- so no
 * instance is ever persisted.
 */
export class SessionState {
   /**
    * Names the state fields; the factory below is what builds states.
    *
    * @param {string[]} moves - the recorded Move Paths in play order
    * @param {Object} parts - the part assignments (client id to Color)
    * @param {string} [variant] - the draughts variant (absent: English)
    */
   constructor(moves, parts, variant) {
      this.moves = moves;
      this.parts = parts;
      if (variant !== undefined) this.variant = variant;
   }

   /**
    * Materializes a fresh plain state object of the class shape.
    *
    * @param {Object} parts - the part assignments (client id to Color)
    * @param {string} [variant] - the draughts variant (absent: English)
    * @returns {Object} a plain state object `{ moves: [], parts, variant? }`
    */
   static create(parts, variant) {
      const state = { moves: [], parts };
      if (variant !== undefined) state.variant = variant;
      return state;
   }
}

/**
 * Replays the stored Move Paths over the initial Position of the Room
 * variant, rebuilding the stored Game from its recorded Moves.
 *
 * @param {Object} state - the room session state
 * @param {string[]} state.moves - the recorded Move Paths in play order
 * @param {string} [state.variant] - the draughts variant (absent: English)
 * @returns {Object} the Position reached by replaying the Moves
 */
function positionOf(state) {
   const rules = rulesFor(state.variant);
   let position = rules.createInitialPosition();
   for (const path of state.moves) {
      position = rules.applyMove(position, path);
   }
   return position;
}

export const checkersSessionStore = createSessionStore({
   /**
    * Builds a fresh session for a newly created Room: the host client is
    * seeded as White, and a Russian Room stamps its variant.
    *
    * @param {Object} [options] - the room creation options
    * @param {string} [options.clientId] - the host client id, seeded as White
    * @param {string} [options.variant] - "Russian" selects the Russian variant
    * @returns {Object} the session with its config and initial state
    */
   createSession(options = {}) {
      const parts = {};
      if (options.clientId) {
         parts[options.clientId] = "White";
      }
      /*  the Room variant, absent meaning the English draughts  */
      const variant = options.variant === "Russian" ? "Russian" : undefined;
      const state = SessionState.create(parts, variant);
      return { config: { ...options }, state };
   },

   /**
    * Applies an incremental Move Message to the stored Game, but only when
    * it is authorized and legal: the number is the next one, the sender owns
    * the Color to move, and the Rule Engine accepts the Path.
    *
    * @param {Object} session - the room session
    * @param {Object} [data] - the move message
    * @param {number} data.number - the sequential Move number
    * @param {string} data.clientId - the sender client id
    * @param {string} data.path - the Move Path to validate and apply
    * @returns {void} the state changes only on an accepted Move
    */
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

   /**
    * No-op: the stored Game changes only through validated Moves, never
    * through a wholesale replacement from a client.
    *
    * @returns {void}
    */
   applyFullState() {},

   /**
    * No-op: the Room config is fixed at creation and not changeable by
    * clients.
    *
    * @returns {void}
    */
   applyConfig() {},

   /**
    * Builds the init_state payload sent to a connecting player: it assigns
    * the joiner a part (Color or Spectator) in join order and reports the
    * current game, the part assignments, and the joiner's own part.
    *
    * @param {Object} session - the room session
    * @param {Object} [context] - the join context supplied by the worker
    * @param {string} [context.clientId] - the joining client id
    * @param {string} [context.roomId] - the room id
    * @param {number} [context.playerCount] - the connected player count
    * @param {Object[]} [context.players] - the current roster
    * @returns {Object} the init_state payload
    */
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

   /**
    * Summarizes room metadata for the KV registry entry: the hosting client.
    *
    * @param {Object} [options] - the room creation options
    * @param {string} [options.clientId] - the host client id
    * @returns {Object} the room metadata (hostClientId)
    */
   roomMetadata(options = {}) {
      return { hostClientId: options.clientId ?? null };
   },

   /**
    * Returns the store's presence payload -- the part assignments -- relayed
    * with the roster broadcast, so a seated player authorizes the Moves of
    * a joiner that arrived after its own init_state.
    *
    * @param {Object} session - the room session
    * @returns {Object|null} a copy of the part assignments, or null
    */
   presence(session) {
      const state = session && session.state;
      return state && state.parts ? { ...state.parts } : null;
   },
});
