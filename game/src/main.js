// Boot and frame loop for Sunpatch Garden.
//
// Wires the canvas to the world: mouse and keyboard in, one draw per frame
// out. With `?shot=` in the URL the game stages one frozen moment for a
// screenshot instead of playing; without it, the garden plays live. The
// animation is visual only — the rules never read the clock.

import { CANVAS_H, CANVAS_W } from './layout.js';
import { drawWorld } from './render.js';
import { handleClick, handleKey, handleMove } from './input.js';
import { newGame, tick } from './world.js';
import { readShotParams, stageShot } from './shots.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('hint');
const status = document.getElementById('status');

const { shot, seed } = readShotParams();
const frozen = shot === 'start' || shot === 'play' || shot === 'end';
let world = frozen ? stageShot(shot, seed) : newGame(seed);
setMuted(false);

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  handleMove(world, p.x, p.y, true);
});

canvas.addEventListener('mouseleave', () => {
  handleMove(world, world.cursor.x, world.cursor.y, false);
});

canvas.addEventListener('click', (event) => {
  const p = canvasPoint(event);
  const next = handleClick(world, p.x, p.y);
  if (next) world = next;
  announce();
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const next = handleKey(world, event.key);
  if (next) world = next;
  announce();
});

function announce() {
  if (!status) return;
  const ripe = world.plots.filter((p) => p.crop && p.points >= 3).length;
  status.textContent = `Day ${world.day} of 28, ${world.coins} coins, ${ripe} ripe crops. ${world.message}`;
}

let frame = 0;
function loop() {
  tick(world);
  drawWorld(ctx, world, frame);
  frame += 1;
  if (!frozen) requestAnimationFrame(loop);
}

// One frozen frame for a screenshot, or the live loop for a player.
drawWorld(ctx, world, 0);
announce();
window.__shotReady = true;
if (!frozen) requestAnimationFrame(loop);

if (hint) {
  hint.textContent = frozen
    ? 'Sunpatch Garden — staged screenshot'
    : 'WASD not needed · CLICK a plot to use the tool · 1-4 tools · N end day · R restart · M mute · H help';
}
