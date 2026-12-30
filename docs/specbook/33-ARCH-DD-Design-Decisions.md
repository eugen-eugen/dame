---
Created:  2026-12-24 23:32
Modified: 2026-12-30 23:48
---

# ARCH: Design Decisions (DD)

## DECISION: Reuse Multiplay Rooms for Online Play {{reuse-multiplay}}

-   STATUS: Accepted
-   DRIVEN-BY: [[NR.architecture-alignment]], [[NR.zero-hosting-cost]],
    [[NR.move-latency]], [[PREMISE:multiplay-fits]]
-   AFFECTS: [[FV.online-adapter]], [[FV.game-server]],
    [[FV.session-store]], [[NODE:game-server-node]]
-   DECIDES: [[TS.Client.multiplay-client]],
    [[TS.Server.multiplay-server]]
-   ALTERNATIVES: bespoke WebSocket server, WebRTC peer-to-peer
    connection, REST polling backend
-   WHEN: Online Games need Rooms reachable by a link, a low-latency
    channel between two devices, and a shared copy of the Game. The
    puzzle project already operates the game-agnostic multiplay library
    for exactly this on the free tier of Cloudflare, and the solution
    has to follow the puzzle architecture.
-   WHAT: We build the server as a thin Cloudflare Worker from
    `createMultiplayWorker` with a checkers-specific session store, and the
    client adapter on `createRoomClient`, without modifying multiplay.
-   WHY: Multiplay already solves Room lifecycle, WebSocket relay,
    roster, and Room registry, so the checkers-specific code shrinks to the
    session shape and the Move handling. A bespoke server duplicates
    this work, WebRTC still needs a signaling server and fails behind
    restrictive NATs, and REST polling misses the latency target.
-   CONSEQUENCES: Online play inherits the limits of multiplay: Rooms
    expire one hour after creation, and every Move is relayed before
    any validation. Changes needed in multiplay have to stay
    compatible with the puzzle project.

## DECISION: Validate Moves at Every Receiver with a Shared Rule Engine {{shared-rule-engine}}

-   STATUS: Accepted
-   DRIVEN-BY: [[PREMISE:unvalidated-relay]],
    [[NR.architecture-alignment]], [[NR.rule-coverage]]
-   AFFECTS: [[FV.rule-engine]], [[FV.online-adapter]],
    [[FV.session-store]]
-   ALTERNATIVES: server-authoritative validation through an extended
    multiplay, no validation of received Moves
-   WHEN: Multiplay relays every Move unconditionally, and its session
    store hook neither receives the sender identity nor can reject a
    Move. Extending multiplay contradicts its reuse without change,
    while trusting all clients lets a manipulated client corrupt the
    Game of the others.
-   WHAT: We implement the Domain Rules once as a pure ES module used by
    the client and the Checkers Session Store. Every receiving client
    discards a Move that is illegal or not sent by the Player of the
    Color to move (identified by the sender `clientId` the relay adds),
    and the session store applies only legal Moves to the stored Game.
-   WHY: Validating at every receiver keeps all honest participants and
    the stored Game consistent without changing multiplay, and the single
    rule implementation rules out diverging verdicts of client and
    server. The trade-off knowingly accepted is that a manipulated
    client still sends illegal Moves, which are merely ignored.
-   CONSEQUENCES: The Rule Engine must not depend on DOM or browser
    APIs. The session store cannot verify the sender of a Move, so it
    relies on the sender `clientId` contained in the Move payload,
    which a manipulated client can forge.

## DECISION: Plain JavaScript PWA Without UI Framework {{vanilla-pwa}}

-   STATUS: Accepted
-   DRIVEN-BY: [[NR.architecture-alignment]],
    [[NR.offline-availability]], [[NR.browser-compatibility]]
-   AFFECTS: [[FV.dame-client]], [[FV.offline-cache]]
-   DECIDES: [[TS.Client.vite]], [[TS.Client.service-worker]],
    [[TS.Common.javascript]]
-   ALTERNATIVES: React, Vue, Svelte, TypeScript, native mobile apps
-   WHEN: The client consists of one Board, a control bar, and a few
    dialogs. It has to run offline and in all current browsers, and the
    puzzle project builds the same kind of client as plain ES modules
    bundled by Vite.
-   WHAT: We write the client as plain ES modules without UI framework,
    bundled by Vite and made offline-capable by a service worker and a
    web app manifest.
-   WHY: The small user interface gains little from a framework, while
    plain modules keep the bundle small, the offline cache simple, and
    the code aligned with the puzzle project and multiplay. TypeScript
    would add type safety but break the alignment with both projects.
    Native apps contradict starting a Game from a link without
    installation.
-   CONSEQUENCES: State changes have to be propagated to the DOM by
    hand, which the Game Controller and the Board View keep in one
    place.

## DECISION: Render the Board as a Responsive DOM Grid {{dom-board}}

-   STATUS: Accepted
-   DRIVEN-BY: [[NR.small-screen]], [[NR.browser-compatibility]]
-   AFFECTS: [[FV.board-view]]
-   ALTERNATIVES: HTML canvas, single SVG drawing
-   WHEN: The Board has a fixed 8x8 layout which has to fit a 360 CSS
    pixel wide screen, react to taps and drags on single Squares, and
    flip for the Black Player. The puzzle project renders freely placed
    pieces with canvases, which a fixed grid does not need.
-   WHAT: We render the Board as a CSS grid of 64 square DOM elements
    sized relative to the viewport, with each Piece as a DOM element in
    its Square, and flip the Board by reversing the grid order.
-   WHY: A DOM grid scales with CSS alone, gets hit testing, focus, and
    accessibility from the browser, and keeps highlights as CSS
    classes. A canvas needs own hit testing and redraw logic, and an
    SVG drawing offers no advantage for a static grid.

## DECISION: Anonymous Participation Without Accounts {{no-accounts}}

-   STATUS: Accepted
-   DRIVEN-BY: [[NR.data-minimization]]
-   AFFECTS: [[DM.Participant]], [[FV.online-adapter]]
-   ALTERNATIVES: login with an OAuth identity provider, email-based
    accounts
-   WHEN: Online play needs to recognize a returning device to restore
    its Color, while the solution must not collect personal data and
    joining must not require any input beyond opening a link.
-   WHAT: We identify devices only by the random, persistent client
    identity of multiplay and show randomly generated player names.
-   WHY: A device identity suffices to restore Colors and list own
    Rooms, and needs neither registration nor consent dialogs. Accounts
    would add friction to the invitation link and bring personal data
    and their legal obligations.
-   CONSEQUENCES: A Player switching devices or clearing the browser
    storage loses the assignment to running Online Games.

## DECISION: Communicate Between Client Modules Through Named Events {{event-messaging}}

-   STATUS: Accepted
-   DRIVEN-BY: [[NR.architecture-alignment]]
-   AFFECTS: [[FV.game-controller]], [[FV.board-view]],
    [[FV.online-adapter]], [[FV.app-shell]]
-   ALTERNATIVES: passing callback handlers into the module factories,
    a shared global event bus
-   WHEN: The client modules cooperate -- the Online Adapter seeds the
    Game Controller and reports the player presence, the Board View
    gates its input by the turn, and the Online dialog offers rejoining
    -- and the puzzle project wires such cooperation by registering
    listeners for named events instead of threading callbacks through
    the factories.
-   WHAT: Every participating module announces its signals as named
    events from a central catalogue (`EVENTS`) through a small in-module
    emitter, and consumers register listeners for the events they care
    about, so no factory receives callback handlers.
-   WHY: Named events keep the modules loosely coupled -- each knows the
    event names it announces or listens for, not the concrete
    collaborators -- and mirror the puzzle project, while a global event
    bus would hide the communication and passed callbacks would couple
    the factories to their callers.
-   CONSEQUENCES: The event names form a single source of truth that
    both emitters and listeners import, and a component's public
    interface gains an `on` method beside its actions.

## DECISION: Represent State Sets with Shared Named Classes {{named-state-constants}}

-   STATUS: Accepted
-   DRIVEN-BY: [[NR.architecture-alignment]]
-   AFFECTS: [[FV.game-controller]], [[FV.board-view]],
    [[FV.rule-engine]], [[FV.local-persistence]],
    [[FV.online-adapter]], [[FV.session-store]], [[FV.app-shell]]
-   ALTERNATIVES: repeated string literals, module-local constant
    objects, numeric enums
-   WHEN: Finite state and domain-value sets are consumed across client,
    shared, and server modules, including game lifecycle, game mode and
    result, variants, colors and room parts, and dialog visibility. The
    same game lifecycle status is used in persistence and room payloads.
-   WHAT: We define a named class with a static constant for each value
    set in `shared/constants/states.js`, and re-export those classes
    through `client/js/constants/states.js` for client modules. The
    classes cover `GameStatus`, `GameMode`, `GameResult`, `GameVariant`,
    `Color`, `RoomPart`, and `DialogState`; room payloads use `GameStatus`
    directly, representing an active game as `InProgress`.
-   WHY: Named constants make state comparisons explicit and searchable
    across the layers, and separate classes distinguish concepts whose
    values may coincide. A shared source avoids duplicating definitions
    or introducing a client dependency into shared or server code, while
    retaining existing boundary values avoids breaking saved games and
    room messages.
-   CONSEQUENCES: New values belong in their owning class, and persisted
    status strings remain compatibility contracts. Room payloads now
    represent an active game as `InProgress` instead of `Ongoing`; client
    adoption still maps any non-`Finished` room status to `InProgress`.
    JavaScript does not enforce class membership, so boundary validation
    remains explicit.
