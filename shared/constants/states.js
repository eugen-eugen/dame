/** Game lifecycle states used by the controller, persistence, and room payloads. */
export class GameStatus {
   /** The controller has no active game position yet. */
   static CREATED = "Created";
   /** A game is active and accepts moves and draw offers. */
   static IN_PROGRESS = "InProgress";
   /** A draw offer is waiting for the other player to answer. */
   static DRAW_OFFERED = "DrawOffered";
   /** The game has ended by a win, resignation, or accepted draw. */
   static FINISHED = "Finished";
}

/** Game modes supported by the client. */
export class GameMode {
   /** A game played on this device and eligible for local persistence. */
   static LOCAL = "Local";
   /** A game played through an online room. */
   static ONLINE = "Online";
}

/** Possible results of a completed game. */
export class GameResult {
   /** White won the game. */
   static WHITE_WINS = "WhiteWins";
   /** Black won the game. */
   static BLACK_WINS = "BlackWins";
   /** The players agreed to a draw. */
   static DRAW = "Draw";
}

/** Draughts variants supported by the rule engine. */
export class GameVariant {
   /** English draughts; also the default when no variant is supplied. */
   static ENGLISH = "English";
   /** Russian draughts, using the Russian rule set. */
   static RUSSIAN = "Russian";
}

/** Colors that can own a piece or a turn. */
export class Color {
   /** The White side, pieces, or turn. */
   static WHITE = "White";
   /** The Black side, pieces, or turn. */
   static BLACK = "Black";
}

/** Room parts, including the non-playing spectator role. */
export class RoomPart {
   /** The room seat assigned to the White player. */
   static WHITE = Color.WHITE;
   /** The room seat assigned to the Black player. */
   static BLACK = Color.BLACK;
   /** The room role for a participant without a playing seat. */
   static SPECTATOR = "Spectator";
}

/** Visibility values for native dialog elements. */
export class DialogState {
   /** The native dialog is open, matching its `open` property. */
   static OPEN = true;
   /** The native dialog is closed, matching its `open` property. */
   static CLOSED = false;
}
