/*  checkers Cloudflare Worker: room lifecycle, WebSocket handling, and the
    KV room registry live in the reusable "multiplay" package, this module
    only supplies the checkers session store  */

import { createMultiplayWorker } from "multiplay/server";
import { checkersSessionStore } from "./shared/checkers-session.js";

const worker = createMultiplayWorker(checkersSessionStore);

export const dameRooms = worker.GameRoom;

export default {
   /**
    * Entry point of the Worker: routes every incoming HTTP and WebSocket
    * request through the generic multiplay room router, which drives the
    * checkers session store for room lifecycle and game traffic.
    *
    * @param {Request} request - the incoming request
    * @param {Object} env - the Worker environment bindings (GAME_ROOM,
    *    ROOM_REGISTRY)
    * @param {Object} ctx - the Cloudflare Worker execution context
    * @returns {Response|Promise<Response>} the response to the request
    */
   fetch: (request, env, ctx) => worker.fetch(request, env, ctx),
};
