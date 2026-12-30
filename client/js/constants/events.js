/*  The catalogue of the named events the client components announce
    and subscribe to: the event-based communication of the client has a
    single source of truth for its event names, so emitters and
    listeners never drift apart ([[DECISION:event-messaging]]).  */

export const EVENTS = {
   /*  The Game Controller announces a changed Game state and an
      abandoned unfinished Game.  */
   CHANGE: "change",
   ABANDON: "abandon",
   /*  The Online Adapter announces an adopted Room (the game seeded
      and the own Color kept) and a changed player presence.  */
   INIT: "init",
   PRESENCE: "presence",
   /*  The Online Adapter announces a turn: the local person may or may
      not play, carried as `{ canPlay }`.  */
   TURN: "turn",
   /*  The Online dialog announces the rejoin of one of the own Rooms,
      carried as the Room id.  */
   REJOIN: "rejoin",
};
