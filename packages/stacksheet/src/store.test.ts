import { describe, expect, it, vi } from "vitest";

import { resolveConfig } from "./config";
import { createSheetStore } from "./store";

const MyComponent = () => null;
const MySheet = () => null;
const SheetA = () => null;
const SheetB = () => null;

// Three references that share a name, as an inline arrow re-created per render does.
const namesakes = [() => null, () => null, () => null].map((component) =>
  Object.assign(component, { displayName: "Inline" }),
);

const makeStore = (overrides = {}) => {
  const config = resolveConfig(overrides);

  return createSheetStore(config);
};

describe(createSheetStore, () => {
  it("starts with an empty stack", () => {
    const { store } = makeStore();

    expect(store.getState().stack).toStrictEqual([]);
  });

  // ── open ────────────────────────────────────
  describe("open", () => {
    it("opens with a string type", () => {
      const { store } = makeStore();
      store.getState().open("settings", "id1", { theme: "dark" });
      const state = store.getState();

      expect(state.stack).toHaveLength(1);
      expect(state.stack[0]?.type).toBe("settings");
      expect(state.stack[0]?.id).toBe("id1");
      expect(state.stack[0]?.data).toStrictEqual({ theme: "dark" });
    });

    it("replaces the entire stack", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().push("b", "2", {});

      expect(store.getState().stack).toHaveLength(2);

      store.getState().open("c", "3", {});

      expect(store.getState().stack).toHaveLength(1);
      expect(store.getState().stack[0]?.type).toBe("c");
    });

    it("opens with an ad-hoc component", () => {
      const { store } = makeStore();
      store.getState().open(MyComponent, { title: "Test" });
      const state = store.getState();

      expect(state.stack).toHaveLength(1);
      expect(state.stack[0]?.data).toStrictEqual({ title: "Test" });
    });

    it("falls back to a generated id when crypto.randomUUID is unavailable", () => {
      // crypto.randomUUID only exists in secure contexts — plain-HTTP LAN
      // dev servers must not throw.
      vi.stubGlobal("crypto", {});

      try {
        const { store } = makeStore();
        store.getState().open(SheetA, {});
        store.getState().push(SheetB, {});
        const [first, second] = store.getState().stack;

        expect(first?.id).toMatch(/^sheet-/u);
        expect(second?.id).toMatch(/^sheet-/u);
        expect(first?.id).not.toBe(second?.id);
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it("stores per-sheet presentation options separately from data", () => {
      const { store } = makeStore();
      store.getState().open("settings", "id1", { theme: "dark" }, { ariaLabel: "Settings" });
      const [item] = store.getState().stack;

      expect(item?.ariaLabel).toBe("Settings");
      expect(item?.data).toStrictEqual({ theme: "dark" });
    });
  });

  // ── push ────────────────────────────────────
  describe("push", () => {
    it("adds to the stack", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().push("b", "2", {});

      expect(store.getState().stack).toHaveLength(2);
      expect(store.getState().stack[1]?.type).toBe("b");
    });

    it("respects maxDepth by replacing top", () => {
      const { store } = makeStore({ maxDepth: 2 });
      store.getState().open("a", "1", {});
      store.getState().push("b", "2", {});
      store.getState().push("c", "3", {});
      const state = store.getState();

      expect(state.stack).toHaveLength(2);
      expect(state.stack[0]?.type).toBe("a");
      expect(state.stack[1]?.type).toBe("c");
    });
  });

  // ── pop ─────────────────────────────────────
  describe("pop", () => {
    it("removes the top item", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().push("b", "2", {});
      store.getState().pop();
      const state = store.getState();

      expect(state.stack).toHaveLength(1);
      expect(state.stack[0]?.type).toBe("a");
    });

    it("closes when popping last item", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().pop();

      expect(store.getState().stack).toHaveLength(0);
    });
  });

  // ── close ───────────────────────────────────
  describe("close", () => {
    it("clears the entire stack", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().push("b", "2", {});
      store.getState().close();

      expect(store.getState().stack).toHaveLength(0);
    });
  });

  // ── replace ─────────────────────────────────
  describe("replace", () => {
    it("swaps the top item", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().push("b", "2", {});
      store.getState().replace("c", "3", {});
      const state = store.getState();

      expect(state.stack).toHaveLength(2);
      expect(state.stack[1]?.type).toBe("c");
    });

    it("acts like open when stack is empty", () => {
      const { store } = makeStore();
      store.getState().replace("a", "1", {});

      expect(store.getState().stack).toHaveLength(1);
    });
  });

  // ── swap ────────────────────────────────────
  describe("swap", () => {
    it("changes content of top item without changing id", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      const originalId = store.getState().stack[0]?.id;
      store.getState().swap("b", { value: 42 });
      const state = store.getState();

      expect(state.stack[0]?.id).toBe(originalId);
      expect(state.stack[0]?.type).toBe("b");
      expect(state.stack[0]?.data).toStrictEqual({ value: 42 });
    });

    it("does nothing when stack is empty", () => {
      const { store } = makeStore();
      store.getState().swap("b", {});

      expect(store.getState().stack).toHaveLength(0);
    });

    it("updates per-sheet presentation options when provided", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", { value: 1 }, { ariaLabel: "Original label" });
      store.getState().swap("b", { value: 2 }, { ariaLabel: "Updated label" });
      const [item] = store.getState().stack;

      expect(item?.ariaLabel).toBe("Updated label");
      expect(item?.data).toStrictEqual({ value: 2 });
    });
  });

  // ── width and dismissible ───────────────────
  describe("width and dismissible", () => {
    it("keeps width and dismissible per item", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {}, { dismissible: false, width: 560 });
      store.getState().push("b", "2", {});
      store.getState().push("c", "3", {}, { dismissible: true, width: 400 });
      const [first, second, third] = store.getState().stack;

      expect(first).toMatchObject({ dismissible: false, width: 560 });
      expect(second).not.toHaveProperty("dismissible");
      expect(second).not.toHaveProperty("width");
      expect(third).toMatchObject({ dismissible: true, width: 400 });
    });

    it("carries the options through a component command", () => {
      const { store } = makeStore();
      store.getState().open(SheetA, {}, { dismissible: false, width: 480 });

      expect(store.getState().stack[0]).toMatchObject({
        dismissible: false,
        width: 480,
      });
    });

    it("swap keeps the top item's values unless new ones are given", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {}, { dismissible: false, width: 560 });
      store.getState().swap("b", {});

      expect(store.getState().stack[0]).toMatchObject({
        dismissible: false,
        width: 560,
      });

      store.getState().swap("c", {}, { dismissible: true, width: 400 });

      expect(store.getState().stack[0]).toMatchObject({
        dismissible: true,
        width: 400,
      });
    });
  });

  // ── navigate ────────────────────────────────
  describe("navigate", () => {
    it("opens when stack is empty", () => {
      const { store } = makeStore();
      store.getState().navigate("a", "1", {});

      expect(store.getState().stack).toHaveLength(1);
    });

    it("replaces when same type is on top", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", { v: 1 });
      store.getState().navigate("a", "2", { v: 2 });
      const state = store.getState();

      expect(state.stack).toHaveLength(1);
      expect(state.stack[0]?.data).toStrictEqual({ v: 2 });
    });

    it("pushes when different type is on top", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().navigate("b", "2", {});

      expect(store.getState().stack).toHaveLength(2);
    });
  });

  // ── remove ──────────────────────────────────
  describe("remove", () => {
    it("removes a specific item by id", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().push("b", "2", {});
      store.getState().remove("1");
      const state = store.getState();

      expect(state.stack).toHaveLength(1);
      expect(state.stack[0]?.id).toBe("2");
    });

    it("closes when removing the last item", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().remove("1");

      expect(store.getState().stack).toHaveLength(0);
    });

    it("does nothing for non-existent id", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().remove("nonexistent");

      expect(store.getState().stack).toHaveLength(1);
    });
  });

  // ── setData ─────────────────────────────────
  describe("setData", () => {
    it("updates data on a specific sheet", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", { v: 1 });
      store.getState().setData("a", "1", { v: 2 });

      expect(store.getState().stack[0]?.data).toStrictEqual({ v: 2 });
    });

    it("does nothing for non-existent id", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", { v: 1 });
      store.getState().setData("a", "999", { v: 2 });

      expect(store.getState().stack[0]?.data).toStrictEqual({ v: 1 });
    });
  });

  // ── Sheets opened by component ──────────────
  describe("sheets opened by component", () => {
    it("holds the component itself as the Sheet's type", () => {
      const { store } = makeStore();
      store.getState().open(SheetA, {});
      store.getState().push(SheetB, {});

      expect(store.getState().stack.map((item) => item.type)).toStrictEqual([SheetA, SheetB]);
    });

    it("navigate detects same component type", () => {
      const { store } = makeStore();
      store.getState().open(MySheet, { v: 1 });
      store.getState().navigate(MySheet, { v: 2 });

      // Same type → replace, not push
      expect(store.getState().stack).toHaveLength(1);
      expect(store.getState().stack[0]?.data).toStrictEqual({ v: 2 });
    });

    it("navigate pushes a different component", () => {
      const { store } = makeStore();
      store.getState().open(SheetA, {});
      store.getState().navigate(SheetB, {});

      expect(store.getState().stack.map((item) => item.type)).toStrictEqual([SheetA, SheetB]);
    });

    it("swap puts a component in the top Sheet and keeps its id", () => {
      const { store } = makeStore();
      store.getState().open("a", "1", {});
      store.getState().swap(SheetB, { v: 2 });

      expect(store.getState().stack).toStrictEqual([
        { ariaLabel: undefined, data: { v: 2 }, id: "1", type: SheetB },
      ]);
    });

    it("warns once when a namesake of a component in the stack is opened", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const { store } = makeStore();

      for (const component of namesakes) {
        store.getState().push(component, {});
      }

      expect(warn).toHaveBeenCalledOnce();
      expect(warn.mock.calls[0]?.[0]).toContain('"Inline"');

      warn.mockRestore();
    });

    it("does not warn when the same component is opened again", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const { store } = makeStore();
      store.getState().open(MySheet, {});
      store.getState().push(MySheet, {});

      expect(warn).not.toHaveBeenCalled();

      warn.mockRestore();
    });
  });

  // ── Close reason ────────────────────────────
  describe("close reason", () => {
    it("is programmatic for the store's own close, pop and remove", () => {
      const bundle = makeStore();
      const actions = bundle.store.getState();

      for (const empty of [
        actions.close,
        actions.pop,
        () => {
          actions.remove("1");
        },
      ]) {
        actions.open("a", "1", {});
        bundle.close("backdrop");
        actions.open("a", "1", {});
        empty();

        expect(bundle.getCloseReason()).toBe("programmatic");
      }
    });

    it("names the dismissal that emptied the stack", () => {
      const bundle = makeStore();
      bundle.store.getState().open("a", "1", {});
      bundle.close("backdrop");

      expect(bundle.getCloseReason()).toBe("backdrop");

      bundle.store.getState().open("a", "1", {});
      bundle.pop("swipe");

      expect(bundle.getCloseReason()).toBe("swipe");
      expect(bundle.store.getState().stack).toHaveLength(0);
    });

    it("does not carry a reason over from a dismissal that left Sheets open", () => {
      const bundle = makeStore();
      const actions = bundle.store.getState();
      actions.open("a", "1", {});
      actions.push("b", "2", {});
      bundle.pop("escape");

      expect(actions.pop).toBeTypeOf("function");
      expect(bundle.store.getState().stack).toHaveLength(1);

      actions.close();

      expect(bundle.getCloseReason()).toBe("programmatic");
    });

    it("keeps the reason when a later dismissal finds the stack already empty", () => {
      const bundle = makeStore();
      bundle.store.getState().open("a", "1", {});
      bundle.pop("swipe");
      bundle.store.getState().close();
      bundle.store.getState().pop();

      expect(bundle.getCloseReason()).toBe("swipe");
    });
  });
});
