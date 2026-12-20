import type { Model, SelectedView } from "@ironcalc/wasm";
import { useRef } from "react";

// The selected sheet, cell and range, to tell whether the selection changed
function selectionKey(view: SelectedView): string {
  return [view.sheet, view.row, view.column, ...view.range].join(",");
}

/**
 * Tells the host application about the selection when the person using the
 * workbook has changed it (see `onSelectionChanged` in `IronCalc`).
 *
 * The workbook calls `report` when a pointer button or a key is released and
 * after a click: a drag is reported once, when it ends, not at every cell it
 * crosses. `sync` takes the current selection as the one the host knows, for
 * the changes the host makes itself.
 */
export function useSelectionChanged(
  model: Model,
  onSelectionChanged?: (view: SelectedView) => void,
): { report: () => void; sync: () => void } {
  const reported = useRef<{ model: Model; key: string } | null>(null);
  // A new model starts from its own selection
  if (reported.current?.model !== model) {
    reported.current = {
      model,
      key: selectionKey(model.getSelectedView()),
    };
  }
  const state = reported.current;
  return {
    report: () => {
      const view = model.getSelectedView();
      const key = selectionKey(view);
      if (key !== state.key) {
        state.key = key;
        onSelectionChanged?.(view);
      }
    },
    sync: () => {
      state.key = selectionKey(model.getSelectedView());
    },
  };
}
