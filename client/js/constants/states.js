export {
   Color,
   DialogState,
   GameMode,
   GameResult,
   GameStatus,
   GameVariant,
   RoomPart,
} from "../../../shared/constants/states.js";

/** App startup and room-flow states. */
export class AppFlowState {
   /** Startup has not selected a local or online flow yet. */
   static STARTING = "Starting";
   /** A saved local game is waiting for the user's choice. */
   static RESUME_PROMPT = "ResumePrompt";
   /** The local game flow is active. */
   static LOCAL_GAME = "LocalGame";
   /** A new online room is being created. */
   static CREATING_ROOM = "CreatingRoom";
   /** An existing online room is being joined. */
   static JOINING_ROOM = "JoiningRoom";
   /** An online room is active. */
   static ONLINE_GAME = "OnlineGame";
   /** Joining an online room failed and the local-game choice is shown. */
   static ROOM_UNAVAILABLE = "RoomUnavailable";
   /** Creating an online room failed. */
   static ROOM_CREATION_FAILED = "RoomCreationFailed";
}
