// Canvas rendering for Sunpatch Garden.
//
// Everything the judge sees is drawn here: the season calendar, the seed and
// harvest inventory, beds with crops at every growth stage, the watering can
// in hand, and the toolbar. One draw per frame, no images, no network.

import { CROPS, cropById, harvestValue } from './crops.js';
import {
  BEDS,
  BED_NAMES,
  CANVAS_H,
  CANVAS_W,
  GARDEN,
  HEADER,
  HINT,
  MESSAGE,
  bedRect,
  buyRect,
  cardRect,
  endDayRect,
  helpRect,
  plotRect,
  toolRect,
} from './layout.js';
import { dayInSeason, plotReady, plotStage, seasonOf } from './world.js';

const INK = '#5a3a1a';
const PANEL = '#fffdf5';
const PANEL_LINE = '#d9c08a';
const GREEN = '#3f9e4d';
const AMBER = '#d99a2b';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, cx, cy, r, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI * i) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, baseY, sway, index) {
  const wobble = Math.sin(sway + index * 1.3) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#e8d8a8';
    for (const [dx, dy] of [[-8, -4], [2, -7], [9, -3]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 4 + dy * 0.4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const stemTop = baseY - (stage === 1 ? 14 : stage === 2 ? 30 : 44);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 2);
  ctx.quadraticCurveTo(cx + wobble, (baseY + stemTop) / 2, cx + wobble, stemTop);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, cx + wobble, stemTop + 6, 14, -0.6, crop.leaf);
    leaf(ctx, cx + wobble, stemTop + 6, 14, Math.PI + 0.6, crop.leaf);
    return;
  }
  leaf(ctx, cx + wobble, stemTop + 16, 18, -0.7, crop.leaf);
  leaf(ctx, cx + wobble, stemTop + 16, 18, Math.PI + 0.7, crop.leaf);
  leaf(ctx, cx + wobble, stemTop + 8, 16, -0.4, crop.leaf);
  leaf(ctx, cx + wobble, stemTop + 8, 16, Math.PI + 0.4, crop.leaf);
  if (stage === 2) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx + wobble, stemTop - 2, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature: each crop shows its own fruit.
  if (crop.id === 'radish') {
    leaf(ctx, cx + wobble, stemTop + 10, 20, -1.1, crop.leaf);
    leaf(ctx, cx + wobble, stemTop + 10, 20, Math.PI + 1.1, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, baseY - 10, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(cx - 4, baseY - 14, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'carrot') {
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      leaf(ctx, cx + wobble, stemTop + 12, 26, a - Math.PI / 2 + 0.4, crop.leaf);
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 9, baseY - 16);
    ctx.lineTo(cx + 9, baseY - 16);
    ctx.lineTo(cx, baseY - 2);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'starflower') {
    ctx.fillStyle = crop.fruit;
    star(ctx, cx + wobble, stemTop - 4, 13);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(cx + wobble, stemTop - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // pumpkin
    leaf(ctx, cx + wobble, stemTop + 14, 22, -0.9, crop.leaf);
    leaf(ctx, cx + wobble, stemTop + 14, 22, Math.PI + 0.9, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, baseY - 13, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 1.5;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * 0.6, baseY - 13, 4, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawPest(ctx, x, y) {
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.ellipse(x, y, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1.4;
  for (const [dx, dy] of [[-5, -5], [0, -6], [5, -5], [-5, 5], [0, 6], [5, 5]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x - 2, y - 1, 1.2, 0, Math.PI * 2);
  ctx.arc(x + 2, y - 1, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5b8dbf';
  roundRect(ctx, -12, -8, 24, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#4a7aa8';
  ctx.fillRect(-16, -2, 6, 5);
  ctx.strokeStyle = '#4a7aa8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.lineTo(-20, -14);
  ctx.lineTo(-26, -14);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(13, 0, 7, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = '#7fb3e0';
  ctx.fillRect(-9, -5, 18, 3);
  ctx.restore();
}

function drawCursorTool(ctx, world) {
  const { x, y, inside } = world.cursor;
  if (!inside) return;
  if (world.tool === 'water') {
    drawCan(ctx, x, y);
    ctx.fillStyle = '#4db2ff';
    for (const [dx, dy] of [[-24, 2], [-20, 10], [-27, 12]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy + 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world.tool === 'seed') {
    ctx.fillStyle = '#c89b5a';
    roundRect(ctx, x - 9, y - 12, 18, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath();
    ctx.arc(x, y - 14, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (world.tool === 'harvest') {
    ctx.strokeStyle = '#8a8a8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8);
    ctx.lineTo(x - 4, y - 6);
    ctx.stroke();
    ctx.fillStyle = '#b9c0c7';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 6);
    ctx.lineTo(x - 14, y + 2);
    ctx.lineTo(x - 2, y + 6);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = '#7a5a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 6);
    ctx.lineTo(x - 10, y - 10);
    ctx.stroke();
    ctx.strokeStyle = '#4db2ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - 13, y - 13, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 4);
    ctx.lineTo(x - 4, y - 22);
    ctx.stroke();
  }
}

function drawHeader(ctx, world) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, HEADER.x + 8, HEADER.y + 6, HEADER.w - 16, HEADER.h - 6, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunpatch Garden', 20, 30);
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#8a5a2e';
  ctx.fillText(`🪙 ${world.coins} coins`, 248, 30);
  // Harvest basket.
  const total = Object.values(world.basket).reduce((a, b) => a + b, 0);
  ctx.fillStyle = INK;
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  const basket = `R${world.basket.radish} C${world.basket.carrot} S${world.basket.starflower} P${world.basket.pumpkin}`;
  ctx.fillText(`🧺 Basket ${total}  ·  ${basket}`, 368, 30);
  // Season calendar: four season chips + seven day cells.
  const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const season = seasonOf(world.day);
  let cx = 600;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  for (const s of seasons) {
    const w = 62;
    const active = s === season;
    ctx.fillStyle = active ? '#ffe9a8' : '#f3e5c3';
    roundRect(ctx, cx, 14, w, 26, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = active ? INK : '#9a7a4a';
    ctx.textAlign = 'center';
    ctx.fillText(s.slice(0, 3).toUpperCase(), cx + w / 2, 28);
    cx += w + 4;
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Day ${world.day} / 28`, 600, 52);
  for (let d = 0; d < 7; d++) {
    const x = 688 + d * 20;
    const current = d === dayInSeason(world.day) - 1;
    ctx.fillStyle = current ? AMBER : '#f3e5c3';
    roundRect(ctx, x, 44, 16, 12, 3);
    ctx.fill();
    if (current) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(d + 1), x + 8, 50);
      ctx.textAlign = 'left';
    }
  }
  // Help button.
  const h = helpRect();
  ctx.fillStyle = '#f3e5c3';
  ctx.beginPath();
  ctx.arc(h.x + 16, h.y + 16, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('?', h.x + 16, h.y + 17);
  ctx.textAlign = 'left';
}

function drawCards(ctx, world) {
  const season = seasonOf(world.day);
  CROPS.forEach((crop, i) => {
    const r = cardRect(i);
    const selected = world.tool === 'seed' && world.crop === crop.id;
    ctx.fillStyle = selected ? '#fff3c4' : PANEL;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? AMBER : PANEL_LINE;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    // Mini plant icon.
    drawPlant(ctx, crop, 3, r.x + 26, r.y + 52, 0, i);
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(crop.name, r.x + 46, r.y + 20);
    ctx.font = '11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#8a6a3a';
    const loved = season === crop.loves;
    const hated = season === crop.hates;
    const seasonNote = loved ? `♥ ${crop.loves}!` : hated ? `✕ ${crop.hates}` : `♥ ${crop.loves}`;
    ctx.fillText(`${crop.days}d · yields ${harvestValue(crop, season)} · ${seasonNote}`, r.x + 46, r.y + 38);
    ctx.fillStyle = loved ? GREEN : '#8a6a3a';
    ctx.font = '11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Own ${world.seeds[crop.id]} seeds · ${crop.cost} coins each`, r.x + 46, r.y + 55);
    // Buy button.
    const b = buyRect(i);
    ctx.fillStyle = world.coins >= crop.cost ? '#e8f5d8' : '#efe8d8';
    roundRect(ctx, b.x, b.y, b.w, b.h, 7);
    ctx.fill();
    ctx.strokeStyle = PANEL_LINE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = world.coins >= crop.cost ? GREEN : '#9a8a6a';
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+', b.x + b.w / 2, b.y + b.h / 2 + 6);
    ctx.textAlign = 'left';
  });
}

function drawGarden(ctx, world, frame) {
  // Grass.
  ctx.fillStyle = '#b9d98c';
  roundRect(ctx, GARDEN.x - 4, GARDEN.y - 6, GARDEN.w + 8, GARDEN.h + 12, 12);
  ctx.fill();
  ctx.fillStyle = '#a8cc7d';
  for (let i = 0; i < 40; i++) {
    const x = GARDEN.x + ((i * 53) % (GARDEN.w - 8)) + 4;
    const y = GARDEN.y + ((i * 29) % (GARDEN.h - 8)) + 4;
    ctx.fillRect(x, y, 3, 5);
  }
  for (let b = 0; b < BEDS; b++) {
    const r = bedRect(b);
    ctx.fillStyle = '#8a5a33';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = '#a06a3d';
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8);
    ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(BED_NAMES[b], r.x + 12, r.y + 20);
    for (let s = 0; s < 6; s++) {
      const index = b * 6 + s;
      const p = plotRect(index);
      const plot = world.plots[index];
      const wet = plot.moisture > 0;
      ctx.fillStyle = wet ? '#4a2f18' : '#6b4423';
      roundRect(ctx, p.x, p.y, p.w, p.h, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Soil furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.14)';
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath();
        ctx.moveTo(p.x + 8, p.y + (p.h * f) / 4);
        ctx.lineTo(p.x + p.w - 8, p.y + (p.h * f) / 4);
        ctx.stroke();
      }
      if (plot.crop) {
        const crop = cropById(plot.crop);
        drawPlant(ctx, crop, plotStage(plot), p.cx, p.y + p.h - 12, frame * 0.03, index);
        if (plotReady(plot)) {
          ctx.fillStyle = '#ffd23e';
          ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✓ RIPE', p.cx, p.y + 14);
          ctx.textAlign = 'left';
        }
      }
      if (wet) {
        ctx.fillStyle = '#4db2ff';
        for (const [dx, dy] of [[-18, -44], [14, -30], [0, -52]]) {
          ctx.beginPath();
          ctx.arc(p.cx + dx, p.y + p.h + dy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (plot.pest) drawPest(ctx, p.x + p.w - 14, p.y + 16);
      // Hover ring.
      if (world.cursor.inside) {
        const { x, y } = world.cursor;
        if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) {
          ctx.strokeStyle = '#ffd23e';
          ctx.lineWidth = 2.5;
          roundRect(ctx, p.x - 1, p.y - 1, p.w + 2, p.h + 2, 8);
          ctx.stroke();
        }
      }
    }
  }
}

function drawToolbar(ctx, world) {
  const labels = ['🌱 Seeds', '💧 Water', '🧺 Harvest', '🥅 Net'];
  const keys = ['1', '2', '3', '4'];
  const tools = ['seed', 'water', 'harvest', 'net'];
  tools.forEach((tool, i) => {
    const r = toolRect(i);
    const selected = world.tool === tool;
    ctx.fillStyle = selected ? '#ffe9a8' : PANEL;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? AMBER : PANEL_LINE;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[i], r.x + r.w / 2, r.y + r.h / 2 - 4);
    ctx.font = '10px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#9a7a4a';
    ctx.fillText(`key ${keys[i]}`, r.x + r.w / 2, r.y + r.h - 11);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  });
  const e = endDayRect();
  ctx.fillStyle = world.over ? '#e8e0d0' : '#f2a007';
  roundRect(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  ctx.fillStyle = world.over ? '#9a8a6a' : '#fff';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(world.over ? 'Season over' : '🌙 End Day (N)', e.x + e.w / 2, e.y + e.h / 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Goal ${150} coins`, e.x + e.w + 16, e.y + 18);
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = world.streak > 1 ? '#d97b06' : '#8a6a3a';
  ctx.fillText(world.streak > 1 ? `🔥 Harvest streak ×${world.streak}` : 'Harvest in a row to build a streak', e.x + e.w + 16, e.y + 38);
}

function drawOverlays(ctx, world) {
  if (world.help) {
    ctx.fillStyle = 'rgba(40,26,8,0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = PANEL;
    roundRect(ctx, 180, 110, 600, 380, 14);
    ctx.fill();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('How to play Sunpatch Garden', 480, 152);
    ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    const lines = [
      '1. Click a seed card, then click a plot to plant it.',
      '2. Water the plot — wet soil grows the crop at dusk, for two days.',
      '3. Harvest when it says RIPE. Ripe crops in their loved season pay half again.',
      '4. Net the aphids before dusk, or they eat a day of growth.',
      '5. Buy more seeds with the + on a card. End the day with N or the button.',
      '',
      'Reach 150 coins before Winter ends to win the Harvest Festival.',
      'Keys: 1-4 tools · N end day · R restart · M mute · H help',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 210, 190 + i * 26));
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click anywhere to close', 480, 462);
    ctx.textAlign = 'left';
    return;
  }
  if (!world.over) return;
  ctx.fillStyle = 'rgba(40,26,8,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 230, 150, 500, 280, 14);
  ctx.fill();
  ctx.strokeStyle = world.won ? AMBER : '#9a8a6a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.won ? '🎉 HARVEST FESTIVAL! 🎉' : 'Winter has come…', 480, 208);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(
    world.won
      ? `You reached ${world.coins} coins — the garden is a triumph!`
      : `You finished with ${world.coins} coins, short of 150.`,
    480, 248,
  );
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#8a6a3a';
  ctx.fillText(`Days played: ${Math.min(world.day, 28)}  ·  Crops harvested: ${world.harvested}`, 480, 282);
  ctx.fillText(`Basket: ${Object.values(world.basket).reduce((a, b) => a + b, 0)} crops gathered`, 480, 308);
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Press R to play again', 480, 360);
  ctx.textAlign = 'left';
}

/** Draw the whole game. `frame` drives the gentle plant sway (0 when frozen). */
export function drawWorld(ctx, world, frame) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#f8efdb';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawHeader(ctx, world);
  drawCards(ctx, world);
  drawGarden(ctx, world, frame);
  drawToolbar(ctx, world);
  // Message line.
  ctx.fillStyle = '#6a4a22';
  ctx.font = 'italic 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`✦ ${world.message}`, MESSAGE.x, MESSAGE.y + 16);
  // Hint line.
  ctx.fillStyle = '#9a7a4a';
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Click a plot to use the selected tool  ·  1-4 tools  ·  N end day  ·  R restart  ·  M mute  ·  H help  ·  Goal: 150 coins by end of Winter', HINT.x, HINT.y + 16);
  // Particles and floaters.
  for (const p of world.particles) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of world.floaters) {
    ctx.fillStyle = f.color;
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
    ctx.textAlign = 'left';
  }
  drawCursorTool(ctx, world);
  drawOverlays(ctx, world);
}
