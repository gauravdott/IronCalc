// The ranges the host application passes in `highlightedRanges` are outlined
// on their own sheet only, and follow the cells when the sheet scrolls. The
// assertions probe single pixels in the middle of cells, where the range's
// light fill is, so they hold on every platform.

import type { Canvas } from "@napi-rs/canvas";
import { expect, test } from "vitest";
import type WorksheetCanvas from "../../src/components/WorksheetCanvas/worksheetCanvas";
import { newModel, renderWorksheet } from "./harness";

const DEVICE_PIXEL_RATIO = 2;

const highlightedRanges = [
  // B2:C10 on the first sheet
  {
    sheet: 0,
    rowStart: 2,
    rowEnd: 10,
    columnStart: 2,
    columnEnd: 3,
    color: "#FF0000",
  },
  // D3 on the second sheet
  {
    sheet: 1,
    rowStart: 3,
    rowEnd: 3,
    columnStart: 4,
    columnEnd: 4,
    color: "#FF0000",
  },
];

// Whether the middle of the cell is tinted with the red of the ranges
function isTinted(
  canvas: Canvas,
  worksheet: WorksheetCanvas,
  row: number,
  column: number,
): boolean {
  const [x, y] = worksheet.getCoordinatesByCell(row, column);
  const [r, g, , a] = canvas
    .getContext("2d")
    .getImageData(
      Math.round((x + 20) * DEVICE_PIXEL_RATIO),
      Math.round((y + 8) * DEVICE_PIXEL_RATIO),
      1,
      1,
    ).data;
  return a > 0 && r > g + 10;
}

async function twoSheetWorksheet() {
  const model = await newModel();
  // newSheet selects the sheet it adds
  model.newSheet();
  model.setSelectedSheet(0);
  const { canvas, worksheet } = await renderWorksheet(model, {
    highlightedRanges,
  });
  return { model, canvas, worksheet };
}

test("a range is outlined on its own sheet", async () => {
  const { canvas, worksheet } = await twoSheetWorksheet();
  expect(isTinted(canvas, worksheet, 2, 2)).toBe(true);
  expect(isTinted(canvas, worksheet, 5, 3)).toBe(true);
  // outside the range
  expect(isTinted(canvas, worksheet, 5, 5)).toBe(false);
  // D3 is outlined on the second sheet, not on this one
  expect(isTinted(canvas, worksheet, 3, 4)).toBe(false);
});

test("after a sheet switch, the ranges of the other sheet are outlined", async () => {
  const { model, canvas, worksheet } = await twoSheetWorksheet();
  model.setSelectedSheet(1);
  worksheet.renderSheet();
  expect(isTinted(canvas, worksheet, 3, 4)).toBe(true);
  expect(isTinted(canvas, worksheet, 2, 2)).toBe(false);
});

test("a range follows its cells when the sheet scrolls", async () => {
  const { canvas, worksheet } = await twoSheetWorksheet();
  const [, rowFiveTop] = worksheet.getCoordinatesByCell(5, 1);
  const [, rowOneTop] = worksheet.getCoordinatesByCell(1, 1);
  worksheet.setScroll(0, rowFiveTop - rowOneTop);
  worksheet.renderSheet();
  expect(isTinted(canvas, worksheet, 6, 2)).toBe(true);
  expect(isTinted(canvas, worksheet, 10, 3)).toBe(true);
  expect(isTinted(canvas, worksheet, 11, 3)).toBe(false);
});

test("without highlighted ranges nothing is outlined", async () => {
  const model = await newModel();
  const { canvas, worksheet } = await renderWorksheet(model);
  expect(isTinted(canvas, worksheet, 2, 2)).toBe(false);
});

test("the outline has the range's own color on a screen of one pixel per dot", async () => {
  const model = await newModel();
  const { canvas, worksheet } = await renderWorksheet(model, {
    highlightedRanges,
    devicePixelRatio: 1,
  });
  // Along the left edge of the range, over a few of its dashes
  const [x, y] = worksheet.getCoordinatesByCell(4, 2);
  const { data } = canvas
    .getContext("2d")
    .getImageData(Math.round(x) - 1, Math.round(y), 1, 20);
  const reds = Array.from({ length: 20 }, (_, i) =>
    data.slice(4 * i, 4 * i + 3),
  );
  expect(reds.some(([r, g, b]) => r > 240 && g < 60 && b < 60)).toBe(true);
});
