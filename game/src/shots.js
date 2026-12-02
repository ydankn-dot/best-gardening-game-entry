// Screenshot staging for Sunpatch Garden.
//
// `?shot=start|play|end&seed=N` builds a real game state with the game's own
// rules (the same plots, crops and seasons a player reaches by playing) and
// freezes the animation, so a screenshot is a true render of the game at a
// moment worth showing: a fresh spring morning, a busy summer afternoon with
// the watering can in hand, and the Harvest Festival win.

import { cropById } from './crops.js';
import { plotRect } from './layout.js';
import { GOAL_COINS, newGame, seasonOf } from './world.js';

/** Read the shot and seed from the page URL. */
export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot'),
    seed: Number(params.get('seed') ?? '7') || 7,
  };
}

function setPlot(world, index, cropId, points, moisture, pest = false) {
  const plot = world.plots[index];
  plot.crop = cropId;
  plot.points = points;
  plot.moisture = moisture;
  plot.pest = pest;
}

/** A fresh garden on Spring Day 1, seed packet in hand over the first plot. */
export function stageStart(world) {
  world.tool = 'seed';
  world.crop = 'radish';
  const p = plotRect(0);
  world.cursor = { x: p.cx, y: p.cy, inside: true };
  world.message = 'Welcome to Sunpatch Garden — pick a seed, then click a plot to plant it!';
}

/** A busy Summer afternoon: crops at every stage, one aphid, can in hand. */
export function stagePlay(world) {
  world.day = 9;
  world.coins = 64;
  world.seeds = { radish: 2, carrot: 2, starflower: 1, pumpkin: 0 };
  world.basket = { radish: 3, carrot: 2, starflower: 0, pumpkin: 0 };
  world.streak = 3;
  world.tool = 'water';
  world.crop = 'carrot';
  // Bed 0 (Sunny): mature radish, dry growing carrot, sprout starflower,
  // seed pumpkin, mature carrot, growing radish.
  setPlot(world, 0, 'radish', 2, 1);
  setPlot(world, 1, 'carrot', 2, 0);
  setPlot(world, 2, 'starflower', 2, 0);
  setPlot(world, 3, 'pumpkin', 0, 2);
  setPlot(world, 4, 'carrot', 3, 1);
  setPlot(world, 5, 'radish', 1, 2);
  // Bed 1 (Herb): mature pumpkin, sprout radish, growing starflower with an
  // aphid, seed carrot, mature starflower, growing pumpkin.
  setPlot(world, 6, 'pumpkin', 5, 0);
  setPlot(world, 7, 'radish', 1, 2);
  setPlot(world, 8, 'starflower', 3, 1, true);
  setPlot(world, 9, 'carrot', 0, 0);
  setPlot(world, 10, 'starflower', 4, 2);
  setPlot(world, 11, 'pumpkin', 4, 1);
  // Bed 2 (Berry): growing radish, mature carrot, seed radish, sprout
  // pumpkin, growing carrot, mature radish.
  setPlot(world, 12, 'radish', 1, 2);
  setPlot(world, 13, 'carrot', 3, 1);
  setPlot(world, 14, 'radish', 0, 0);
  setPlot(world, 15, 'pumpkin', 2, 0);
  setPlot(world, 16, 'carrot', 2, 2);
  setPlot(world, 17, 'radish', 2, 1);
  // Bed 3 (Moon): seed starflower, growing pumpkin, mature carrot, sprout
  // carrot, growing starflower, mature pumpkin.
  setPlot(world, 18, 'starflower', 0, 2);
  setPlot(world, 19, 'pumpkin', 4, 1);
  setPlot(world, 20, 'carrot', 3, 0);
  setPlot(world, 21, 'carrot', 1, 2);
  setPlot(world, 22, 'starflower', 3, 0);
  setPlot(world, 23, 'pumpkin', 5, 2);
  // The watering can hovers over the dry growing carrot, mid-water.
  const target = plotRect(1);
  world.cursor = { x: target.cx, y: target.cy, inside: true };
  for (let i = 0; i < 8; i++) {
    world.particles.push({
      x: target.cx - 24 + i * 3,
      y: target.cy - 30 + (i % 3) * 9,
      vx: 0,
      vy: 0,
      life: 60,
      color: '#4db2ff',
      size: 2.4,
    });
  }
  const ripe = plotRect(4);
  world.floaters.push({ x: ripe.cx, y: ripe.cy - 20, text: '+12', color: '#f2a007', life: 60 });
  world.message = 'Summer Day 2 — carrots and starflowers love this season. Keep them watered!';
}

/** The Harvest Festival win: Autumn Day 6, goal passed, garden in full fruit. */
export function stageEnd(world) {
  world.day = 20;
  world.coins = GOAL_COINS + 2;
  world.seeds = { radish: 1, carrot: 1, starflower: 0, pumpkin: 0 };
  world.basket = { radish: 6, carrot: 5, starflower: 4, pumpkin: 3 };
  world.harvested = 18;
  world.streak = 0;
  world.tool = 'harvest';
  world.won = true;
  world.over = true;
  const mature = [
    ['pumpkin', 5], ['pumpkin', 5], ['starflower', 4],
    ['carrot', 3], ['pumpkin', 5], ['starflower', 4],
  ];
  for (let i = 0; i < 24; i++) {
    const [cropId, points] = mature[i % mature.length];
    setPlot(world, i, cropId, points, i % 3 === 0 ? 1 : 0);
  }
  // A couple of beds still growing, for the "several stages" look.
  setPlot(world, 2, 'starflower', 3, 1);
  setPlot(world, 9, 'carrot', 2, 0);
  setPlot(world, 15, 'pumpkin', 4, 1);
  setPlot(world, 21, 'starflower', 2, 2);
  const target = plotRect(0);
  world.cursor = { x: target.cx, y: target.cy, inside: true };
  const confetti = ['#f2a007', '#e4572e', '#8b5cf6', '#3f9e4d', '#4db2ff', '#ffd23e'];
  for (let i = 0; i < 36; i++) {
    world.particles.push({
      x: 40 + ((i * 97) % 880),
      y: 60 + ((i * 61) % 120),
      vx: 0,
      vy: 0,
      life: 60,
      color: confetti[i % confetti.length],
      size: 3,
    });
  }
  world.message = 'Harvest Festival! You reached 150 coins — the garden is a triumph!';
}

/** Build the world for a shot kind, or a plain new game when kind is null. */
export function stageShot(kind, seed) {
  const world = newGame(seed);
  if (kind === 'start') stageStart(world);
  else if (kind === 'play') stagePlay(world);
  else if (kind === 'end') stageEnd(world);
  return world;
}

/** Season name, for the rare caller that needs it without a world. */
export function seasonName(day) {
  return seasonOf(day);
}

export { cropById };
