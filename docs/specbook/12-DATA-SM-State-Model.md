---
Created:  2026-12-24 23:32
Modified: 2026-12-24 23:32
---

# DATA: State Model (SM)

## LIFECYCLE: Game

-   ENTITY: [[DM.Game]]

The states of a Game from its creation until its end, BECAUSE moves,
Draw Offers, and Resignations are permitted only in certain states.

### STATE

-   `Created`; INITIAL: true;
    The Game exists, but neither a Local Game was started nor a Room
    opened.
-   `WaitingForOpponent`;
    The Room of an Online Game is open and Black is not yet assigned.
-   `InProgress`;
    Both Colors are assigned and the Color to move may perform a Move.
-   `DrawOffered`;
    A Draw Offer awaits the answer of the opponent.
-   `Finished`; FINAL: true;
    The Game has a Result.
-   `Abandoned`; FINAL: true;
    The Players left the unfinished Local Game for a new one.
-   `Expired`; FINAL: true;
    The Room of the unfinished Online Game has expired.

### TRANSITION

-   `start-local`; FROM: [[STATE:Created]]; TO: [[STATE:InProgress]];
    ACTOR: [[ROLE:Player]]; USE-CASES: [[USE-CASE:play-local-game]];
    The initial Position is set up for a Local Game.
-   `open-room`; FROM: [[STATE:Created]];
    TO: [[STATE:WaitingForOpponent]]; ACTOR: [[ROLE:Player]];
    USE-CASES: [[USE-CASE:start-online]];
    A Room is created and the Host is assigned White.
-   `join`; FROM: [[STATE:WaitingForOpponent]];
    TO: [[STATE:InProgress]]; ACTOR: [[ROLE:Player]];
    RULES: [[RULE:color-assignment]];
    USE-CASES: [[USE-CASE:join-online]];
    The Guest is assigned Black and the Game starts.
-   `move`; FROM: [[STATE:InProgress]]; TO: [[STATE:InProgress]];
    ACTOR: [[ROLE:Player]];
    GUARD: The Move is legal and made by the Player of the Color to move, and the opponent still has a legal Move afterwards.;
    RULES: [[RULE:move-authority]], [[RULE:alternating-turns]];
    USE-CASES: [[USE-CASE:play-local-game]], [[USE-CASE:play-online]];
    The Move is applied to the Position.
-   `win` {{win-by-move}}; FROM: [[STATE:InProgress]];
    TO: [[STATE:Finished]]; ACTOR: [[ROLE:Player]];
    GUARD: The Move is legal and leaves the opponent without a legal Move.;
    RULES: [[RULE:no-legal-move-loses]];
    USE-CASES: [[USE-CASE:play-local-game]], [[USE-CASE:play-online]];
    The Move is applied and the Result is set to a win for the moving
    Color.
-   `offer-draw`; FROM: [[STATE:InProgress]];
    TO: [[STATE:DrawOffered]]; ACTOR: [[ROLE:Player]];
    USE-CASES: [[SCENARIO:local-draw]];
    The Draw Offer of the Color to move is recorded.
-   `accept-draw`; FROM: [[STATE:DrawOffered]];
    TO: [[STATE:Finished]]; ACTOR: [[ROLE:Player]];
    RULES: [[RULE:draw-by-agreement]];
    USE-CASES: [[SCENARIO:local-draw]];
    The Result is set to a draw.
-   `decline-draw`; FROM: [[STATE:DrawOffered]];
    TO: [[STATE:InProgress]]; ACTOR: [[ROLE:Player]];
    The Draw Offer is discarded and the Color to move continues.
-   `resign`; FROM: [[STATE:InProgress]]; TO: [[STATE:Finished]];
    ACTOR: [[ROLE:Player]]; RULES: [[RULE:resignation]];
    USE-CASES: [[SCENARIO:local-resignation]];
    The Result is set to a win for the opponent of the resigning Color.
-   `abandon`; FROM: [[STATE:InProgress]]; TO: [[STATE:Abandoned]];
    ACTOR: [[ROLE:Player]]; USE-CASES: [[SCENARIO:resume-start-over]];
    The unfinished Local Game is discarded in favor of a new one.
-   `expire` {{expire-waiting}}; FROM: [[STATE:WaitingForOpponent]];
    TO: [[STATE:Expired]]; ACTOR: Time;
    The Room is deleted one hour after its creation.
-   `expire` {{expire-in-progress}}; FROM: [[STATE:InProgress]];
    TO: [[STATE:Expired]]; ACTOR: Time;
    The Room is deleted one hour after its creation.
-   `expire` {{expire-draw-offered}}; FROM: [[STATE:DrawOffered]];
    TO: [[STATE:Expired]]; ACTOR: Time;
    The Room is deleted one hour after its creation.
