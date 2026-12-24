---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:32
---

# REQS: Solution Premises (SP)

## PREMISE: Multiplay Fits a Turn-Based Game {{multiplay-fits}}

-   TYPE: Assumption
-   FAILURE-LIKELIHOOD: Low
-   FAILURE-IMPACT: High
-   CONSEQUENCE: The multiplay library has to be extended, which also
    affects the puzzle project sharing it, before online play works.

The room lifecycle, move relay, player roster, and room registry of the
game-agnostic multiplay library suffice for a two-player turn-based
game without modification, BECAUSE multiplay explicitly targets similar
browser games and only expects the game to supply its session state
shape.

## PREMISE: Relay Forwards Unvalidated Moves {{unvalidated-relay}}

-   TYPE: Risk
-   FAILURE-LIKELIHOOD: Low
-   FAILURE-IMPACT: Medium
-   CONSEQUENCE: The opponent and the spectators see an illegal Position
    or a Move performed by someone not entitled to it.
-   MITIGATION: Every receiving client and the room session store check
    each received Move against the Domain Rules and discard illegal
    ones.

A manipulated client sends an illegal Move into a Room, BECAUSE the
multiplay server broadcasts every move message unconditionally and
passes no sender identity to the session store.

## PREMISE: Online Games Finish Within One Hour {{room-lifetime}}

-   TYPE: Assumption
-   FAILURE-LIKELIHOOD: Medium
-   FAILURE-IMPACT: Medium
-   CONSEQUENCE: An Online Game still running one hour after its Room
    was created is lost, including its Position.

An Online Game is finished within one hour after its Room was created,
BECAUSE the multiplay server deletes every room and its state one hour
after creation.

## PREMISE: Free Hosting Tiers Remain Available {{free-hosting}}

-   TYPE: Dependency
-   FAILURE-LIKELIHOOD: Low
-   FAILURE-IMPACT: High
-   CONSEQUENCE: The solution incurs recurring hosting costs or loses
    online play until it is moved to another provider.

GitHub Pages and the Cloudflare Workers platform (Workers, Durable
Objects, Workers KV) keep offering free tiers sufficient for the
solution, BECAUSE the solution is a private, non-commercial project
without a hosting budget.
