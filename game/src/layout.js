// Geometry and hit-testing for Sunpatch Garden.
//
// One fixed canvas (960x600) and one layout table, shared by the renderer and
// the input handler so a click always lands where the picture says it does.

export const CANVAS_W = 960;
export const CANVAS_H = 600;
export const BEDS = 4;

export const HEADER = { x: 0, y: 0, w: 960, h: 56 };
export const CARDS = { x: 16, y: 64, w: 224, h: 64, gap: 8 };
export const GARDEN = { x: 16, y: 136, w: 928, h: 304 };
export const BED = { w: 224, h: 304, gap: 8, pad: 8, labelH: 24 };
export const PLOT = { w: 64, h: 128, gap: 8 };
export const TOOLBAR = { x: 16, y: 452, w: 928, h: 52 };
export const TOOL = { w: 118, h: 44, gap: 10 };
export const END_DAY = { w: 150, h: 44 };
export const MESSAGE = { x: 16, y: 520, w: 928, h: 24 };
export const HINT = { x: 16, y: 552, w: 928, h: 28 };

export const BED_NAMES = ['Sunny Bed', 'Herb Bed', 'Berry Bed', 'Moon Bed'];

/** Rectangle of seed card i (0-3). */
export function cardRect(i) {
  return {
    x: CARDS.x + i * (CARDS.w + CARDS.gap),
    y: CARDS.y,
    w: CARDS.w,
    h: CARDS.h,
  };
}

/** Rectangle of the buy (+) button on seed card i. */
export function buyRect(i) {
  const c = cardRect(i);
  return { x: c.x + c.w - 34, y: c.y + 8, w: 26, h: 26 };
}

/** Rectangle of bed b (0-3). */
export function bedRect(b) {
  return {
    x: GARDEN.x + b * (BED.w + BED.gap),
    y: GARDEN.y,
    w: BED.w,
    h: BED.h,
  };
}

/** Rectangle of plot `index` (0-23: bed * 6 + slot, slots row-major 3x2). */
export function plotRect(index) {
  const bed = Math.floor(index / 6);
  const slot = index % 6;
  const col = slot % 3;
  const row = Math.floor(slot / 3);
  const b = bedRect(bed);
  return {
    x: b.x + BED.pad + col * (PLOT.w + PLOT.gap),
    y: b.y + BED.pad + BED.labelH + row * (PLOT.h + PLOT.gap),
    w: PLOT.w,
    h: PLOT.h,
    cx: b.x + BED.pad + col * (PLOT.w + PLOT.gap) + PLOT.w / 2,
    cy: b.y + BED.pad + BED.labelH + row * (PLOT.h + PLOT.gap) + PLOT.h / 2,
  };
}

/** Rectangle of tool button i (0-3, in TOOLS order). */
export function toolRect(i) {
  return {
    x: TOOLBAR.x + i * (TOOL.w + TOOL.gap),
    y: TOOLBAR.y + 4,
    w: TOOL.w,
    h: TOOL.h,
  };
}

/** Rectangle of the End Day button. */
export function endDayRect() {
  return {
    x: TOOLBAR.x + 4 * (TOOL.w + TOOL.gap) + 8,
    y: TOOLBAR.y + 4,
    w: END_DAY.w,
    h: END_DAY.h,
  };
}

/** Rectangle of the help (?) button in the header. */
export function helpRect() {
  return { x: 916, y: 12, w: 32, h: 32 };
}

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/**
 * What a click at canvas coordinates (x, y) hits, or null.
 * Order matters: buy buttons sit on top of their cards.
 */
export function hitAt(x, y) {
  if (inside(helpRect(), x, y)) return { kind: 'help' };
  for (let i = 0; i < 4; i++) {
    if (inside(buyRect(i), x, y)) return { kind: 'buy', index: i };
  }
  for (let i = 0; i < 4; i++) {
    if (inside(cardRect(i), x, y)) return { kind: 'card', index: i };
  }
  for (let i = 0; i < 24; i++) {
    if (inside(plotRect(i), x, y)) return { kind: 'plot', index: i };
  }
  for (let i = 0; i < 4; i++) {
    if (inside(toolRect(i), x, y)) return { kind: 'tool', index: i };
  }
  if (inside(endDayRect(), x, y)) return { kind: 'endday' };
  return null;
}
