// World state and rules for Sunpatch Garden.
//
// One garden: four beds of six plots, four seasons of seven days, one goal
// (150 coins by the end of Winter). Crops grow only on watered days, water
// carries between days (moisture 2 survives one dusk), and a crop pays half
// as much again in the season it loves. Aphids arrive at dusk and eat growth
// until netted. Everything random comes from the seeded stream in random.js.

import { CROPS, cropById, harvestValue, stageOf } from './crops.js';
import { makeRandom, randomInt, shuffle } from './random.js';

export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON;
export const GOAL_COINS = 150;
export const START_COINS = 12;
export const START_SEEDS = { radish: 5, carrot: 3, starflower: 2, pumpkin: 1 };
export const TOOLS = ['seed', 'water', 'harvest', 'net'];
export const TOOL_LABELS = { seed: 'Seeds', water: 'Water', harvest: 'Harvest', net: 'Net' };

/** Season name of a day number (1-based). */
export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

/** Day number inside its season (1-based). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** A fresh empty plot. */
function emptyPlot() {
  return { crop: null, points: 0, moisture: 0, pest: false };
}

/** Start a new garden from a seed. */
export function newGame(seed) {
  const rng = makeRandom(seed);
  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: { radish: 0, carrot: 0, starflower: 0, pumpkin: 0 },
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    tool: 'seed',
    crop: 'radish',
    streak: 0,
    harvested: 0,
    message: 'Welcome to Sunpatch Garden — pick a seed, then click a plot to plant it!',
    won: false,
    lost: false,
    over: false,
    muted: false,
    floaters: [],
    particles: [],
    cursor: { x: 480, y: 300, inside: false },
  };
}

/** Bed (0-3) and slot (0-5) of a plot index. */
export function plotBedSlot(index) {
  return { bed: Math.floor(index / PLOTS_PER_BED), slot: index % PLOTS_PER_BED };
}

/** Stage (0-3) of a plot, or -1 when empty. */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  return stageOf(cropById(plot.crop), plot.points);
}

/** Is the plot ready to harvest? */
export function plotReady(plot) {
  return plot.crop !== null && plot.points >= cropById(plot.crop).days;
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 60 });
}

function droplets(world, x, y) {
  for (let i = 0; i < 10; i++) {
    world.particles.push({
      x: x - 14 + world.rng() * 28,
      y: y - 26 - world.rng() * 10,
      vx: (world.rng() - 0.5) * 0.6,
      vy: 1 + world.rng() * 1.4,
      life: 26,
      color: '#4db2ff',
      size: 2 + world.rng() * 2,
    });
  }
}

function sparkles(world, x, y, color) {
  for (let i = 0; i < 12; i++) {
    world.particles.push({
      x: x + (world.rng() - 0.5) * 36,
      y: y + (world.rng() - 0.5) * 20,
      vx: (world.rng() - 0.5) * 1.4,
      vy: -0.6 - world.rng() * 1.2,
      life: 34,
      color,
      size: 2 + world.rng() * 2.5,
    });
  }
}

/** Plant the selected crop on a plot. Returns a sound name or null. */
export function plantAt(world, index, x, y) {
  const plot = world.plots[index];
  if (world.over) return null;
  if (plot.crop) {
    world.message = 'That plot is already planted — harvest it first or water it.';
    world.streak = 0;
    return null;
  }
  const crop = cropById(world.crop);
  if (world.seeds[crop.id] <= 0) {
    world.message = `No ${crop.short} seeds left — buy more with the + button on its card.`;
    world.streak = 0;
    return null;
  }
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.points = 0;
  plot.moisture = 0;
  plot.pest = false;
  world.message = `Planted ${crop.name} — water it so it grows by dusk.`;
  sparkles(world, x, y, '#9be15d');
  return 'plant';
}

/** Water a plot: moisture 2, which survives one dusk. Returns a sound name or null. */
export function waterAt(world, index, x, y) {
  const plot = world.plots[index];
  if (world.over) return null;
  if (!plot.crop) {
    world.message = 'Nothing planted there yet — plant a seed first.';
    world.streak = 0;
    return null;
  }
  if (plot.moisture >= 2) {
    world.message = 'That soil is already soaked.';
    return null;
  }
  plot.moisture = 2;
  world.message = `Watered the ${cropById(plot.crop).short} — it will grow at dusk.`;
  droplets(world, x, y);
  return 'water';
}

/** Harvest a mature crop. Returns a sound name or null. */
export function harvestAt(world, index, x, y) {
  const plot = world.plots[index];
  if (world.over) return null;
  if (!plot.crop) {
    world.message = 'Nothing to harvest there.';
    world.streak = 0;
    return null;
  }
  if (!plotReady(plot)) {
    world.message = `The ${cropById(plot.crop).short} is not ripe yet — keep watering it.`;
    world.streak = 0;
    return null;
  }
  const crop = cropById(plot.crop);
  const season = seasonOf(world.day);
  const base = harvestValue(crop, season);
  const bonus = Math.min(5, Math.max(0, world.streak));
  const value = base + bonus;
  world.coins += value;
  world.basket[crop.id] += 1;
  world.harvested += 1;
  world.streak += 1;
  const loved = season === crop.loves;
  world.message = loved
    ? `Harvested ${crop.name} in its favourite season! +${value} coins (season bonus).`
    : `Harvested ${crop.name}! +${value} coins.`;
  floater(world, x, y - 18, `+${value}`, loved ? '#f2a007' : '#3f9e4d');
  sparkles(world, x, y, crop.fruit);
  plot.crop = null;
  plot.points = 0;
  plot.moisture = 0;
  plot.pest = false;
  if (world.coins >= GOAL_COINS && !world.over) {
    world.won = true;
    world.over = true;
    world.message = 'Harvest Festival! You reached 150 coins — the garden is a triumph!';
  }
  return 'harvest';
}

/** Net an aphid off a plot. Returns a sound name or null. */
export function netAt(world, index, x, y) {
  const plot = world.plots[index];
  if (world.over) return null;
  if (!plot.pest) {
    world.message = 'No aphids there — the net is only for pests.';
    return null;
  }
  plot.pest = false;
  world.message = 'Aphid netted! That crop can grow again at dusk.';
  sparkles(world, x, y, '#ffd23e');
  return 'net';
}

/** End the day: grow watered crops, dry the soil, feed the aphids, move on. */
export function endDay(world) {
  if (world.over) return null;
  const season = seasonOf(world.day);
  let grew = 0;
  let eaten = 0;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (plot.pest) {
      plot.points = Math.max(0, plot.points - 1);
      eaten += 1;
      continue;
    }
    if (plot.moisture > 0 && season !== crop.hates) {
      plot.points += 1;
      grew += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
  }
  // Dusk brings aphids: 0-2 new ones on planted, uninfested plots.
  const candidates = world.plots
    .map((plot, i) => ({ plot, i }))
    .filter(({ plot }) => plot.crop && !plot.pest);
  const newcomers = randomInt(world.rng, 3);
  for (const { plot } of shuffle(world.rng, candidates).slice(0, newcomers)) {
    plot.pest = true;
  }
  world.day += 1;
  world.streak = 0;
  if (world.day > TOTAL_DAYS) {
    world.lost = world.coins < GOAL_COINS;
    world.over = true;
    world.message = world.lost
      ? `Winter is over — ${world.coins} coins, short of ${GOAL_COINS}. Press R to try again!`
      : 'Harvest Festival! You reached 150 coins — the garden is a triumph!';
    world.won = !world.lost;
    return 'dusk';
  }
  const nextSeason = seasonOf(world.day);
  if (nextSeason !== season) {
    const loved = CROPS.filter((c) => c.loves === nextSeason).map((c) => c.short).join(' and ');
    world.message = `${nextSeason} arrives! ${loved} love this season — plant them now.`;
  } else if (eaten > 0) {
    world.message = `Dusk: ${grew} crop${grew === 1 ? '' : 's'} grew, aphids nibbled ${eaten}. Net them!`;
  } else if (newcomers > 0) {
    world.message = `Dusk: ${grew} crop${grew === 1 ? '' : 's'} grew, ${newcomers} aphid${newcomers === 1 ? '' : 's'} moved in. Net them!`;
  } else {
    world.message = `Dusk: ${grew} crop${grew === 1 ? '' : 's'} grew. A quiet night in the garden.`;
  }
  return 'dusk';
}

/** Buy one seed of a crop, if the coins cover it. Returns a sound name or null. */
export function buySeed(world, cropId) {
  if (world.over) return null;
  const crop = cropById(cropId);
  if (world.coins < crop.cost) {
    world.message = `Not enough coins for ${crop.short} seeds (${crop.cost} coins). Harvest something!`;
    return null;
  }
  world.coins -= crop.cost;
  world.seeds[cropId] += 1;
  world.message = `Bought a ${crop.short} seed for ${crop.cost} coins.`;
  return 'buy';
}

/** Advance one animation frame: floaters rise, droplets fall. Frozen in shot mode. */
export function tick(world) {
  for (const f of world.floaters) {
    f.y -= 0.7;
    f.life -= 1;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const p of world.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life -= 1;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}
