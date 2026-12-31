import { DialogState } from "../constants/states.js";

/**
 * Creates a small state machine which owns its current state and dispatches
 * registered transition handlers.
 *
 * @param {string|boolean} initialState - the initial state
 * @returns {Object} transition registration and dispatch operations
 */
export function createStateMachine(initialState) {
   let currentState = initialState;
   const transitions = [];

   /**
    * Registers a handler for a state transition.
    *
    * @param {Object} transition - the transition configuration
    * @param {string|boolean} transition.fromState - the required starting state
    * @param {string|boolean} transition.toState - the resulting state
    * @param {Function} transition.handler - the transition handler
    * @param {Function} [transition.condition] - a predicate for selecting this route
    * @returns {void}
    */
   function registerTransition({ fromState, toState, handler, condition = () => true }) {
      if (typeof handler !== "function") {
         throw new TypeError("A transition handler is required");
      }
      if (typeof condition !== "function") {
         throw new TypeError("A transition condition must be a function");
      }
      transitions.push({ fromState, toState, handler, condition });
   }

   /**
    * Validates and dispatches a transition, updating the owned state.
    *
    * @param {string|boolean} fromState - the expected current state
    * @param {string|boolean} toState - the requested next state
    * @param {*} detail - optional information passed to the handler
    * @returns {*} the handler's return value
    */
   function transition(fromState, toState, detail) {
      if (currentState !== fromState) {
         throw new Error(`Cannot transition from ${fromState}: current state is ${currentState}`);
      }
      const candidates = transitions.filter(
         (candidate) => candidate.fromState === fromState && candidate.toState === toState,
      );
      const matches = candidates.filter(
         (candidate) =>
            candidate.condition({ fromState, toState, detail }) === true,
      );
      if (matches.length !== 1) {
         const reason =
            matches.length === 0
               ? candidates.length === 0
                  ? "no handler registered"
                  : "no transition condition matched"
               : "transition is ambiguous";
         throw new Error(`Cannot transition ${fromState} -> ${toState}: ${reason}`);
      }

      const [registered] = matches;
      currentState = toState;
      try {
         return registered.handler({ fromState, toState, detail });
      } catch (error) {
         currentState = fromState;
         throw error;
      }
   }

   /**
    * Hydrates the machine from a stored state without dispatching a transition.
    *
    * @param {string|boolean} state - the state to restore
    * @returns {void}
    */
   function restore(state) {
      currentState = state;
   }

   return {
      registerTransition,
      transition,
      restore,
      get currentState() {
         return currentState;
      },
   };
}

/**
 * Wraps a native dialog with a state machine that also observes Escape closes.
 *
 * @param {HTMLDialogElement} dialog - the native dialog to control
 * @returns {Object} state-aware show and close operations
 */
export function createDialogStateMachine(dialog) {
   const machine = createStateMachine(dialog.open ? DialogState.OPEN : DialogState.CLOSED);

   machine.registerTransition({
      fromState: DialogState.CLOSED,
      toState: DialogState.OPEN,
      handler: () => dialog.showModal(),
   });
   machine.registerTransition({
      fromState: DialogState.OPEN,
      toState: DialogState.CLOSED,
      handler: () => dialog.close(),
      condition: ({ detail }) => detail.source === "programmatic",
   });
   machine.registerTransition({
      fromState: DialogState.OPEN,
      toState: DialogState.CLOSED,
      handler: () => {},
      condition: ({ detail }) => detail.source === "native",
   });

   dialog.addEventListener("close", () => {
      if (machine.currentState === DialogState.OPEN && !dialog.open) {
         machine.transition(DialogState.OPEN, DialogState.CLOSED, { source: "native" });
      }
   });

   return {
      show() {
         if (machine.currentState === DialogState.CLOSED) {
            machine.transition(DialogState.CLOSED, DialogState.OPEN);
         }
      },
      close() {
         if (machine.currentState === DialogState.OPEN) {
            machine.transition(DialogState.OPEN, DialogState.CLOSED, { source: "programmatic" });
         }
      },
      get currentState() {
         return machine.currentState;
      },
   };
}
