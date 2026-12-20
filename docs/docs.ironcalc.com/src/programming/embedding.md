---
layout: doc
outline: deep
lang: en-US
---

# Embedding IronCalc

The IronCalc **widget** is the spreadsheet itself, ready to embed in your website or your product: the toolbar, the formula bar, the grid, the sheet tabs and the side drawers. It does not include the top bar (the file name, the **Share** button and the menus) or the browser of workbooks of the web application. See [The Web Application and the Widget](/web-application/about#the-web-application-and-the-widget) for the difference.

There are two ways to use it: the embed script, which is the quickest, and the React component.

## The Embed Script

The script puts the spreadsheet in an iframe, with a small API.

1. Include the script:

   ```html
   <script src="https://embed.ironcalc.com/embed.js"></script>
   ```

2. Add a container:

   ```html
   <div id="sheet"></div>
   ```

3. Mount the spreadsheet:

   ```html
   <script>
     async function main() {
       const response = await fetch("example.ic");
       const workbookBytes = await response.arrayBuffer();

       IronCalcEmbed.mount("#sheet", {
         workbookBytes,
         theme: "system",
         style: {
           width: "100%",
           height: "600px",
           border: "1px solid #e5e5e5",
           borderRadius: "8px",
         },
       });
     }

     main();
   </script>
   ```

`IronCalcEmbed.mount(target, options)` replaces the content of `target`, a CSS selector or an element, with the spreadsheet, and returns the iframe. These are the options:

| Option | What it does |
| --- | --- |
| `workbookBytes` | The workbook to open, as an `ArrayBuffer` of an `.ic` file. Without it, the spreadsheet opens an empty workbook. The buffer is transferred to the iframe, so you cannot use it again afterwards. |
| `theme` | The color scheme: `"light"` (the default), `"dark"`, or `"system"` to follow the visitor's operating system. |
| `style` | CSS properties applied to the iframe, such as `width`, `height` and `border`. |
| `title` | The title of the iframe, for accessibility. The default is `IronCalc spreadsheet`. |
| `loading` | `"lazy"` (the default) or `"eager"`. |
| `src` | The address of the page in the iframe. The default is `https://embed.ironcalc.com/`. |

### Following Your Site's Theme

If your site has its own light and dark switch, keep the spreadsheet in sync with `setTheme`, which takes the iframe that `mount` returned:

```js
const iframe = IronCalcEmbed.mount("#sheet", { workbookBytes, theme: "light" });

// later, when the visitor switches your site to dark mode
IronCalcEmbed.setTheme(iframe, "dark");
```

### Making an .ic File

The embed script opens workbooks in the `.ic` format of IronCalc. To make one from an Excel file, use the `xlsx_2_icalc` tool of the [IronCalc repository](https://github.com/ironcalc/IronCalc):

```
cargo run -p ironcalc --bin xlsx_2_icalc -- book.xlsx book.ic
```

## The React Component

The widget is also published as the npm package [`@ironcalc/workbook`](https://www.npmjs.com/package/@ironcalc/workbook), a React component that you can use directly in your application. You load the engine, create a model, and pass it to the component:

```tsx
import { IronCalc, init, Model } from "@ironcalc/workbook";
import "@ironcalc/workbook/style.css";

await init(); // loads the engine, which is WebAssembly

// a new workbook: name, locale, timezone and language
const model = new Model("Workbook", "en", "UTC", "en");
// or open a saved one: Model.fromBytes(bytes, "en")

function Spreadsheet() {
  return <IronCalc model={model} />;
}
```

The component has these properties:

| Property | What it does |
| --- | --- |
| `model` | The workbook to show. Required. |
| `canEdit` | When `false`, the widget has no toolbar, the formula bar is read-only and edits are blocked. The default is `true`. |
| `themeVariables` | The colors of the widget. The package exports `darkThemeVariables` for the dark theme. |
| `rootContainer` | The element that receives the theme. The default is `document.body`. |
| `highlightedRanges` | Ranges to outline, see [Outlining Ranges](#outlining-ranges). |
| `onSelectionChanged` | Called when the selection changes, see [Following the Selection](#following-the-selection). |

A reference to the component gives you `setLanguage(language)` to change the language, see [Languages](/features/languages), and `workbook`, with the actions of the open workbook.

### Outlining Ranges

To draw attention to some cells, for example the ranges your product found or uses, pass them in `highlightedRanges`. Each range is outlined on its own sheet with a dashed border and a light fill of its color, as the ranges of a formula being edited are:

```tsx
<IronCalc
  model={model}
  highlightedRanges={[
    // B4:G20 on the first sheet
    { sheet: 0, rowStart: 4, rowEnd: 20, columnStart: 2, columnEnd: 7, color: "#1A73E8" },
  ]}
/>
```

`sheet` is the index of the sheet, starting at 0, and rows and columns start at 1, with `rowStart` not after `rowEnd` and `columnStart` not after `columnEnd`. `color` is a hex color. The outlines stay when the sheet scrolls and when another sheet is selected, and the widget redraws them when the list changes.

### Following the Selection

To know which cells the person using the spreadsheet chose, pass `onSelectionChanged`. It receives the selected view, the object that `model.getSelectedView()` returns:

```tsx
<IronCalc
  model={model}
  onSelectionChanged={(view) => {
    // view.sheet is the index of the sheet, view.range is
    // [rowStart, columnStart, rowEnd, columnEnd]
    console.log(view.sheet, view.range);
  }}
/>
```

It is called once the selection is complete: when a drag with the pointer ends, and after a click, a key or a sheet switch, but not at every cell a drag crosses. The start of a range is the cell where the drag began, so `rowStart` can be greater than `rowEnd`. When your product changes the selection itself and shows it with `workbook.refresh()`, the function is not called.

::: info
The widget has no File or View menu, and it does not open or save files by itself. Your product decides how workbooks are loaded and saved.
:::
