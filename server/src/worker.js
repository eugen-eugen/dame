/*  checkers Cloudflare Worker: room lifecycle, WebSocket handling, and the
    KV room registry live in the reusable "multiplay" package, this module
    only supplies the checkers session store  */

import { createMultiplayWorker } from "multiplay/server";
import { checkersSessionStore } from "./shared/checkers-session.js";

const worker = createMultiplayWorker(checkersSessionStore);

export const dameRooms = worker.GameRoom;

export default {
   fetch: (request, env, ctx) => worker.fetch(request, env, ctx),
};
