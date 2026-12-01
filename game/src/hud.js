// Cindervale II — the HUD: big readable top bars, the objective line, the
// left inventory panel, the bottom hotbar, the crafting panel, toasts and
// the day/night clock. Everything is drawn on the canvas so a screenshot
// always shows the same game the player sees.

import {
  DAY_LENGTH, DAYLIGHT_END, DUSK_END, NIGHTS_TO_SURVIVE,
  PLAYER_MAX_HEALTH, PLAYER_MAX_HUNGER, PLAYER_MAX_WARMTH, RECIPES,
  RESOURCE_KEYS, VIEW_H, VIEW_W,
} from './config.js';
import { clamp } from './random.js';
import { HOTBAR_SLOTS, resourceColor, resourceIcon, resourceName } from './inventory.js';
import { costText, recipeById } from './crafting.js';
import { weatherLabel } from './weather.js';

/** Panel fill + border helper, so every HUD box looks the same. */
export function drawPanel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(12, 16, 22, ${alpha ?? 0.78})`;
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** One labelled bar (HEALTH / HUNGER / WARMTH) with a number. */
export function drawStatBar(ctx, x, y, w, label, value, max, color, darkColor) {
  ctx.save();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5e9c8';
  ctx.fillText(label, x, y + 11);
  const barX = x + 82;
  const barW = w - 82;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(barX, y, barW, 20, 6);
  ctx.fill();
  const frac = clamp(value / max, 0, 1);
  ctx.fillStyle = frac < 0.25 ? '#e53935' : color;
  ctx.beginPath();
  ctx.roundRect(barX + 2, y + 2, Math.max(4, (barW - 4) * frac), 16, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(value)}`, barX + barW / 2, y + 11);
  ctx.restore();
}

/** The top bar: HEALTH / HUNGER / WARMTH, day + clock, weather, objective. */
export function drawTopBar(ctx, state, phase, clockText) {
  const p = state.player;
  drawPanel(ctx, 12, 10, 560, 86, 0.8);
  drawStatBar(ctx, 26, 20, 250, 'HEALTH', p.health, PLAYER_MAX_HEALTH, '#e53935');
  drawStatBar(ctx, 26, 46, 250, 'HUNGER', p.hunger, PLAYER_MAX_HUNGER, '#fb8c00');
  drawStatBar(ctx, 26, 72, 250, 'WARMTH', p.warmth, PLAYER_MAX_WARMTH, '#29b6f6');
  ctx.save();
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${state.day} / 8`, 300, 30);
  ctx.fillStyle = phase === 'night' ? '#b39ddb' : phase === 'dusk' ? '#ffab91' : '#fff59d';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`${phase === 'day' ? '☀ Day' : phase === 'dusk' ? '🌇 Dusk' : '🌙 Night'}  ${clockText}`, 300, 56);
  ctx.fillStyle = '#cfd8dc';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Weather: ${weatherLabel(state)}`, 300, 80);
  ctx.restore();
  // Objective line, right under the top bar.
  ctx.save();
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe082';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 4;
  ctx.fillText(`Objective: Survive 7 nights — Night ${Math.min(state.day, NIGHTS_TO_SURVIVE)}/7`, 14, 112);
  ctx.restore();
}

/** The left inventory panel: all 12 resources with icons and counts. */
export function drawInventoryPanel(ctx, state) {
  const x = 12;
  const y = 132;
  const w = 208;
  const rowH = 27;
  const h = 34 + RESOURCE_KEYS.length * rowH;
  drawPanel(ctx, x, y, w, h, 0.78);
  ctx.save();
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎒 INVENTORY', x + 12, y + 18);
  ctx.font = '16px system-ui, sans-serif';
  RESOURCE_KEYS.forEach((key, i) => {
    const rowY = y + 40 + i * rowH;
    const count = state.inventory[key] ?? 0;
    ctx.fillStyle = count > 0 ? '#ffffff' : '#78909c';
    ctx.fillText(`${resourceIcon(key)} ${resourceName(key)}`, x + 12, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = count > 0 ? '#ffd54f' : '#78909c';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`${count}`, x + w - 14, rowY);
    ctx.textAlign = 'left';
    ctx.font = '16px system-ui, sans-serif';
  });
  ctx.restore();
}

/** The bottom hotbar: 5 slots with number keys, icons and counts. */
export function drawHotbar(ctx, state) {
  const slotW = 92;
  const slotH = 62;
  const gap = 10;
  const totalW = HOTBAR_SLOTS.length * slotW + (HOTBAR_SLOTS.length - 1) * gap;
  const x0 = (VIEW_W - totalW) / 2;
  const y = VIEW_H - slotH - 12;
  ctx.save();
  HOTBAR_SLOTS.forEach((slot, i) => {
    const x = x0 + i * (slotW + gap);
    const selected = state.hotbarSelected === i;
    ctx.fillStyle = selected ? 'rgba(255, 213, 79, 0.28)' : 'rgba(12, 16, 22, 0.8)';
    ctx.strokeStyle = selected ? '#ffd54f' : 'rgba(255, 214, 130, 0.45)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(x, y, slotW, slotH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}`, x + 7, y + 15);
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(slot.label, x + slotW / 2, y + 32);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#b0bec5';
    const count = hotbarCount(state, slot.key);
    ctx.fillText(count === null ? slot.hint : `${slot.hint} ×${count}`, x + slotW / 2, y + 50);
  });
  ctx.restore();
}

/** The count shown under a hotbar slot, or null when it has no stock. */
export function hotbarCount(state, key) {
  if (key === 'bandage') return state.inventory.bandage ?? 0;
  if (key === 'torch') return state.player.torchLit ? 'lit' : '—';
  return null;
}

/** The crafting panel: all 8 recipes with costs, affordability and hints. */
export function drawCraftPanel(ctx, state) {
  const w = 430;
  const h = 470;
  const x = VIEW_W - w - 200;
  const y = (VIEW_H - h) / 2;
  drawPanel(ctx, x, y, w, h, 0.92);
  ctx.save();
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🔨 CRAFTING  (Q to close)', x + 18, y + 34);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#b0bec5';
  ctx.fillText('↑ ↓ select   •   Enter or click to craft', x + 18, y + 56);
  let rowY = y + 82;
  RECIPES.forEach((recipe, i) => {
    const selected = state.craftSelected === i;
    const affordable = state.inventory && Object.entries(recipe.cost).every(([k, v]) => (state.inventory[k] ?? 0) >= v);
    const rowH = 44;
    if (selected) {
      ctx.fillStyle = 'rgba(255, 213, 79, 0.22)';
      ctx.beginPath();
      ctx.roundRect(x + 10, rowY - 18, w - 20, rowH, 8);
      ctx.fill();
    }
    ctx.fillStyle = affordable ? '#ffffff' : '#78909c';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`${recipe.icon} ${recipe.name}`, x + 18, rowY);
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = affordable ? '#aed581' : '#ef9a9a';
    ctx.fillText(costText(recipe), x + w - 18, rowY);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b0bec5';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(recipe.desc, x + 18, rowY + 17);
    rowY += 48;
  });
  if (state.craftMessage) {
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(state.craftMessage, x + 18, y + h - 18);
  }
  ctx.restore();
}

/** Toast messages, bottom-left above the hotbar. */
export function drawMessages(ctx, state) {
  ctx.save();
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  state.messages.forEach((msg, i) => {
    const y = VIEW_H - 96 - (state.messages.length - 1 - i) * 22;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const w = ctx.measureText(msg).width + 18;
    ctx.beginPath();
    ctx.roundRect(12, y - 11, w, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#eceff1';
    ctx.fillText(msg, 21, y);
  });
  ctx.restore();
}

/** Floating "+2 Wood" texts that rise and fade where things were gathered. */
export function drawFloaters(ctx, state, camera) {
  ctx.save();
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of state.floaters) {
    const alpha = clamp(1 - f.t / f.life, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - camera.x, f.y - camera.y - f.t * 30);
  }
  ctx.restore();
}

/** A small "what to do now" hint line at the very bottom of the screen. */
export function drawControlsHint(ctx, state) {
  ctx.save();
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 4;
  ctx.fillText('WASD move  •  E gather  •  Q craft  •  F eat berry  •  Space attack  •  1-5 hotbar  •  Click: place', VIEW_W / 2, VIEW_H - 4);
  ctx.restore();
}
