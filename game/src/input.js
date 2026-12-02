// Mouse and keyboard input for Sunpatch Garden.
//
// Clicks are resolved through layout.hitAt, so the tool always does what the
// picture promises. Keys: 1-4 tools, N end day, R restart, M mute, H help.

import { CROPS } from './crops.js';
import { hitAt, plotRect } from './layout.js';
import { buySeed, endDay, harvestAt, netAt, newGame, plantAt, waterAt } from './world.js';
import { playSound, setMuted } from './audio.js';

const TOOL_KEYS = { 1: 'seed', 2: 'water', 3: 'harvest', 4: 'net' };

/** Apply the selected tool to a plot and play its sound. */
function useToolOnPlot(world, index) {
  const p = plotRect(index);
  let sound = null;
  if (world.tool === 'seed') sound = plantAt(world, index, p.cx, p.cy);
  else if (world.tool === 'water') sound = waterAt(world, index, p.cx, p.cy);
  else if (world.tool === 'harvest') sound = harvestAt(world, index, p.cx, p.cy);
  else sound = netAt(world, index, p.cx, p.cy);
  playSound(sound);
}

/**
 * Handle a click at canvas coordinates. Returns a fresh world when the
 * player restarts, otherwise null.
 */
export function handleClick(world, x, y) {
  if (world.help) {
    world.help = false;
    return null;
  }
  if (world.over) return null;
  const hit = hitAt(x, y);
  if (!hit) return null;
  if (hit.kind === 'help') {
    world.help = true;
    return null;
  }
  if (hit.kind === 'buy') {
    playSound(buySeed(world, CROPS[hit.index].id));
    return null;
  }
  if (hit.kind === 'card') {
    world.crop = CROPS[hit.index].id;
    world.tool = 'seed';
    world.message = `Selected ${CROPS[hit.index].name} seeds — click a plot to plant.`;
    return null;
  }
  if (hit.kind === 'tool') {
    world.tool = ['seed', 'water', 'harvest', 'net'][hit.index];
    return null;
  }
  if (hit.kind === 'endday') {
    playSound(endDay(world));
    return null;
  }
  if (hit.kind === 'plot') {
    useToolOnPlot(world, hit.index);
    return null;
  }
  return null;
}

/**
 * Handle a key press. Returns a fresh world on restart, otherwise null.
 * `world` is mutated for tool/day/mute/help changes.
 */
export function handleKey(world, key) {
  const k = key.toLowerCase();
  if (k === 'r') return newGame(world.seed);
  if (k === 'm') {
    world.muted = !world.muted;
    setMuted(world.muted);
    world.message = world.muted ? 'Sound muted.' : 'Sound on.';
    return null;
  }
  if (k === 'h') {
    world.help = !world.help;
    return null;
  }
  if (world.over || world.help) return null;
  if (TOOL_KEYS[k]) {
    world.tool = TOOL_KEYS[k];
    return null;
  }
  if (k === 'n') {
    playSound(endDay(world));
    return null;
  }
  return null;
}

/** Track the mouse for the hover ring and the tool-in-hand cursor. */
export function handleMove(world, x, y, inside) {
  world.cursor.x = x;
  world.cursor.y = y;
  world.cursor.inside = inside;
}
