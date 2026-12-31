/*  The Online dialog: shows the shareable link of the created Room and
    the own-Rooms list for rejoining ([[FR.create-room]],
    [[FR.list-own-rooms]]).  */

import { t } from "../i18n.js";
import { EVENTS } from "../constants/events.js";
import { createEmitter } from "../utils/emitter.js";
import { createMachine, guard, interpret, state, transition } from "robot3";

export function createOnlineDialog({ dialog, shareInput, copyButton, closeButton, roomList }) {
   const { on, emit } = createEmitter();
   const dialogClosed = "closed";
   const dialogOpen = "open";
   const dialogStates = {
      [dialogClosed]: state(transition("show", dialogOpen)),
      [dialogOpen]: state(
         transition("close", dialogClosed, guard((_context, event) => event.source === "programmatic")),
         transition("close", dialogClosed, guard((_context, event) => event.source === "native")),
      ),
   };
   const dialogService = interpret(
      createMachine(dialog.open ? dialogOpen : dialogClosed, dialogStates),
      () => {},
   );

   dialog.addEventListener("close", () => {
      if (dialogService.machine.current === dialogOpen && !dialog.open) {
         dialogService.send({ type: "close", source: "native" });
      }
   });
   /*  Renders the own-Rooms list with a Join button per Room.  */
   function renderRooms(rooms) {
      roomList.textContent = "";
      if (rooms.length === 0) {
         const empty = document.createElement("li");
         empty.textContent = t("online.none");
         roomList.append(empty);
         return;
      }
      for (const room of rooms) {
         const item = document.createElement("li");
         const label = document.createElement("span");
         label.textContent = room.roomId;
         const join = document.createElement("button");
         join.type = "button";
         join.textContent = t("online.rejoin");
         join.addEventListener("click", () => emit(EVENTS.REJOIN, room.roomId));
         item.append(label, join);
         roomList.append(item);
      }
   }

   copyButton.addEventListener("click", () => {
      const done = () => {
         copyButton.textContent = t("online.copied");
         setTimeout(() => {
            copyButton.textContent = t("online.copy");
         }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
         navigator.clipboard.writeText(shareInput.value).then(done, done);
      } else {
         done();
      }
   });

   closeButton.addEventListener("click", () => {
      if (dialogService.machine.current === dialogOpen) {
         dialogService.send({ type: "close", source: "programmatic" });
         dialog.close();
      }
   });

   /*  Shows the share link of the given Room together with the own-Rooms
      list, refreshed from the server.  */
   async function show(roomId, listRooms) {
      shareInput.value = `${window.location.origin}${window.location.pathname}?online=${roomId}`;
      const rooms = await listRooms();
      renderRooms(rooms);
      if (dialogService.machine.current === dialogClosed) {
         dialogService.send("show");
         dialog.showModal();
      }
   }

   return { show, on };
}
