// Crop definitions for Sunpatch Garden.
//
// Each crop pays off on its own schedule and loves one season: planting is a
// real choice between a quick small payout now and a slow big one the season
// rewards. Growth points are earned only on watered days, so water is the
// crop's clock.

export const GROWTH_STAGES = ['seed', 'sprout', 'growing', 'mature'];

export const CROPS = [
  {
    id: 'radish',
    name: 'Ember Radish',
    short: 'Radish',
    cost: 2,
    days: 2,
    yield: 4,
    loves: 'Summer',
    hates: 'Winter',
    leaf: '#3f9e4d',
    fruit: '#e4572e',
    blurb: 'Quick and fiery',
  },
  {
    id: 'carrot',
    name: 'Golden Carrot',
    short: 'Carrot',
    cost: 3,
    days: 3,
    yield: 8,
    loves: 'Summer',
    hates: 'Winter',
    leaf: '#2f8f3e',
    fruit: '#f2a007',
    blurb: 'Steady garden gold',
  },
  {
    id: 'starflower',
    name: 'Starflower',
    short: 'Starflower',
    cost: 4,
    days: 4,
    yield: 14,
    loves: 'Summer',
    hates: 'Autumn',
    leaf: '#4c9e57',
    fruit: '#8b5cf6',
    blurb: 'Blooms into stars',
  },
  {
    id: 'pumpkin',
    name: 'Moon Pumpkin',
    short: 'Pumpkin',
    cost: 5,
    days: 5,
    yield: 18,
    loves: 'Autumn',
    hates: 'Spring',
    leaf: '#2e7d32',
    fruit: '#ef7d1a',
    blurb: 'Slow, huge, worth it',
  },
];

/** Look a crop up by id. */
export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

/** Growth stage (0-3) of a crop with `points` growth points banked. */
export function stageOf(crop, points) {
  if (points >= crop.days) return 3;
  return Math.min(3, Math.floor((points / crop.days) * 3));
}

/** Coins a harvest pays: base yield, x1.5 rounded up in the crop's loved season. */
export function harvestValue(crop, season) {
  if (season === crop.loves) return Math.ceil(crop.yield * 1.5);
  return crop.yield;
}
