---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:32
---

# REQS: Functional Requirements (FR)

## GROUP: Game Play {{game-play}}

The playing of a Game on the Board, from its initial Position to its
Result, BECAUSE these requirements jointly make up the rule-enforcing
board both game modes share.

## GROUP: Online Play {{online-play}}

The creating, joining, and synchronizing of Online Games through Rooms,
BECAUSE these requirements jointly connect the devices of remote
participants.

## GROUP: Continuity {{continuity}}

The keeping of an unfinished Local Game across browser sessions,
BECAUSE these requirements jointly protect a Game against an
accidental reload or a closed browser.

## GROUP: Assistance {{assistance}}

The rule explanation and language selection around the Game, BECAUSE
these requirements jointly make the solution usable by players of
different proficiency and language.

## REQUIREMENT: Display Current Position {{show-board}}

-   PRIORITY: MUST
-   GROUP: [[FR.game-play]]

The system MUST display the Board with all Pieces of the current
Position, including which Color is to move, BECAUSE the Players decide
their Moves on this information alone.

## REQUIREMENT: Highlight Legal Target Squares {{highlight-targets}}

-   PRIORITY: MUST
-   GROUP: [[FR.game-play]]
-   DEPENDS-ON: [[FR.show-board]]

When a Player selects a Piece of the Color to move, the system MUST
highlight every Square the Piece can legally reach with its next Step
or Jump, BECAUSE novice Players should not need to know every rule by
heart.

## REQUIREMENT: Execute Legal Move {{perform-move}}

-   PRIORITY: MUST
-   GROUP: [[FR.game-play]]
-   DEPENDS-ON: [[FR.show-board]]

When a Player moves a Piece of the Color to move onto a legal target
Square by tapping or dragging, the system MUST execute the Move
according to the Domain Rules, BECAUSE the solution replaces the
Players' own rule enforcement.

## REQUIREMENT: Reject Illegal Move {{reject-illegal-move}}

-   PRIORITY: MUST
-   GROUP: [[FR.game-play]]
-   DEPENDS-ON: [[FR.perform-move]]

If a Player attempts a Move which the Domain Rules forbid, then the
system MUST keep the Position unchanged, BECAUSE an illegal Move must
never become part of a Game.

## REQUIREMENT: Mark Pieces Obliged to Capture {{mark-capturing-pieces}}

-   PRIORITY: SHOULD
-   GROUP: [[FR.game-play]]
-   DEPENDS-ON: [[FR.show-board]]

While a Capture is mandatory, the system SHOULD mark every Piece of the
Color to move which is able to capture, BECAUSE Players otherwise do
not understand why their Steps are rejected.

## REQUIREMENT: Highlight Last Move {{highlight-last-move}}

-   PRIORITY: SHOULD
-   GROUP: [[FR.game-play]]
-   DEPENDS-ON: [[FR.show-board]]

The system SHOULD highlight the Squares visited by the last Move,
BECAUSE a Player has to recognize the opponent's Move, in particular
when it arrives from a remote device.

## REQUIREMENT: Announce Result {{announce-result}}

-   PRIORITY: MUST
-   GROUP: [[FR.game-play]]

When a Game ends according to the Domain Rules, the system MUST
announce its Result, BECAUSE the Players must not have to work out on
their own that the Game is over.

## REQUIREMENT: Offer Draw {{offer-draw}}

-   PRIORITY: MUST
-   GROUP: [[FR.game-play]]

When a Player offers a draw, the system MUST ask the opponent to accept
or decline the Draw Offer, BECAUSE a draw requires the consent of both
Players.

## REQUIREMENT: Resign Game {{resign-game}}

-   PRIORITY: MUST
-   GROUP: [[FR.game-play]]

When a Player resigns, the system MUST end the Game with the Result
stated by [[RULE:resignation]], BECAUSE a hopeless Game should not have
to be played to its end.

## REQUIREMENT: Start New Local Game {{start-new-game}}

-   PRIORITY: MUST
-   GROUP: [[FR.game-play]]

When a Player requests a new Local Game, the system MUST set up the
initial Position stated by [[RULE:initial-position]], BECAUSE every
Game starts from the same setup.

## REQUIREMENT: Create Room {{create-room}}

-   PRIORITY: MUST
-   GROUP: [[FR.online-play]]

When a Player starts an Online Game, the system MUST create a Room and
present a shareable link to it, BECAUSE the link is the only means by
which the opponent finds the Game.

## REQUIREMENT: Join Room by Link {{join-room}}

-   PRIORITY: MUST
-   GROUP: [[FR.online-play]]
-   DEPENDS-ON: [[FR.create-room]]

When a person opens the link of an existing Room, the system MUST
connect the person to the Room and display its current Position,
BECAUSE joining must not require any further input than opening the
link.

## REQUIREMENT: Reject Unavailable Room {{reject-unknown-room}}

-   PRIORITY: MUST
-   GROUP: [[FR.online-play]]
-   DEPENDS-ON: [[FR.join-room]]

If a person opens the link of a Room which does not exist or has
expired, then the system MUST inform the person and offer to start a
Local Game instead, BECAUSE a stale link must not leave the person on
an empty or broken Board.

## REQUIREMENT: Assign Participant Roles {{assign-participants}}

-   PRIORITY: MUST
-   GROUP: [[FR.online-play]]
-   DEPENDS-ON: [[FR.join-room]]

When a person joins a Room, the system MUST assign a Color or the
Spectator role as stated by [[RULE:color-assignment]] and
[[RULE:color-persistence]], BECAUSE every participant must know which
Pieces, if any, they control.

## REQUIREMENT: Orient Board to Own Color {{orient-board}}

-   PRIORITY: MUST
-   GROUP: [[FR.online-play]]
-   DEPENDS-ON: [[FR.assign-participants]]

While a Player takes part in an Online Game, the system MUST display
the Board with the Player's own Color at the bottom, BECAUSE each
Player expects to see the Board from their own side.

## REQUIREMENT: Relay Move to Room {{relay-move}}

-   PRIORITY: MUST
-   GROUP: [[FR.online-play]]
-   DEPENDS-ON: [[FR.join-room]], [[FR.perform-move]]

When a Player performs a Move in an Online Game, the system MUST
display the Move to all other participants of the Room, BECAUSE all
participants must share the same Position.

## REQUIREMENT: Discard Illegal Remote Move {{discard-illegal-remote-move}}

-   PRIORITY: MUST
-   GROUP: [[FR.online-play]]
-   DEPENDS-ON: [[FR.relay-move]]
-   PREMISES: [[PREMISE:unvalidated-relay]]

If a Move received from the Room is illegal in the current Position or
was not sent by the Player of the Color to move, then the system MUST
discard it, BECAUSE a manipulated client must not corrupt the Game of
the others.

## REQUIREMENT: Show Opponent Presence {{show-opponent-presence}}

-   PRIORITY: SHOULD
-   GROUP: [[FR.online-play]]
-   DEPENDS-ON: [[FR.join-room]]

The system SHOULD indicate whether the opponent of an Online Game is
currently connected to the Room, BECAUSE a Player otherwise waits in
vain for a Move of an opponent who has left.

## REQUIREMENT: List Own Rooms {{list-own-rooms}}

-   PRIORITY: SHOULD
-   GROUP: [[FR.online-play]]
-   DEPENDS-ON: [[FR.create-room]]
-   PREMISES: [[PREMISE:room-lifetime]]

The system SHOULD list the unexpired Rooms the device has created or
joined, for rejoining them, BECAUSE a Player who closed the browser
must not depend on finding the original link again.

## REQUIREMENT: Save Local Game {{save-local-game}}

-   PRIORITY: MUST
-   GROUP: [[FR.continuity]]
-   DEPENDS-ON: [[FR.perform-move]]

When a Move is performed in a Local Game, the system MUST persist the
Game on the device, BECAUSE a reload or a closed browser must not lose
the Game.

## REQUIREMENT: Resume Local Game {{resume-local-game}}

-   PRIORITY: MUST
-   GROUP: [[FR.continuity]]
-   DEPENDS-ON: [[FR.save-local-game]]

When the app starts while an unfinished persisted Local Game exists,
the system MUST offer to resume it, BECAUSE persisting a Game is only
useful when the Players can continue it.

## REQUIREMENT: Show Game Rules {{show-rules}}

-   PRIORITY: SHOULD
-   GROUP: [[FR.assistance]]

When a Player opens the help, the system SHOULD present a summary of
the Domain Rules, BECAUSE players new to the chosen rule set have to
learn it without leaving the app.

## REQUIREMENT: Bilingual User Interface {{switch-language}}

-   PRIORITY: MUST
-   GROUP: [[FR.assistance]]

The system MUST present all user interface texts in English or German,
as selected by the user, BECAUSE the target audience includes players
not fluent in English.
