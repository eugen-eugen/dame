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
