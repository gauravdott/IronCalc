import type { Model, SelectedView } from "@ironcalc/wasm";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { I18nextProvider } from "react-i18next";
import Workbook from "./components/Workbook/Workbook.tsx";
import type { WorkbookActions } from "./components/Workbook/workbookActions";
import { type ActiveRange, WorkbookState } from "./components/workbookState.ts";
import i18n from "./i18n";
import "./theme/theme.css";
import "./index.css";
import {
  type PartialIronCalcThemeVariables,
  setThemeVariables,
  unsetThemeVariables,
} from "./theme";

interface IronCalcProperties {
  model: Model;
  themeVariables?: PartialIronCalcThemeVariables;
  rootContainer?: HTMLElement | null;
  /** When false, renders without the toolbar, the formula bar is read-only and all edits are blocked. */
  canEdit?: boolean;
  /**
   * Ranges outlined on their own sheets with a dashed border and a light fill
   * of their color, as the ranges of a formula being edited are. They stay
   * through scrolling and sheet switches, and the sheet is redrawn when the
   * list changes.
   */
  highlightedRanges?: ActiveRange[];
  /**
   * Called with the selected view (`model.getSelectedView()`) when the person
   * using the workbook changes the selection: when a drag with the pointer
   * ends, after a click, a key or a sheet switch. Changes the host makes to
   * the model and then shows with `workbook.refresh()` are not reported.
   */
  onSelectionChanged?: (view: SelectedView) => void;
  /**
   * When false, the workbook doesn't take the keyboard focus until the person
   * using it moves there, for a page that holds more than the workbook.
   */
  autoFocus?: boolean;
  /** The name of the workbook for a screen reader. */
  label?: string;
}

export interface IronCalcHandle {
  setLanguage: (language: string) => void;
  readonly workbook: WorkbookActions | null;
}

const IronCalc = forwardRef<IronCalcHandle, IronCalcProperties>(
  (
    {
      themeVariables,
      model,
      rootContainer,
      canEdit = true,
      highlightedRanges,
      onSelectionChanged,
      autoFocus = true,
      label,
    },
    ref,
  ) => {
    const root = rootContainer ?? document.body;
    const workbookRef = useRef<WorkbookActions>(null);
    // One for the component's lifetime: a new one per render would drop the
    // cell being edited whenever the parent re-renders
    const [workbookState] = useState(() => new WorkbookState());
    useEffect(() => {
      if (root.classList.contains("ic-root")) {
        console.warn("rootContainer already in use:", root);
      }
      root.classList.add("ic-root");
      return () => root.classList.remove("ic-root");
    }, [root]);

    useLayoutEffect(() => {
      if (themeVariables) {
        setThemeVariables(themeVariables, root);
        return () => unsetThemeVariables(root);
      }
    }, [root, themeVariables]);

    useImperativeHandle(ref, () => ({
      setLanguage(language: string) {
        if (i18n.language !== language) {
          i18n.changeLanguage(language);
          const lang = language.split("-")[0];
          model.setLanguage(lang);
        }
      },
      // A getter so the host always sees the actions of the latest render
      get workbook() {
        return workbookRef.current;
      },
    }));

    return (
      <div className="ic-widget">
        <I18nextProvider i18n={i18n}>
          <Workbook
            ref={workbookRef}
            model={model}
            workbookState={workbookState}
            canEdit={canEdit}
            highlightedRanges={highlightedRanges}
            onSelectionChanged={onSelectionChanged}
            autoFocus={autoFocus}
            label={label}
          />
        </I18nextProvider>
      </div>
    );
  },
);

IronCalc.displayName = "IronCalc";

export default IronCalc;
