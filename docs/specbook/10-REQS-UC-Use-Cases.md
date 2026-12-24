---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:46
---

# REQS: Use Cases (UC)

## USE-CASE: Play Local Game {{play-local-game}}

-   ACTOR: [[ROLE:Player]]
-   PERSONAS: [[PERSONA:Walter]]
-   REQUIREMENTS: [[FR.start-new-game]], [[FR.show-board]],
    [[FR.highlight-targets]], [[FR.mark-capturing-pieces]],
    [[FR.perform-move]], [[FR.reject-illegal-move]],
    [[FR.highlight-last-move]], [[FR.save-local-game]],
    [[FR.announce-result]], [[FR.offer-draw]], [[FR.resign-game]]
-   RULES: [[RULE:initial-position]], [[RULE:alternating-turns]],
    [[RULE:man-step]], [[RULE:man-capture]], [[RULE:king-step]],
    [[RULE:king-capture]], [[RULE:mandatory-capture]],
    [[RULE:free-capture-choice]], [[RULE:complete-capture]],
    [[RULE:single-jump-per-piece]], [[RULE:deferred-removal]],
    [[RULE:promotion]], [[RULE:promotion-during-capture]],
    [[RULE:no-legal-move-loses]], [[RULE:draw-by-agreement]],
    [[RULE:resignation]]
-   TRIGGER: Two Players at one device request a new Local Game.
-   POST-CONDITION: The Game is finished with a Result.

Two Players sharing one device play a Game from the initial Position to
its Result, BECAUSE playing face to face is the basic way to play Checkers.

### SCENARIO: Play Until No Legal Move Remains {{local-main}}

-   TYPE: Main

1.  The Player requests a new Local Game.
2.  The system sets up the initial Position.
3.  The Player of the Color to move selects a Piece.
4.  The system highlights the legal target Squares of the Piece.
5.  The Player moves the Piece onto a target Square.
6.  The system executes the Move, saves the Game, and passes the turn
    to the other Color.
7.  The Players repeat steps 3-6 until the Color to move has no legal
    Move.
8.  The system announces the Result.

### SCENARIO: Attempt an Illegal Move {{local-illegal-move}}

-   TYPE: Alternative
-   RESULT: Resume
-   AT-MAIN-STEP: 5
-   OUTCOME: The Position is unchanged and the flow continues at Main
    step 3.

5.  The Player drops the Piece onto a Square which is not a legal
    target.
6.  The system keeps the Position unchanged.

### SCENARIO: End by Draw Agreement {{local-draw}}

-   TYPE: Alternative
-   RESULT: Success
-   AT-MAIN-STEP: 3
-   OUTCOME: The Game is finished as a draw.

3.  The Player of the Color to move offers a draw.
4.  The system asks the opponent to accept or decline the Draw Offer.
5.  The opponent accepts the Draw Offer.
6.  The system announces a draw.

### SCENARIO: End by Resignation {{local-resignation}}

-   TYPE: Alternative
-   RESULT: Success
-   AT-MAIN-STEP: 3
-   OUTCOME: The Game is finished as a win for the opponent's Color.

3.  The Player of the Color to move resigns.
4.  The system announces the win of the opponent's Color.

## USE-CASE: Resume Local Game {{resume-local}}

-   ACTOR: [[ROLE:Player]]
-   PERSONAS: [[PERSONA:Walter]]
-   REQUIREMENTS: [[FR.resume-local-game]], [[FR.save-local-game]],
    [[FR.start-new-game]]
-   PRE-CONDITION: An unfinished Local Game is persisted on the device.
-   TRIGGER: The Player opens the app.
-   POST-CONDITION: The persisted Position is displayed and the Game
    continues.

The Player continues an unfinished Local Game after the browser was
closed or reloaded, BECAUSE a Game must survive an interruption.

### SCENARIO: Continue the Persisted Game {{resume-main}}

-   TYPE: Main

1.  The Player opens the app.
2.  The system offers to resume the persisted Local Game or to start a
    new one.
3.  The Player chooses to resume.
4.  The system displays the persisted Position.

### SCENARIO: Start Over Instead {{resume-start-over}}

-   TYPE: Alternative
-   RESULT: Success
-   AT-MAIN-STEP: 3
-   OUTCOME: A new Local Game starts and the persisted Game is
    discarded.

3.  The Player chooses to start a new Game.
4.  The system discards the persisted Game and sets up the initial
    Position.

## USE-CASE: Start Online Game {{start-online}}

-   ACTOR: [[ROLE:Player]]
-   PERSONAS: [[PERSONA:Lena]]
-   REQUIREMENTS: [[FR.create-room]], [[FR.assign-participants]],
    [[FR.orient-board]], [[FR.show-opponent-presence]]
-   RULES: [[RULE:color-assignment]]
-   TRIGGER: The Player chooses to play online.
-   POST-CONDITION: A Room exists in which the Player plays White as
    the Host.

The Player opens a Room and invites a remote opponent by sharing its
link, BECAUSE remote opponents need a common Game to join.

### SCENARIO: Open a Room and Invite {{start-online-main}}

-   TYPE: Main

1.  The Player chooses to play online.
2.  The system creates a Room, assigns White to the Player, and
    presents the shareable link of the Room.
3.  The Player sends the link to the opponent through any channel
    outside the solution.
4.  The system indicates that the opponent has not joined yet.

## USE-CASE: Join Online Game {{join-online}}

-   ACTOR: [[ROLE:Player]]
-   PERSONAS: [[PERSONA:Walter]]
-   REQUIREMENTS: [[FR.join-room]], [[FR.assign-participants]],
    [[FR.orient-board]], [[FR.reject-unknown-room]],
    [[FR.show-opponent-presence]]
-   RULES: [[RULE:color-assignment]]
-   PRE-CONDITION: The Player has received the link of a Room.
-   TRIGGER: The Player opens the link.
-   POST-CONDITION: The Player plays Black in the Room.

The invited Player joins the Room of the Host as the opponent, BECAUSE
the Game can start only once both Colors are assigned.

### SCENARIO: Join as Opponent {{join-main}}

-   TYPE: Main

1.  The Player opens the link of the Room.
2.  The system connects the Player to the Room and assigns Black.
3.  The system displays the Position with Black at the bottom.
4.  The system indicates to both Players that the opponent is
    connected.

### SCENARIO: Room Unavailable {{join-room-unavailable}}

-   TYPE: Exceptional
-   RESULT: Failure
-   AT-MAIN-STEP: 2
-   OUTCOME: The Player is not connected to any Room and may start a
    Local Game.

2.  The system detects that the Room does not exist or has expired.
3.  The system informs the Player and offers to start a Local Game.

## USE-CASE: Play Online Game {{play-online}}

-   ACTOR: [[ROLE:Player]]
-   PERSONAS: [[PERSONA:Lena]], [[PERSONA:Walter]]
-   REQUIREMENTS: [[FR.show-board]], [[FR.highlight-targets]],
    [[FR.perform-move]], [[FR.relay-move]],
    [[FR.discard-illegal-remote-move]], [[FR.highlight-last-move]],
    [[FR.show-opponent-presence]], [[FR.offer-draw]],
    [[FR.resign-game]], [[FR.announce-result]]
-   RULES: [[RULE:move-authority]], [[RULE:no-legal-move-loses]],
    [[RULE:draw-by-agreement]], [[RULE:resignation]]
-   PRE-CONDITION: Both Colors of the Room are assigned.
-   TRIGGER: The Player of the Color to move performs a Move.
-   POST-CONDITION: The Game is finished with a Result shown to all
    participants.

Two Players on different devices play a Game through their Room,
BECAUSE remote Players need the same Position on both devices.

### SCENARIO: Exchange Moves Until the End {{play-online-main}}

-   TYPE: Main

1.  The Player of the Color to move performs a Move.
2.  The system validates the Move and displays it to all other
    participants of the Room.
3.  The Players repeat steps 1-2 until the Game ends.
4.  The system announces the Result to all participants.

### SCENARIO: Illegal Move Received {{play-online-illegal}}

-   TYPE: Exceptional
-   RESULT: Resume
-   AT-MAIN-STEP: 2
-   OUTCOME: The Position is unchanged and the flow continues at Main
    step 1.

2.  The system receives a Move which is illegal or was not sent by the
    Player of the Color to move.
3.  The system discards the Move.

### SCENARIO: Opponent Disconnects {{play-online-disconnect}}

-   TYPE: Exceptional
-   RESULT: Resume
-   AT-MAIN-STEP: 1
-   OUTCOME: The opponent has rejoined and the flow continues at Main
    step 1.

1.  The system indicates that the opponent has left the Room.
2.  The opponent rejoins the Room with the same Color.
3.  The system indicates that the opponent is connected again.

## USE-CASE: Watch Online Game {{watch-online}}

-   ACTOR: [[ROLE:Spectator]]
-   REQUIREMENTS: [[FR.join-room]], [[FR.assign-participants]],
    [[FR.relay-move]], [[FR.announce-result]]
-   RULES: [[RULE:color-assignment]], [[RULE:move-authority]]
-   PRE-CONDITION: Both Colors of the Room are assigned.
-   TRIGGER: A further person opens the link of the Room.
-   POST-CONDITION: The Spectator has followed the Game without
    altering it.

A further person follows an Online Game without taking part in it,
BECAUSE a shared link may reach family members who want to watch.

### SCENARIO: Follow the Moves {{watch-main}}

-   TYPE: Main

1.  The Spectator opens the link of the Room.
2.  The system assigns the Spectator part and displays the Position.
3.  The system displays every Move performed by the Players.
4.  The system announces the Result.

## USE-CASE: Rejoin Own Room {{rejoin-room}}

-   ACTOR: [[ROLE:Player]]
-   PERSONAS: [[PERSONA:Lena]]
-   REQUIREMENTS: [[FR.list-own-rooms]], [[FR.join-room]],
    [[FR.assign-participants]]
-   RULES: [[RULE:color-persistence]]
-   PRE-CONDITION: The device has created or joined a Room which has not
    expired.
-   TRIGGER: The Player opens the list of own Rooms.
-   POST-CONDITION: The Player is connected to the Room with the
    previously assigned Color.

The Player returns to an Online Game after closing the browser, without
the original link, BECAUSE links get lost while Games are still
running.

### SCENARIO: Pick Room from List {{rejoin-main}}

-   TYPE: Main

1.  The Player opens the list of own Rooms.
2.  The system lists the unexpired Rooms the device created or joined.
3.  The Player selects a Room.
4.  The system connects the Player to the Room with the previously
    assigned Color and displays its Position.

## USE-CASE: Read Game Rules {{read-rules}}

-   ACTOR: [[ROLE:Player]]
-   PERSONAS: [[PERSONA:Walter]]
-   REQUIREMENTS: [[FR.switch-language]], [[FR.show-rules]]
-   TRIGGER: The Player opens the help.
-   POST-CONDITION: The Player has read the summary of the Domain Rules.

The Player looks up the rules in the preferred language, BECAUSE the
chosen rule set differs in details from other draughts variants and
house rules.

### SCENARIO: Look Up the Rules {{read-rules-main}}

-   TYPE: Main

1.  The Player selects English or German as language.
2.  The Player opens the help.
3.  The system presents the summary of the Domain Rules in the selected
    language.
