---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:32
---

# ARCH: Deployment View (DV)

## TIER: Client

-   LOCATION: The Players' and Spectators' own devices
-   STACK: [[TS.Client]]

The client tier runs the browser application on the participants'
devices, BECAUSE a Local Game runs there completely.

## TIER: Server

-   LOCATION: GitHub Pages and the Cloudflare edge
-   STACK: [[TS.Server]]

The server tier hosts the static client files and runs the game server,
BECAUSE both are reached by the client tier over the Internet only.

## NODE: Player Device {{player-device}}

-   KIND: Device
-   TIER: [[DV.Client]]
-   PLATFORM: Current desktop or mobile web browser
-   HOSTS: [[FV.dame-client]]
-   INSTANCES: 1 per participant
-   CONNECTS-TO: [[NODE:static-hosting]], [[NODE:game-server-node]]

The browser of a participant runs the complete client, BECAUSE the
solution must not require any installation.

## NODE: Static Hosting {{static-hosting}}

-   KIND: Managed
-   TIER: [[DV.Server]]
-   PLATFORM: GitHub Pages
-   INSTANCES: 1

GitHub Pages serves the built client files from the `release` branch,
BECAUSE it is free of charge and already serves the puzzle project.

## NODE: Game Server Worker {{game-server-node}}

-   KIND: Function
-   TIER: [[DV.Server]]
-   PLATFORM: Cloudflare Workers with Durable Objects
-   HOSTS: [[FV.dame-server]]
-   INSTANCES: 0..n on demand, 1 Durable Object per Room
-   CONNECTS-TO: [[NODE:room-registry]]

The Cloudflare Worker runs the Game Server with one Durable Object per
Room, BECAUSE the multiplay server is built for this platform.

## NODE: Room Registry {{room-registry}}

-   KIND: Managed
-   TIER: [[DV.Server]]
-   PLATFORM: Cloudflare Workers KV
-   INSTANCES: 1 namespace

The KV namespace stores the recent Rooms and the Rooms per client
identity, BECAUSE the multiplay server expects it as `ROOM_REGISTRY`
binding.
