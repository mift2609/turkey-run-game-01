// The world of Gobble Dash: which stage a distance belongs to, what each obstacle
// and pickup measures, and the spawn director that decides what appears next.
// Pure data and pure functions — the simulation and the renderer both read these.

import { SPAWN_TABLES, STAGES, VIEW } from './config.js';

// Collision/drawing size of every thing that can appear in the road.
export const SPECS = {
  hay: { w: 88, h: 54 },
  fence: { w: 96, h: 80 },
  mud: { w: 190, h: 10 },
  crate: { w: 66, h: 64 },
  barrel: { w: 58, h: 76 },
  oven: { w: 118, h: 100 },
  table: { w: 154, h: 118 },
  knife: { w: 54, h: 16 },
  corn: { w: 30, h: 30 },
  goldcorn: { w: 30, h: 30 },
};

export function stageIndexAt(meters) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (meters < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}

export function stageAt(meters) {
  return STAGES[stageIndexAt(meters)];
}

// One spawn decision: how far ahead the next group sits, and what is in it.
// Items carry dx (px past the group's front) and lift (px above the ground for
// things placed at jump height). Corn shows up as snacks between the dangers,
// sometimes in a little arc over an obstacle, sometimes as a golden rarity.
export function planSpawn(rng, stageIndex) {
  const table = SPAWN_TABLES[stageIndex];
  const gapMeters = rng.range(table.gap[0], table.gap[1]);
  const roll = rng.next();

  if (roll < 0.16) {
    // A snack line on the ground, no danger: a breather that still pays.
    const items = [
      { kind: 'corn', dx: 0, lift: 8 },
      { kind: 'corn', dx: 46, lift: 8 },
      { kind: 'corn', dx: 92, lift: 8 },
    ];
    if (rng.chance(0.3)) items[1] = { kind: 'goldcorn', dx: 46, lift: 8 };
    return { gapMeters, items };
  }

  const kind = rng.pick(table.kinds);
  if (kind === 'corn') {
    const items = [{ kind: 'corn', dx: 0, lift: 8 }];
    if (rng.chance(0.25)) items.push({ kind: 'goldcorn', dx: 52, lift: 60 });
    return { gapMeters, items };
  }

  const items = [{ kind, dx: 0, lift: 0 }];
  // Tables and knives demand a duck, not a jump, so the road breathes a little
  // longer after one: the next danger never lands while the turkey is still
  // sliding or the knife is still in the air beside it.
  const outGap = kind === 'table' || kind === 'knife' ? gapMeters * 1.4 : gapMeters;
  // Tall ground obstacles often hide a snack arc over the top of them.
  if ((kind === 'hay' || kind === 'crate' || kind === 'barrel' || kind === 'fence') && rng.chance(0.55)) {
    const spec = SPECS[kind];
    items.push({ kind: 'corn', dx: spec.w / 2 - 40, lift: spec.h + 52 });
    items.push({ kind: 'corn', dx: spec.w / 2 + 10, lift: spec.h + 66 });
    items.push({ kind: 'corn', dx: spec.w / 2 + 60, lift: spec.h + 52 });
  }
  if (kind === 'knife' && rng.chance(0.4)) {
    items.push({ kind: 'corn', dx: 30, lift: 8 });
  }
  return { gapMeters: outGap, items };
}

// The hitbox of a road entity, in screen space. Tables are ducked under, so only
// their top slab is solid; mud is a zone, not a wall, and has no hitbox at all.
export function hitboxOf(entity, groundY) {
  const spec = SPECS[entity.kind];
  if (entity.kind === 'mud') return null;
  if (entity.kind === 'knife') return { x: entity.x, y: entity.y, w: spec.w, h: spec.h };
  if (entity.kind === 'corn' || entity.kind === 'goldcorn') {
    return { x: entity.x, y: entity.y, w: spec.w, h: spec.h };
  }
  if (entity.kind === 'table') {
    return { x: entity.x + 2, y: groundY - spec.h, w: spec.w - 4, h: 64 };
  }
  if (entity.kind === 'oven') {
    // The oven's bulk is its firebox: the chimney corners and door frame are
    // scenery a jumping turkey may graze, so the solid part sits inset.
    return { x: entity.x + 10, y: groundY - spec.h + 10, w: spec.w - 20, h: spec.h - 10 };
  }
  return { x: entity.x + 4, y: groundY - spec.h + 4, w: spec.w - 8, h: spec.h - 4 };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export const GROUND_Y = VIEW.groundY;
