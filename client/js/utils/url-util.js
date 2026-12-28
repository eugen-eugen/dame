/*  The URL utilities: evaluate the `?online=<roomId>` parameter of the
    page URL, which carries the Room link of an online Game
    ([[FR.reject-unknown-room]]).  */

/*  The Room id of the `?online=` parameter, or null when the page was
    not opened through a Room link.  */
export function parseOnlineRoom(search = window.location.search) {
   const roomId = new URLSearchParams(search).get("online");
   return roomId || null;
}
