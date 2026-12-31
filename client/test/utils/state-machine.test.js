import { describe, expect, test, vi } from "vitest";

import { DialogState } from "../../../shared/constants/states.js";
import { createDialogStateMachine, createStateMachine } from "../../js/utils/state-machine.js";

describe("State machine", () => {
   test("dispatches a registered transition and updates its owned state", () => {
      const machine = createStateMachine("idle");
      const handler = vi.fn();
      machine.registerTransition({ fromState: "idle", toState: "active", handler });

      machine.transition("idle", "active", { source: "test" });

      expect(machine.currentState).toBe("active");
      expect(handler).toHaveBeenCalledWith({
         fromState: "idle",
         toState: "active",
         detail: { source: "test" },
      });
   });

   test("dispatches a unique transition", () => {
      const machine = createStateMachine("idle");
      const handler = vi.fn();
      machine.registerTransition({ fromState: "idle", toState: "active", handler });

      machine.transition("idle", "active");

      expect(handler).toHaveBeenCalledOnce();
      expect(machine.currentState).toBe("active");
   });

   test("throws when multiple transitions match the same states", () => {
      const machine = createStateMachine("idle");
      machine.registerTransition({ fromState: "idle", toState: "active", handler: () => {} });
      machine.registerTransition({ fromState: "idle", toState: "active", handler: () => {} });

      expect(() => machine.transition("idle", "active")).toThrow(/transition is ambiguous/);
      expect(machine.currentState).toBe("idle");
   });

   test("selects the unique transition whose condition matches", () => {
      const machine = createStateMachine("idle");
      const rejected = vi.fn();
      const accepted = vi.fn();
      machine.registerTransition({
         fromState: "idle",
         toState: "active",
         handler: rejected,
         condition: ({ detail }) => !detail.accepted,
      });
      machine.registerTransition({
         fromState: "idle",
         toState: "active",
         handler: accepted,
         condition: ({ detail }) => detail.accepted,
      });

      machine.transition("idle", "active", { accepted: true });

      expect(rejected).not.toHaveBeenCalled();
      expect(accepted).toHaveBeenCalledOnce();
      expect(machine.currentState).toBe("active");
   });

   test("rejects a transition when its condition is false", () => {
      const machine = createStateMachine("idle");
      machine.registerTransition({
         fromState: "idle",
         toState: "active",
         handler: () => {},
         condition: () => false,
      });

      expect(() => machine.transition("idle", "active", {})).toThrow(/no transition condition matched/);
      expect(machine.currentState).toBe("idle");
   });

   test("rejects a stale source state and an unregistered route", () => {
      const machine = createStateMachine("idle");

      expect(() => machine.transition("active", "idle")).toThrow(/current state is idle/);
      expect(() => machine.transition("idle", "active")).toThrow(/no handler registered/);
   });

   test("restores its prior state when a transition handler throws", () => {
      const machine = createStateMachine("idle");
      machine.registerTransition({
         fromState: "idle",
         toState: "active",
         handler: () => {
            throw new Error("handler failed");
         },
      });

      expect(() => machine.transition("idle", "active")).toThrow("handler failed");
      expect(machine.currentState).toBe("idle");
   });
});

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
      const machine = createDialogStateMachine(dialog);

      machine.show();
      expect(machine.currentState).toBe(DialogState.OPEN);
      expect(dialog.showModal).toHaveBeenCalledOnce();

      machine.close();
      expect(machine.currentState).toBe(DialogState.CLOSED);
      expect(dialog.close).toHaveBeenCalledOnce();

      machine.show();
      dialog.open = false;
      dialog.dispatchEvent(new Event("close"));
      expect(machine.currentState).toBe(DialogState.CLOSED);
   });
});
