---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:46
---

# ARCH: Functionality View (FV)

## COMPONENT: Checkers Client {{dame-client}}

-   KIND: Subsystem

The browser application in `client/` owns everything a Player sees and
does, from rendering the Board to persisting a Local Game and talking
to the Room, BECAUSE a Local Game must work entirely without the server.

## COMPONENT: Rule Engine {{rule-engine}}

-   KIND: Module
-   PART-OF: [[FV.dame-client]]
-   REALIZES: [[FR.perform-move]], [[FR.reject-illegal-move]],
    [[FR.highlight-targets]], [[FR.mark-capturing-pieces]],
    [[FR.announce-result]]

The Rule Engine owns the Domain Rules: it computes the legal Moves of a
Position, applies a Move to a Position, and derives the Result. It is a
pure, side-effect-free ES module without DOM or network access, which
the Game Server imports as well, BECAUSE one rule implementation for
client and server keeps both from ever judging a Move differently.

## COMPONENT: Game Controller {{game-controller}}

-   KIND: Component
-   PART-OF: [[FV.dame-client]]
-   REALIZES: [[FR.perform-move]], [[FR.start-new-game]],
    [[FR.offer-draw]], [[FR.resign-game]], [[FR.announce-result]]
-   OWNS: [[DM.Game]], [[DM.Position]], [[DM.Piece]], [[DM.Move]]
-   DEPENDS-ON: [[FV.rule-engine]], [[FV.local-persistence]],
    [[FV.online-adapter]]

The Game Controller owns the state of the current Game: it accepts the
Moves, Draw Offers, and Resignations of the local Player, applies them
through the Rule Engine, and hands them to the Local Persistence or the
Online Adapter, BECAUSE game state transitions need a single owner
independent of rendering and transport.

## COMPONENT: Board View {{board-view}}

-   KIND: Component
-   PART-OF: [[FV.dame-client]]
-   REALIZES: [[FR.show-board]], [[FR.highlight-targets]],
    [[FR.mark-capturing-pieces]], [[FR.highlight-last-move]],
    [[FR.orient-board]]
-   DEPENDS-ON: [[FV.game-controller]]

The Board View renders the Position and turns taps and drags into Move
requests to the Game Controller, highlighting legal targets, obliged
Pieces, and the last Move, BECAUSE rendering and input handling change
for other reasons than the game logic.

## COMPONENT: Local Persistence {{local-persistence}}

-   KIND: Module
-   PART-OF: [[FV.dame-client]]
-   REALIZES: [[FR.save-local-game]], [[FR.resume-local-game]]

The Local Persistence stores the current Local Game in the browser
storage after every Move and loads it on start, BECAUSE storage access
is a separate concern from the game logic.

## COMPONENT: Online Adapter {{online-adapter}}

-   KIND: Connector
-   PART-OF: [[FV.dame-client]]
-   REALIZES: [[FR.create-room]], [[FR.join-room]],
    [[FR.reject-unknown-room]], [[FR.relay-move]],
    [[FR.discard-illegal-remote-move]], [[FR.show-opponent-presence]],
    [[FR.list-own-rooms]]
-   DEPENDS-ON: [[FV.game-server]], [[FV.rule-engine]]

The Online Adapter connects the client to a Room through the multiplay
client module: it creates and joins Rooms, sends local Moves, and
validates every received Move with the Rule Engine and the sender's
assigned Color before handing it to the Game Controller, BECAUSE the
checkers-specific glue on top of the game-agnostic transport belongs in one
place, as in the puzzle project's network manager.

## COMPONENT: App Shell {{app-shell}}

-   KIND: Component
-   PART-OF: [[FV.dame-client]]
-   REALIZES: [[FR.resume-local-game]], [[FR.show-rules]],
    [[FR.switch-language]], [[FR.reject-unknown-room]]
-   DEPENDS-ON: [[FV.game-controller]], [[FV.local-persistence]],
    [[FV.online-adapter]]

The App Shell bootstraps the client, evaluates the Room link in the
URL, and provides the control bar, the dialogs (resume, online, help,
result), and the English and German texts, BECAUSE application startup
and dialogs are shared by both game modes.

## COMPONENT: Offline Cache {{offline-cache}}

-   KIND: Component
-   PART-OF: [[FV.dame-client]]

The Offline Cache is a service worker caching all client assets on the
first visit and serving them without network afterwards, BECAUSE a
Local Game must start without network access.

## COMPONENT: Checkers Server {{dame-server}}

-   KIND: Subsystem

The Cloudflare Worker in `server/` owns the Rooms of Online Games,
BECAUSE remote devices need a common, persistent point of contact.

## COMPONENT: Game Server {{game-server}}

-   KIND: Service
-   PART-OF: [[FV.dame-server]]
-   REALIZES: [[FR.create-room]], [[FR.join-room]], [[FR.relay-move]],
    [[FR.list-own-rooms]]
-   OWNS: [[DM.Room]], [[DM.Participant]]
-   DEPENDS-ON: [[FV.session-store]]

The Game Server is the worker built by the multiplay library: it
creates Rooms, accepts WebSocket connections, keeps the roster of
participants, relays every Move to the other participants, and expires
Rooms after one hour, BECAUSE this game-agnostic part is reused from
the multiplay library unchanged.

## COMPONENT: Checkers Session Store {{session-store}}

-   KIND: Module
-   PART-OF: [[FV.game-server]]
-   REALIZES: [[FR.assign-participants]],
    [[FR.discard-illegal-remote-move]]
-   DEPENDS-ON: [[FV.rule-engine]]

The Checkers Session Store plugs the checkers-specific session shape into the
multiplay server: it assigns the Colors and the Spectator part on
joining and applies a received Move to the stored Game only if the
Rule Engine accepts it, BECAUSE multiplay expects each game to supply
its own session store, as the puzzle session store does.
