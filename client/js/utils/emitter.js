/*  The Event Emitter: the minimal in-module publish/subscribe mechanism
    the client components use for their event-based communication -- a
    component announces a named event and its consumers register
    listeners for the events they care about, instead of callback
    handlers being passed into the factories
    ([[DECISION:event-messaging]]).  */

/*  Creates a fresh emitter: `on(event, handler)` registers a listener,
    `emit(event, detail)` announces the event to its listeners.  */
export function createEmitter() {
   const handlers = new Map();

   function on(event, handler) {
      if (!handlers.has(event)) {
         handlers.set(event, []);
      }
      handlers.get(event).push(handler);
   }

   function emit(event, detail) {
      for (const handler of handlers.get(event) ?? []) handler(detail);
   }

   return { on, emit };
}
