---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:46
---

# REQS: Domain Glossary (DG)

## TERM: Game

-   TYPE: Entity
-   SYNONYMS: Match

A single contest between the two Colors, from the initial Position
until its Result, BECAUSE every rule, move, and result is scoped to one
game.

## TERM: Local Game

-   TYPE: Entity
-   BROADER: [[TERM:Game]]
-   DISTINCT-FROM: [[TERM:Online Game]]

A Game whose two Players share one device and take turns on it,
BECAUSE it needs neither a network nor a Room.

## TERM: Online Game

-   TYPE: Entity
-   BROADER: [[TERM:Game]]
-   DISTINCT-FROM: [[TERM:Local Game]]

A Game whose Players use different devices connected through a Room,
BECAUSE remote players need a shared, synchronized Position.

## TERM: Board

-   TYPE: Entity

The playing area of 8x8 Squares in alternating light and dark colors on
which a Game is played, BECAUSE the board geometry bounds every Move.

## TERM: Square

-   TYPE: Entity
-   BROADER: [[TERM:Board]]

One of the 64 fields of the Board, named by its file `a`-`h` and rank
`1`-`8` (e.g. `c3`), where `a1` is the dark corner Square at White's
lower left and only the 32 dark Squares are used for play, BECAUSE
Moves, Positions, and test cases need an unambiguous square notation.

## TERM: Color

-   TYPE: Entity

One of the two sides of a Game, White or Black, each owning 12 Pieces
at the start, BECAUSE Pieces, turns, and Results are attributed to a
side rather than to a person.

## TERM: Piece

-   TYPE: Entity
-   SYNONYMS: Stone

A playing token of one Color standing on a dark Square, being either a
Man or a King, BECAUSE the Position is the set of pieces on the Board.

## TERM: Man

-   TYPE: Entity
-   BROADER: [[TERM:Piece]]
-   DISTINCT-FROM: [[TERM:King]]

A Piece which has not yet been promoted and therefore steps and
captures forward only, BECAUSE its restricted movement distinguishes it from a King.

## TERM: King

-   TYPE: Entity
-   BROADER: [[TERM:Piece]]
-   DISTINCT-FROM: [[TERM:Man]]

A Piece created by Promotion of a Man, stepping and capturing along
its diagonals in both directions, BECAUSE moving backward distinguishes
it from a Man.

## TERM: Position

-   TYPE: Entity

The placement of all Pieces on the Board together with the Color to
move, BECAUSE the legality of a Move depends on both.

## TERM: Move

-   TYPE: Activity

The relocation of one Piece of the Color to move, being either a Step
or a Capture, after which the other Color is to move, BECAUSE a move is
the unit of play of a turn.

## TERM: Step

-   TYPE: Activity
-   BROADER: [[TERM:Move]]
-   DISTINCT-FROM: [[TERM:Capture]]

A Move without capturing, along a diagonal onto a free Square, BECAUSE
steps and captures follow different rules.

## TERM: Capture

-   TYPE: Activity
-   BROADER: [[TERM:Move]]
-   DISTINCT-FROM: [[TERM:Step]]

A Move consisting of one or more consecutive Jumps of the same Piece,
removing every jumped opposing Piece from the Board, BECAUSE a capture
is the only way to reduce the opponent's pieces.

## TERM: Jump

-   TYPE: Activity
-   BROADER: [[TERM:Capture]]

A part of a Capture in which the capturing Piece passes over exactly
one opposing Piece onto a free Square behind it, BECAUSE a multi-jump
capture is composed of single jumps.

## TERM: Promotion

-   TYPE: Activity

The conversion of a Man into a King once it reaches the opponent's back
rank, BECAUSE promotion rewards advancing a man across the Board.

## TERM: Result

-   TYPE: Entity

The outcome of a finished Game: a win for White, a win for Black, or a
draw, BECAUSE every Game ends with exactly one of these outcomes.

## TERM: Draw Offer

-   TYPE: Activity

A proposal of one Player to end the Game as a draw, which the opponent
accepts or declines, BECAUSE a draw requires the consent of both
Players.

## TERM: Resignation

-   TYPE: Activity

The giving up of a Game by a Player, conceding the win to the opponent,
BECAUSE a hopeless Game should not have to be played to its end.

## TERM: Player

-   TYPE: Actor

A person controlling the Pieces of one Color in a Game, BECAUSE moves
are attributed to the Color a person plays.

## TERM: Host

-   TYPE: Actor
-   BROADER: [[TERM:Player]]
-   DISTINCT-FROM: [[TERM:Guest]]

The Player who creates the Room of an Online Game, BECAUSE the Color
assignment depends on who created the Room.

## TERM: Guest

-   TYPE: Actor
-   BROADER: [[TERM:Player]]
-   DISTINCT-FROM: [[TERM:Host]]

The Player who joins an existing Room as the opponent of the Host,
BECAUSE the Color assignment depends on who created the Room.

## TERM: Spectator

-   TYPE: Actor

A person following an Online Game in its Room without controlling any
Piece, BECAUSE further people joining a Room must not take part in the
Game.

## TERM: Room

-   TYPE: Entity

A temporary meeting place on the game server, addressed by a shareable
link, through which the participants of an Online Game exchange Moves,
BECAUSE remote devices need a common point of contact.
