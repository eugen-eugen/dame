---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:46
---

# ARCH: Technology Stack (TS)

## TIER: Client

The products running in or building the browser application, BECAUSE
the client tier is built and deployed independently of the server.

### COMPONENT: Build Tool {{vite}}

-   PRODUCT: Vite
-   ALTERNATIVES: webpack, Parcel
-   LICENSE: MIT
-   PHASE: Build-Time
-   COVERAGE: Build, Tooling
-   USED-BY: [[FV.app-shell]]

Vite serves the client during development and bundles it for
deployment, BECAUSE the puzzle project uses it with the same
configuration pattern.

### COMPONENT: Multiplayer Client {{multiplay-client}}

-   PRODUCT: multiplay client module (`github:eugen-eugen/multiplay`)
-   LICENSE: MIT
-   PHASE: Run-Time
-   COVERAGE: Client Networking, Dialog Communication
-   USED-BY: [[FV.online-adapter]]

The multiplay client module provides the Room creation and joining, the
WebSocket channel, and the persistent client identity, BECAUSE it is
the client half of the multiplayer library shared with the puzzle
project.

### COMPONENT: Browser Storage {{browser-storage}}

-   PRODUCT: Web Storage API (`localStorage`)
-   ALTERNATIVES: IndexedDB
-   PHASE: Run-Time
-   COVERAGE: State Persistence
-   USED-BY: [[FV.local-persistence]]

The browser storage keeps the current Local Game as a small JSON
document, BECAUSE a Game of at most a few hundred Moves fits easily
into it, while IndexedDB pays off only for the large image data of the
puzzle project.

### COMPONENT: Offline Support {{service-worker}}

-   PRODUCT: Service Worker API and Web App Manifest
-   PHASE: Run-Time
-   COVERAGE: Environment Detection
-   USED-BY: [[FV.offline-cache]]

The service worker caches the client assets and the manifest makes the
app installable, BECAUSE both are the standard browser means for an
offline-capable progressive web app.

### COMPONENT: Internationalization {{i18n}}

-   PRODUCT: JSON locale files with an in-house i18n module
-   LICENSE: in-house
-   PHASE: Run-Time
-   COVERAGE: Interface Internationalization
-   USED-BY: [[FV.app-shell]]

Dynamically loaded `en.json` and `de.json` files provide all user
interface texts, BECAUSE the puzzle project's lightweight i18n module
suffices for two languages without a library.

### COMPONENT: Client Test Framework {{vitest}}

-   PRODUCT: Vitest with jsdom
-   ALTERNATIVES: Jest
-   LICENSE: MIT
-   PHASE: Build-Time
-   COVERAGE: Testing
-   USED-BY: [[FV.rule-engine]], [[FV.game-controller]]

Vitest runs the unit tests of the client including the Rule Engine and
measures their coverage, BECAUSE it integrates with Vite without
further configuration.

## TIER: Server

The products running or deploying the game server, BECAUSE the server
tier runs on the Cloudflare edge separately from the static client.

### COMPONENT: Serverless Runtime {{cloudflare-workers}}

-   PRODUCT: Cloudflare Workers
-   ALTERNATIVES: Node.js server on a virtual machine, Deno Deploy
-   LICENSE: commercial
-   PHASE: Run-Time
-   COVERAGE: Server Networking, Request Processing
-   USED-BY: [[FV.game-server]]

The Worker runtime executes the Game Server close to the Players,
BECAUSE the multiplay server is built for it.

### COMPONENT: Room State Store {{durable-objects}}

-   PRODUCT: Cloudflare Durable Objects (SQLite-backed)
-   LICENSE: commercial
-   PHASE: Run-Time
-   COVERAGE: Session Handling, Database Access
-   USED-BY: [[FV.game-server]], [[FV.session-store]]

One Durable Object per Room holds its WebSocket connections and
persists its session state, BECAUSE the multiplay server keeps every
Room in exactly one such object.

### COMPONENT: Room Registry {{workers-kv}}

-   PRODUCT: Cloudflare Workers KV
-   LICENSE: commercial
-   PHASE: Run-Time
-   COVERAGE: Database Access
-   USED-BY: [[FV.game-server]]

Workers KV keeps the recent Rooms and the Rooms per client identity,
BECAUSE the multiplay server lists a device's own Rooms from it.

### COMPONENT: Multiplayer Server {{multiplay-server}}

-   PRODUCT: multiplay server module (`multiplay/server`)
-   LICENSE: MIT
-   PHASE: Run-Time
-   COVERAGE: Session Handling, Server Networking
-   USED-BY: [[FV.game-server]], [[FV.session-store]]

The multiplay server module provides the Worker, the Room Durable
Object, the wire protocol, and the session store contract, BECAUSE it
is the server half of the multiplayer library shared with the puzzle
project.

### COMPONENT: Deployment Tool {{wrangler}}

-   PRODUCT: Wrangler CLI
-   PHASE: Build-Time, Operate-Time
-   COVERAGE: Build, Installation, Upgrade, Logging

Wrangler bundles and deploys the Worker with its Durable Object and KV
bindings from `server/wrangler.toml`, BECAUSE it is the official
deployment tool of Cloudflare Workers.

### COMPONENT: Server Test Runner {{node-test}}

-   PRODUCT: Node.js test runner (`node --test`)
-   PHASE: Build-Time
-   COVERAGE: Testing
-   USED-BY: [[FV.session-store]]

The built-in Node.js test runner tests the Checkers Session Store, BECAUSE
the puzzle server and the multiplay library test the same way without
extra dependencies.

## TIER: Common

The products used on several tiers alike, BECAUSE a product shared by
client and server is listed once.

### COMPONENT: Programming Language {{javascript}}

-   PRODUCT: JavaScript (ECMAScript modules)
-   ALTERNATIVES: TypeScript
-   PHASE: Build-Time, Run-Time
-   USED-BY: [[FV.rule-engine]], [[FV.game-controller]],
    [[FV.session-store]]

All client and server code is written as plain ECMAScript modules,
BECAUSE the puzzle project and the multiplay library are written this
way and the Rule Engine module runs unchanged in the browser and in the
Worker.

### COMPONENT: UI Bot {{playwright-bot}}

-   PRODUCT: Python 3 with Playwright
-   ALTERNATIVES: Playwright for Node.js
-   LICENSE: Apache-2.0
-   PHASE: Build-Time
-   COVERAGE: Testing

The bot in `bot/` drives a visible browser and plays random legal Moves
through the user interface, in Local Games and in Rooms, BECAUSE this
mirrors the puzzle project's random bot and exercises the client end to
end.

### COMPONENT: CI Pipeline {{github-actions}}

-   PRODUCT: GitHub Actions
-   PHASE: Build-Time, Operate-Time
-   COVERAGE: Build, Testing, Upgrade

GitHub Actions runs the tests and publishes the built client on every
push to `main`, BECAUSE the puzzle project deploys the same way.
