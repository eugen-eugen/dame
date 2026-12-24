---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:46
---

# DATA: Data Model (DM)

## ENTITY: Game

-   REQUIREMENTS: [[FR.start-new-game]], [[FR.announce-result]],
    [[FR.save-local-game]], [[FR.resume-local-game]]
-   USE-CASES: [[USE-CASE:play-local-game]], [[USE-CASE:resume-local]],
    [[USE-CASE:play-online]]
-   TERMS: [[TERM:Game]], [[TERM:Local Game]], [[TERM:Online Game]],
    [[TERM:Result]]

A single Game with its current Position and the Moves leading to it,
BECAUSE the Game is the unit which is saved, resumed, and synchronized.

### ATTRIBUTE: id

-   TYPE: key uuid

The identifier of the Game, BECAUSE a persisted Game has to be told
apart from a newer one.

### ATTRIBUTE: mode

-   TYPE: enum(Local,Online)

Whether the Game is a Local Game or an Online Game, BECAUSE only a
Local Game is persisted on the device and only an Online Game is
oriented to the own Color.

### ATTRIBUTE: status

-   TYPE: enum(Created,WaitingForOpponent,InProgress,DrawOffered,Finished,Abandoned,Expired)
-   DEFAULT: Created

The current state of the Game as modeled by its lifecycle, BECAUSE the
permitted actions depend on it.

### ATTRIBUTE: result

-   TYPE: enum(WhiteWins,BlackWins,Draw)?

The Result of the finished Game, empty while the Game is not finished,
BECAUSE the Result has to be announced and kept.

### ATTRIBUTE: drawOfferedBy

-   TYPE: enum(White,Black)?

The Color whose Draw Offer awaits an answer, BECAUSE only the opponent
of the offering Color may accept or decline it.

### RELATION: position

-   TARGET: [[DM.Position]]
-   KIND: Composition
-   ARITY: 1

The current Position of the Game, BECAUSE every Move is judged against
it.

### RELATION: moves

-   TARGET: [[DM.Move]]
-   KIND: Composition
-   ARITY: 0..n

The Moves performed so far in their order, BECAUSE the last Move is
highlighted and the Game can be reconstructed from them.

## ENTITY: Position

-   REQUIREMENTS: [[FR.show-board]], [[FR.highlight-targets]],
    [[FR.perform-move]]
-   USE-CASES: [[USE-CASE:play-local-game]], [[USE-CASE:play-online]]
-   TERMS: [[TERM:Position]], [[TERM:Board]]

The placement of all Pieces together with the Color to move, BECAUSE
the legality of every Move is decided on it.

### ATTRIBUTE: colorToMove

-   TYPE: enum(White,Black)
-   DEFAULT: Black

The Color whose turn it is, BECAUSE only this Color may move.

### RELATION: pieces

-   TARGET: [[DM.Piece]]
-   KIND: Composition
-   ARITY: {0,24}

The Pieces remaining on the Board, BECAUSE captured Pieces leave the
Position.

## ENTITY: Piece

-   REQUIREMENTS: [[FR.show-board]], [[FR.perform-move]]
-   USE-CASES: [[USE-CASE:play-local-game]], [[USE-CASE:play-online]]
-   TERMS: [[TERM:Piece]], [[TERM:Man]], [[TERM:King]], [[TERM:Color]],
    [[TERM:Square]]

A single Piece on the Board, BECAUSE each Piece moves on its own.

### ATTRIBUTE: color

-   TYPE: enum(White,Black)

The Color owning the Piece, BECAUSE a Piece may be moved only by its
own Color.

### ATTRIBUTE: kind

-   TYPE: enum(Man,King)
-   DEFAULT: Man

Whether the Piece is a Man or a King, BECAUSE both move and capture by
different rules.

### ATTRIBUTE: square

-   TYPE: string
-   CONSTRAINT: dark Square in notation `a1`-`h8`, unique within the
    Position

The Square the Piece stands on, BECAUSE the Position is defined by the
squares occupied.

## ENTITY: Move

-   REQUIREMENTS: [[FR.perform-move]], [[FR.relay-move]],
    [[FR.highlight-last-move]]
-   USE-CASES: [[USE-CASE:play-local-game]], [[USE-CASE:play-online]]
-   TERMS: [[TERM:Move]], [[TERM:Step]], [[TERM:Capture]],
    [[TERM:Jump]], [[TERM:Promotion]]

A single performed Move, BECAUSE Moves are exchanged between devices
and highlighted after they happen.

### ATTRIBUTE: number

-   TYPE: integer
-   CONSTRAINT: >= 1, consecutive within the Game

The ordinal number of the Move within its Game, BECAUSE a receiving
device has to detect a missing or duplicate Move.

### ATTRIBUTE: color

-   TYPE: enum(White,Black)

The Color which performed the Move, BECAUSE a Move by the wrong Color
has to be detected.

### ATTRIBUTE: path

-   TYPE: string
-   CONSTRAINT: visited Squares joined by `-` for a Step (e.g. `c3-d4`)
    or by `x` for a Capture (e.g. `e1xg3xe5`)

The Squares visited by the moving Piece, BECAUSE the path alone
determines the Move, including every Jump of a Capture.

## ENTITY: Room

-   REQUIREMENTS: [[FR.create-room]], [[FR.join-room]],
    [[FR.reject-unknown-room]], [[FR.list-own-rooms]]
-   USE-CASES: [[USE-CASE:start-online]], [[USE-CASE:join-online]],
    [[USE-CASE:rejoin-room]]
-   TERMS: [[TERM:Room]]

The server-side meeting place of an Online Game, BECAUSE the
participants of an Online Game need a shared, authoritative copy of the
Game.

### ATTRIBUTE: roomId

-   TYPE: key string
-   CONSTRAINT: random, unguessable, URL-safe

The identifier of the Room contained in its shareable link, BECAUSE
the link must lead to exactly this Room.

### ATTRIBUTE: createdAt

-   TYPE: datetime

The point in time the Room was created, BECAUSE the Room expires one
hour later.

### RELATION: game

-   TARGET: [[DM.Game]]
-   KIND: Composition
-   ARITY: 1

The Online Game played in the Room, BECAUSE a Room exists for exactly
one Game.

### RELATION: participants

-   TARGET: [[DM.Participant]]
-   KIND: Composition
-   ARITY: 1..n

The persons who have joined the Room, BECAUSE Colors and the Spectator
part are assigned per participant.

## ENTITY: Participant

-   REQUIREMENTS: [[FR.assign-participants]],
    [[FR.show-opponent-presence]]
-   USE-CASES: [[USE-CASE:start-online]], [[USE-CASE:join-online]],
    [[USE-CASE:watch-online]], [[USE-CASE:rejoin-room]]
-   TERMS: [[TERM:Player]], [[TERM:Host]], [[TERM:Guest]],
    [[TERM:Spectator]]

A person taking part in a Room, BECAUSE the Color assignment has to be
remembered per device.

### ATTRIBUTE: clientId

-   TYPE: key string
-   CLASSIFICATION: Personal
-   RETENTION: on the server until the Room expires

The random, persistent identifier of the participant's device,
BECAUSE a rejoining device has to receive its previous assignment.

### ATTRIBUTE: playerName

-   TYPE: string
-   CLASSIFICATION: Internal

The player name generated randomly on joining, BECAUSE participants
have to be told apart without entering personal names.

### ATTRIBUTE: part

-   TYPE: enum(White,Black,Spectator)

The Color or the Spectator part assigned to the participant, BECAUSE
it decides which Pieces the participant may move.

### ATTRIBUTE: connected

-   TYPE: boolean

Whether the participant is currently connected to the Room, BECAUSE
the opponent's presence is indicated to the Players.
