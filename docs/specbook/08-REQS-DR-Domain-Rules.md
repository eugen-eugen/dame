---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:46
---

# REQS: Domain Rules (DR)

## RULE: Initial Position {{initial-position}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:Position]], [[TERM:Board]], [[TERM:Man]],
    [[TERM:Color]], [[TERM:Square]]
-   CONSTRAINS: [[FR.start-new-game]]

The initial Position of a Game MUST hold 12 White Men on the dark
Squares of ranks 1-3 and 12 Black Men on the dark Squares of ranks
6-8, with Black as the Color to move, BECAUSE in checkers Black opens
the Game from this standard setup.

## RULE: Alternating Turns {{alternating-turns}}

-   CATEGORY: Action
-   SOURCE: Standard
-   GOVERNS: [[TERM:Move]], [[TERM:Color]]
-   CONSTRAINS: [[FR.perform-move]]

When a Move completes, the Color to move MUST change to the other
Color, BECAUSE each turn consists of exactly one Move.

## RULE: Man Steps Forward {{man-step}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:Man]], [[TERM:Step]]
-   CONSTRAINS: [[FR.perform-move]], [[FR.highlight-targets]]

A Man MUST step only diagonally forward onto an adjacent free Square,
BECAUSE the irreversible advance of the men drives the Game towards
Promotion.

## RULE: Man Captures Forward {{man-capture}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:Man]], [[TERM:Jump]]
-   CONSTRAINS: [[FR.perform-move]], [[FR.highlight-targets]]

A Man MUST jump only diagonally forward over an adjacent opposing Piece
onto the free Square directly behind it, BECAUSE in checkers a Man
never moves backward, not even when capturing.

## RULE: King Steps One Square {{king-step}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:King]], [[TERM:Step]]
-   CONSTRAINS: [[FR.perform-move]], [[FR.highlight-targets]]

A King MUST step diagonally forward or backward onto an adjacent free
Square only, BECAUSE checkers kings gain the backward direction but no
longer range.

## RULE: King Captures Adjacent Pieces {{king-capture}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:King]], [[TERM:Jump]]
-   CONSTRAINS: [[FR.perform-move]], [[FR.highlight-targets]]

A King MUST jump diagonally forward or backward over an adjacent
opposing Piece onto the free Square directly behind it, BECAUSE
checkers kings capture with the same short range they step with.

## RULE: Mandatory Capture {{mandatory-capture}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:Capture]], [[TERM:Step]], [[TERM:Player]]
-   CONSTRAINS: [[FR.perform-move]], [[FR.reject-illegal-move]],
    [[FR.mark-capturing-pieces]]

A Player MUST capture instead of stepping whenever a Capture is
available to the Color to move, BECAUSE mandatory captures are the
central tactical element of draughts.

## RULE: Free Choice Among Captures {{free-capture-choice}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:Capture]], [[TERM:Player]]
-   CONSTRAINS: [[FR.perform-move]]

When several Captures are available, a Player MUST NOT be restricted to
the Capture taking the most Pieces, BECAUSE checkers knows no majority
capture rule, unlike international draughts.

## RULE: Capture Continues to the End {{complete-capture}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:Capture]], [[TERM:Jump]]
-   CONSTRAINS: [[FR.perform-move]]

A Capture MUST continue with further Jumps of the same Piece as long as
a further Jump is possible, BECAUSE a multi-jump must not be stopped
halfway to spare opposing Pieces.

## RULE: Piece Jumped Only Once {{single-jump-per-piece}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:Capture]], [[TERM:Jump]], [[TERM:Piece]]
-   CONSTRAINS: [[FR.perform-move]]

An opposing Piece MUST NOT be jumped more than once within the same
Capture, BECAUSE a Capture could otherwise loop endlessly over the same
Piece.

## RULE: Jumped Pieces Removed at the End {{deferred-removal}}

-   CATEGORY: Constraint
-   SOURCE: Standard
-   GOVERNS: [[TERM:Capture]], [[TERM:Piece]]
-   CONSTRAINS: [[FR.perform-move]]

Jumped Pieces MUST stay on the Board until the Capture completes and
MUST be removed then, BECAUSE until the end of the Capture they still
block the path of the capturing Piece.

## RULE: Promotion on the Back Rank {{promotion}}

-   CATEGORY: Action
-   SOURCE: Standard
-   GOVERNS: [[TERM:Promotion]], [[TERM:Man]], [[TERM:King]]
-   CONSTRAINS: [[FR.perform-move]]

When a Man ends its Move on the opponent's back rank (rank 8 for
White, rank 1 for Black), it MUST become a King, BECAUSE promotion
rewards advancing a Man across the Board.

## RULE: Promotion Ends the Move {{promotion-during-capture}}

-   CATEGORY: Action
-   SOURCE: Standard
-   GOVERNS: [[TERM:Promotion]], [[TERM:Capture]]
-   CONSTRAINS: [[FR.perform-move]]

When a Man reaches the opponent's back rank by a Jump within a Capture,
the Capture MUST end there with the Man becoming a King, even if the
new King could jump further, BECAUSE in checkers a promotion completes
the Move.

## RULE: No Legal Move Loses {{no-legal-move-loses}}

-   CATEGORY: Derivation
-   SOURCE: Standard
-   GOVERNS: [[TERM:Result]], [[TERM:Game]], [[TERM:Color]]
-   CONSTRAINS: [[FR.announce-result]]

A Game MUST end as a win for the opponent when the Color to move has
no legal Move, BECAUSE having no Piece left or being completely blocked
is the winning condition of draughts.

## RULE: Draw by Agreement {{draw-by-agreement}}

-   CATEGORY: Action
-   SOURCE: Standard
-   GOVERNS: [[TERM:Draw Offer]], [[TERM:Result]]
-   CONSTRAINS: [[FR.offer-draw]]

When a Player accepts the Draw Offer of the opponent, the Game MUST end
as a draw, BECAUSE the Players may jointly end a Game neither can win.

## RULE: Resignation Concedes the Game {{resignation}}

-   CATEGORY: Action
-   SOURCE: Standard
-   GOVERNS: [[TERM:Resignation]], [[TERM:Result]]
-   CONSTRAINS: [[FR.resign-game]]

When a Player resigns, the Game MUST end as a win for the opponent's
Color, BECAUSE resigning concedes the Game.

## RULE: Only the Color to Move Moves {{move-authority}}

-   CATEGORY: Constraint
-   SOURCE: Domain
-   GOVERNS: [[TERM:Move]], [[TERM:Player]], [[TERM:Spectator]]
-   CONSTRAINS: [[FR.perform-move]], [[FR.discard-illegal-remote-move]]

A Move MUST be made only by the Player of the Color to move, BECAUSE
neither the waiting Player nor a Spectator may alter the Game.

## RULE: Color Assignment in a Room {{color-assignment}}

-   CATEGORY: Constraint
-   SOURCE: Business
-   GOVERNS: [[TERM:Room]], [[TERM:Host]], [[TERM:Guest]],
    [[TERM:Spectator]], [[TERM:Online Game]]

A person joining the Room of an Online Game for the first time MUST
receive the part of the first matching case:

1.  The person created the Room: White, as the Host.
2.  Black is not yet assigned: Black, as the Guest.

Otherwise the person MUST become a Spectator, BECAUSE a fixed
assignment needs no negotiation between the participants and the Host
knows the color of the own Pieces in advance.

## RULE: Rejoining Keeps the Assignment {{color-persistence}}

-   CATEGORY: Constraint
-   SOURCE: Business
-   GOVERNS: [[TERM:Room]], [[TERM:Player]]
-   PREMISES: [[PREMISE:room-lifetime]]

A participant rejoining a Room from the same device MUST keep the
Color or Spectator part assigned at the first join, BECAUSE a reconnect
(e.g. after a page reload) must not hand a Color over to somebody else.
