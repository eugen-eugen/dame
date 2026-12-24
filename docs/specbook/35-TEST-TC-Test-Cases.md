---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:46
---

# TEST: Test Cases (TC)

All Positions use the Square notation of [[TERM:Square]], with Men
written as `W` (White) or `B` (Black) and Kings as `WK` or `BK`, BECAUSE
the test cases need concrete and reproducible Positions.

## TEST-CASE

-   `Initial Setup`; VERIFIES: [[RULE:initial-position]], [[FR.start-new-game]];
    INPUT: The Player requests a new Local Game.;
    EXPECTED: W on a1, c1, e1, g1, b2, d2, f2, h2, a3, c3, e3, g3, B on b6, d6, f6, h6, a7, c7, e7, g7, b8, d8, f8, h8, and Black is to move.;
    Pins down the exact initial Position.
-   `Turn Passes After a Move`; VERIFIES: [[RULE:alternating-turns]], [[RULE:move-authority]];
    PRE-CONDITION: Initial Position.;
    INPUT: Black steps f6-g5, then Black attempts d6-e5.;
    EXPECTED: f6-g5 is executed and White is to move, d6-e5 is rejected and the Position is unchanged.;
    Proves that a Color cannot move twice in a row.
-   `Man Steps Only Forward`; VERIFIES: [[RULE:man-step]], [[FR.highlight-targets]];
    PRE-CONDITION: W on d4, B on h8, White to move.;
    INPUT: The Player selects d4.;
    EXPECTED: Exactly c5 and e5 are highlighted, c3 and e3 are not.;
    Proves the forward-only step of a Man.
-   `Man Cannot Capture Backward`; VERIFIES: [[RULE:man-capture]];
    PRE-CONDITION: W on e5, B on d4, B on h8, White to move.;
    INPUT: White attempts e5xc3.;
    EXPECTED: The Move is rejected and exactly d6 and f6 are highlighted as targets of e5.;
    Proves the forward-only capture of a Man.
-   `King Steps One Square`; VERIFIES: [[RULE:king-step]];
    PRE-CONDITION: WK on d4, B on h8, White to move.;
    INPUT: The Player selects d4.;
    EXPECTED: Exactly c3, e3, c5, and e5 are highlighted.;
    Proves the short range of a King in both directions.
-   `King Captures Backward`; VERIFIES: [[RULE:king-capture]];
    PRE-CONDITION: WK on e5, B on d4, B on h8, White to move.;
    INPUT: The Player selects e5.;
    EXPECTED: Exactly c3 is highlighted as Capture target and no Step target is highlighted.;
    Proves the backward capture of a King.
-   `King Cannot Capture From Distance`; VERIFIES: [[RULE:king-capture]];
    PRE-CONDITION: WK on a1, B on d4, B on h8, White to move.;
    INPUT: White attempts a1xe5.;
    EXPECTED: The Move is rejected and b2 is the only highlighted target of a1.;
    Proves that a King captures adjacent Pieces only.
-   `Capture Is Mandatory`; VERIFIES: [[RULE:mandatory-capture]], [[FR.reject-illegal-move]], [[FR.mark-capturing-pieces]];
    PRE-CONDITION: W on c3, W on g3, B on d4, B on h8, White to move.;
    INPUT: White attempts g3-h4.;
    EXPECTED: The Move is rejected, the Position is unchanged, and c3 is marked as obliged to capture.;
    Proves that a Step is refused while a Capture is available.
-   `Shorter Capture May Be Chosen`; VERIFIES: [[RULE:free-capture-choice]];
    PRE-CONDITION: W on a5, W on e1, B on b6, B on f2, B on f4, White to move.;
    INPUT: White plays a5xc7, although e1xg3xe5 would take two Pieces.;
    EXPECTED: The Capture is executed, b6 is removed, and Black is to move.;
    Proves the absence of the majority capture rule.
-   `Capture Continues to the End`; VERIFIES: [[RULE:complete-capture]], [[RULE:deferred-removal]];
    PRE-CONDITION: W on e1, B on f2, B on f4, B on h8, White to move.;
    INPUT: White jumps e1xg3 and then attempts to end the Move.;
    EXPECTED: The Move is not completed, f2 is still on the Board, the only accepted continuation is g3xe5, after which f2 and f4 are removed and Black is to move.;
    Proves the continuation obligation and the deferred removal.
-   `Jumped Piece Not Jumped Again`; VERIFIES: [[RULE:single-jump-per-piece]];
    PRE-CONDITION: WK on c3, B on d4, B on h8, White to move.;
    INPUT: White plays c3xe5.;
    EXPECTED: The Capture ends on e5 without a jump back over d4 to c3, d4 is removed, and Black is to move.;
    Proves that a Capture cannot loop over the same Piece.
-   `Promotion at the End of a Step`; VERIFIES: [[RULE:promotion]];
    PRE-CONDITION: W on c7, B on a3, White to move.;
    INPUT: White steps c7-d8.;
    EXPECTED: The Piece on d8 is a White King.;
    Proves the promotion on the back rank.
-   `Promotion Ends a Capture`; VERIFIES: [[RULE:promotion-during-capture]];
    PRE-CONDITION: W on b6, B on c7, B on e7, B on a3, White to move.;
    INPUT: White jumps b6xd8.;
    EXPECTED: The Move ends on d8 with a White King, c7 is removed, e7 remains although d8xf6 would be possible, and Black is to move.;
    Proves that a promotion completes the Move.
-   `No Legal Move Loses`; VERIFIES: [[RULE:no-legal-move-loses]], [[FR.announce-result]], [[TRANSITION:win-by-move]];
    PRE-CONDITION: W on a1, B on b2, B on c3, B on h8, Black to move.;
    INPUT: Black steps h8-g7.;
    EXPECTED: The Game ends and the system announces a win for Black.;
    POST-CONDITION: The Game is in state Finished with Result BlackWins.;
    Proves the blocked-loses condition.
-   `Draw by Agreement`; VERIFIES: [[RULE:draw-by-agreement]], [[FR.offer-draw]], [[TRANSITION:accept-draw]];
    PRE-CONDITION: A Local Game in state InProgress, White to move.;
    INPUT: White offers a draw and Black accepts.;
    EXPECTED: The system announces a draw.;
    POST-CONDITION: The Game is in state Finished with Result Draw.;
    Proves the mutual draw.
-   `Declined Draw Continues`; VERIFIES: [[TRANSITION:decline-draw]];
    PRE-CONDITION: A Local Game in state InProgress, White to move.;
    INPUT: White offers a draw and Black declines.;
    EXPECTED: White is still to move and may move.;
    POST-CONDITION: The Game is in state InProgress without pending Draw Offer.;
    Proves that a declined offer changes nothing.
-   `Resignation`; VERIFIES: [[RULE:resignation]], [[FR.resign-game]], [[TRANSITION:resign]];
    PRE-CONDITION: A Local Game in state InProgress, Black to move.;
    INPUT: Black resigns.;
    EXPECTED: The system announces a win for White.;
    POST-CONDITION: The Game is in state Finished with Result WhiteWins.;
    Proves the concession.
-   `Colors Assigned in Join Order`; VERIFIES: [[RULE:color-assignment]], [[FR.assign-participants]];
    PRE-CONDITION: Device A created a Room.;
    INPUT: Device B and then device C open the link of the Room.;
    EXPECTED: Device A plays White, device B plays Black, and device C is a Spectator.;
    Proves the fixed assignment order.
-   `Spectator Move Discarded`; VERIFIES: [[RULE:move-authority]], [[FR.discard-illegal-remote-move]];
    PRE-CONDITION: A Room with White on device A, Black on device B, Spectator on device C, initial Position.;
    INPUT: Device C sends the legal-looking Move f6-g5.;
    EXPECTED: Devices A and B keep the initial Position with Black to move.;
    POST-CONDITION: The stored Game of the Room contains no Move.;
    Proves that only the Player of the Color to move can move.
-   `Rejoin Keeps the Color`; VERIFIES: [[RULE:color-persistence]], [[SCENARIO:play-online-disconnect]];
    PRE-CONDITION: A Room with White on device A, Black on device B, Spectator on device C.;
    INPUT: Device B reloads the page and rejoins the Room.;
    EXPECTED: Device B plays Black again and device C remains a Spectator.;
    Proves that a reconnect does not hand a Color over.
-   `Expired Room Link`; VERIFIES: [[FR.reject-unknown-room]], [[SCENARIO:join-room-unavailable]];
    PRE-CONDITION: A Room was created more than one hour ago.;
    INPUT: A device opens the link of the Room.;
    EXPECTED: The system informs that the Room is unavailable and offers to start a Local Game.;
    Proves the handling of a stale link.
-   `Resume After Reload`; VERIFIES: [[FR.save-local-game]], [[FR.resume-local-game]];
    PRE-CONDITION: A Local Game after the Moves f6-g5 and c3-d4.;
    INPUT: The Player reloads the page and chooses to resume.;
    EXPECTED: The Position after c3-d4 is displayed with Black to move.;
    Proves that a Local Game survives a reload.
