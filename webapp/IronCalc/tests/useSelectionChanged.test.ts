// The host application hears about the selection once the person using the
// workbook has changed it, and not about the changes it makes itself.

import { readFile } from "node:fs/promises";
import { initSync, Model, type SelectedView } from "@ironcalc/wasm";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeAll, expect, test, vi } from "vitest";
import { useSelectionChanged } from "../src/components/Workbook/useSelectionChanged";

beforeAll(async () => {
  const buffer = await readFile("node_modules/@ironcalc/wasm/wasm_bg.wasm");
  initSync({ module: buffer });
});

function renderHook(
  model: Model,
  onSelectionChanged: (view: SelectedView) => void,
): ReturnType<typeof useSelectionChanged> {
  let selection: ReturnType<typeof useSelectionChanged> | undefined;
  const Workbook = () => {
    selection = useSelectionChanged(model, onSelectionChanged);
    return null;
  };
  renderToString(createElement(Workbook));
  if (!selection) {
    throw new Error("the hook did not run");
  }
  return selection;
}

test("a drag is reported once, with the range it ends on", () => {
  const model = new Model("workbook", "en", "UTC", "en");
  const onSelectionChanged = vi.fn();
  const selection = renderHook(model, onSelectionChanged);

  // The pointer goes down on B4 and crosses cells up to G20
  model.setSelectedCell(4, 2);
  model.onAreaSelecting(10, 4);
  model.onAreaSelecting(20, 7);
  // The pointer button is released
  selection.report();

  expect(onSelectionChanged).toHaveBeenCalledOnce();
  expect(onSelectionChanged.mock.calls[0][0]).toMatchObject({
    sheet: 0,
    row: 4,
    column: 2,
    range: [4, 2, 20, 7],
  });
});

test("nothing is reported when the selection did not change", () => {
  const model = new Model("workbook", "en", "UTC", "en");
  const onSelectionChanged = vi.fn();
  const selection = renderHook(model, onSelectionChanged);
  selection.report();
  model.setSelectedCell(3, 3);
  selection.report();
  selection.report();
  expect(onSelectionChanged).toHaveBeenCalledOnce();
});

test("a change of sheet is reported", () => {
  const model = new Model("workbook", "en", "UTC", "en");
  model.newSheet();
  model.setSelectedSheet(0);
  const onSelectionChanged = vi.fn();
  const selection = renderHook(model, onSelectionChanged);
  model.setSelectedSheet(1);
  selection.report();
  expect(onSelectionChanged).toHaveBeenCalledOnce();
  expect(onSelectionChanged.mock.calls[0][0]).toMatchObject({ sheet: 1 });
});

test("the changes the host makes itself are not reported", () => {
  const model = new Model("workbook", "en", "UTC", "en");
  const onSelectionChanged = vi.fn();
  const selection = renderHook(model, onSelectionChanged);
  model.setSelectedCell(5, 5);
  // the host calls `workbook.refresh()`
  selection.sync();
  selection.report();
  expect(onSelectionChanged).not.toHaveBeenCalled();
});
