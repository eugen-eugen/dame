import { describe, expect, test, vi } from "vitest";
import { createMachine, guard, interpret, state, transition } from "robot3";

describe("Dialog state machine", () => {
   test("tracks programmatic and native close transitions", () => {
      const dialog = document.createElement("dialog");
      dialog.showModal = vi.fn(() => {
         dialog.open = true;
      });
      dialog.close = vi.fn(() => {
         dialog.open = false;
         dialog.dispatchEvent(new Event("close"));
      });
      const machine = createMachine("closed", {
         closed: state(transition("show", "open")),
         open: state(
            transition("close", "closed", guard((_context, event) => event.source === "programmatic")),
            transition("close", "closed", guard((_context, event) => event.source === "native")),
         ),
      });
      const service = interpret(machine, () => {});
      dialog.addEventListener("close", () => {
         if (service.machine.current === "open" && !dialog.open) {
            service.send({ type: "close", source: "native" });
         }
      });

      service.send("show");
      dialog.showModal();
      expect(service.machine.current).toBe("open");
      expect(dialog.showModal).toHaveBeenCalledOnce();

      service.send({ type: "close", source: "programmatic" });
      dialog.close();
      expect(service.machine.current).toBe("closed");
      expect(dialog.close).toHaveBeenCalledOnce();

      service.send("show");
      dialog.showModal();
      dialog.open = false;
      dialog.dispatchEvent(new Event("close"));
      expect(service.machine.current).toBe("closed");
   });
});
