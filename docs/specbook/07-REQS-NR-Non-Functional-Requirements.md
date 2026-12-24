---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:32
---

# REQS: Non-Functional Requirements (NR)

## REQUIREMENT: Puzzle Architecture Alignment {{architecture-alignment}}

-   PRIORITY: MUST
-   CATEGORY: Constraint
-   PREMISES: [[PREMISE:multiplay-fits]]
-   METRIC: The repository consists of the top-level directories
    `client/`, `server/`, and `bot/` mirroring the puzzle project, and
    online play runs on an unmodified release of the multiplay library.

The solution MUST follow the client, server, and bot architecture of
the puzzle project, including its multiplay-based online play, BECAUSE
both projects are maintained by the same person and share the
multiplayer infrastructure.

## REQUIREMENT: Remote Move Propagation Latency {{move-latency}}

-   PRIORITY: MUST
-   CATEGORY: Performance
-   QUALIFIES: [[FR.relay-move]]
-   METRIC: p95 time from performing a Move until its display on the
    opponent's device <= 1 s, with both devices on 4G mobile networks
    in Europe.

The solution MUST propagate a Move to the other participants of a Room
within the latency stated by the metric, BECAUSE a longer delay makes
the opponent doubt whether the Move was made at all.

## REQUIREMENT: Small Screen Playability {{small-screen}}

-   PRIORITY: MUST
-   CATEGORY: Usability
-   QUALIFIES: [[FR.show-board]], [[FR.perform-move]]
-   METRIC: All 64 Squares are fully visible and operable without
    scrolling or zooming at a viewport of 360 x 640 CSS pixels in
    portrait orientation.

The solution MUST be fully playable on smartphone screens, BECAUSE
remote Players typically play on their phones.

## REQUIREMENT: Offline Availability {{offline-availability}}

-   PRIORITY: MUST
-   CATEGORY: Reliability
-   QUALIFIES: [[FR.start-new-game]], [[FR.perform-move]],
    [[FR.resume-local-game]]
-   METRIC: All steps of the use cases of a Local Game succeed with the
    network disabled after one prior visit of the app.

The solution MUST allow playing a Local Game without network
connection, BECAUSE a Local Game needs no remote party and is often
played where connectivity is poor (e.g. while travelling).

## REQUIREMENT: Browser Compatibility {{browser-compatibility}}

-   PRIORITY: MUST
-   CATEGORY: Compatibility
-   METRIC: All use cases pass on the latest two major versions of
    Chrome, Edge, Firefox, and Safari, on desktop and on mobile.

The solution MUST run in all widespread current browsers without
installation, BECAUSE the opponent invited by a link uses whatever
browser is at hand.

## REQUIREMENT: Personal Data Minimization {{data-minimization}}

-   PRIORITY: MUST
-   CATEGORY: Compliance
-   METRIC: Zero account, contact, or free-text identity fields in the
    client storage and the server state, verified by review of the Data
    Model.

The solution MUST NOT collect personal data beyond a random device
identifier and a generated player name, BECAUSE avoiding personal data
avoids GDPR obligations of a private, non-commercial project.

## REQUIREMENT: Zero Hosting Cost {{zero-hosting-cost}}

-   PRIORITY: MUST
-   CATEGORY: Constraint
-   PREMISES: [[PREMISE:free-hosting]]
-   METRIC: Monthly hosting cost = 0 EUR within the free tiers of the
    hosting providers.

The solution MUST operate without recurring hosting costs, BECAUSE it
is a private, non-commercial project without a hosting budget.

## REQUIREMENT: Rule Engine Test Coverage {{rule-coverage}}

-   PRIORITY: SHOULD
-   CATEGORY: Maintainability
-   QUALIFIES: [[FR.perform-move]], [[FR.reject-illegal-move]],
    [[FR.discard-illegal-remote-move]]
-   METRIC: Line coverage of the rule engine >= 90 % by automated tests,
    measured on every build.

The rule enforcement of the solution SHOULD be covered by automated
tests as stated by the metric, BECAUSE a rule defect silently corrupts
every Game played afterwards.
