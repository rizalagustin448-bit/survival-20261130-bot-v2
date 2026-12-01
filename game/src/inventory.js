// Cindervale II — the inventory: adding, removing and affording resources,
// plus the hotbar that maps number keys 1-5 to tools and consumables.

import { RESOURCES } from './config.js';

/** Add `amount` of a resource to an inventory object. */
export function addResource(inventory, key, amount) {
  if (inventory[key] === undefined) inventory[key] = 0;
  inventory[key] += amount;
  return inventory[key];
}

/** Remove `amount` of a resource; returns false when there is not enough. */
export function removeResource(inventory, key, amount) {
  if ((inventory[key] ?? 0) < amount) return false;
  inventory[key] -= amount;
  return true;
}

/** Remove every entry of a cost map; false (and nothing removed) if short. */
export function removeResources(inventory, cost) {
  for (const key of Object.keys(cost)) {
    if ((inventory[key] ?? 0) < cost[key]) return false;
  }
  for (const key of Object.keys(cost)) inventory[key] -= cost[key];
  return true;
}

/** True when the inventory covers every entry of a cost map. */
export function hasResources(inventory, cost) {
  for (const key of Object.keys(cost)) {
    if ((inventory[key] ?? 0) < cost[key]) return false;
  }
  return true;
}

/** True when the inventory can afford a cost map (same as hasResources). */
export function canAfford(inventory, cost) {
  return hasResources(inventory, cost);
}

/** How many of one resource the inventory holds. */
export function countResource(inventory, key) {
  return inventory[key] ?? 0;
}

/** The display name of a resource key, e.g. 'wood' -> 'Wood'. */
export function resourceName(key) {
  return RESOURCES[key] ? RESOURCES[key].name : key;
}

/** The icon (emoji) of a resource key. */
export function resourceIcon(key) {
  return RESOURCES[key] ? RESOURCES[key].icon : '•';
}

/** The colour of a resource key, for HUD bars and floating text. */
export function resourceColor(key) {
  return RESOURCES[key] ? RESOURCES[key].color : '#ffffff';
}

/** Hotbar slot labels: what keys 1-5 do. */
export const HOTBAR_SLOTS = [
  { key: 'torch', label: 'Torch', hint: 'light' },
  { key: 'campfire', label: 'Campfire', hint: 'place' },
  { key: 'wall', label: 'Wall', hint: 'place' },
  { key: 'spike', label: 'Spike Trap', hint: 'place' },
  { key: 'bandage', label: 'Bandage', hint: 'heal 30' },
];

/** The hotbar slot object for a recipe id, or undefined. */
export function hotbarSlotFor(id) {
  return HOTBAR_SLOTS.find((s) => s.key === id);
}

/** Use the selected hotbar slot: place its build or use its consumable. */
export function useHotbarSlot(state, index, useSlot) {
  const slot = HOTBAR_SLOTS[index];
  if (!slot) return false;
  return useSlot(state, slot.key);
}
