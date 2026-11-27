// The Gobble Dash simulation: a pure state machine with no DOM in it. The browser
// shell feeds it controls and draws what it holds; the Node smoke test feeds it an
// autopilot and checks a run can be won and lost. One step is one fixed tick.
//
// The chase in one paragraph: the turkey auto-runs and the world scrolls past.
// Obstacles cost feathers and let the farmer gain; running clean and dashing open
// the gap up again. The farmer lunges on a timer, trips on obstacles he passes,
// and grabs the turkey if the gap closes — or the turkey runs out of feathers.

import { FARMER, RUN, SCORES, TURKEY, VIEW } from './config.js';
import { makeRng } from './random.js';
import { SPECS, boxesOverlap, hitboxOf, planSpawn, stageIndexAt } from './world.js';

const GROUND = VIEW.groundY;
const STAND_H = TURKEY.height;
const DUCK_H = TURKEY.duckHeight;

export function placeEntity(state, kind, x, lift = 0) {
  const spec = SPECS[kind];
  const entity = {
    kind,
    x,
    w: spec.w,
    h: spec.h,
    y: GROUND - spec.h, // ground things; flying and floating kinds set their own below
    hit: false,
    scored: false,
    farmerChecked: false,
    minClear: Infinity,
    announced: false,
  };
  if (kind === 'knife') entity.y = GROUND - 76;
  if (kind === 'corn' || kind === 'goldcorn') entity.y = GROUND - 34 - lift;
  state.entities.push(entity);
  return entity;
}

export function createRun(seed) {
  const rng = makeRng(seed);
  const state = {
    status: 'running', // 'running' | 'caught' | 'escaped'
    caughtReason: null, // 'farmer' | 'feathers'
    time: 0,
    distance: 0,
    scrollPx: 0,
    score: 0,
    corn: 0,
    feathers: RUN.startFeathers,
    stageIndex: 0,
    stageBanner: 2.4, // seconds the "stage name" card stays up
    turkey: {
      x: RUN.turkeyHomeX,
      y: GROUND - STAND_H,
      vy: 0,
      grounded: true,
      ducking: false,
      coyote: 0,
      jumpBuffer: 0,
      dashTime: 0,
      dashCooldown: 0,
      hurtTime: 0,
      invulnerable: 0,
      phase: 0,
    },
    farmer: {
      gap: FARMER.startGap,
      phase: 0,
      lungeTimer: rng.range(FARMER.lungeEvery[0], FARMER.lungeEvery[1]),
      lungePhase: 'stalk', // 'stalk' | 'windup' | 'lunge'
      lungeTime: 0,
      stumbleTime: 0,
    },
    entities: [],
    nextSpawnAt: 700, // px of scroll before the first spawn decision
    inMud: false,
    prevDash: false,
    stats: { cleared: 0, nearMisses: 0, hits: 0, dashes: 0 },
    rng,
  };
  return state;
}

function liveBox(t) {
  const h = t.ducking ? DUCK_H : STAND_H;
  return { x: t.x + 12, y: t.y + (STAND_H - h), w: TURKEY.width - 24, h };
}

function currentSpeed(state) {
  const t = state.turkey;
  let speed = t.brake ? TURKEY.brakeSpeed : TURKEY.runSpeed;
  if (t.dashTime > 0) speed = TURKEY.dashSpeed;
  if (t.hurtTime > 0) speed *= 0.55;
  if (state.inMud && t.grounded) speed *= 0.58;
  return speed;
}

export function stepRun(state, controls, dt) {
  const events = [];
  if (state.status !== 'running') return events;
  const t = state.turkey;
  const f = state.farmer;
  const rng = state.rng;

  state.time += dt;
  if (state.stageBanner > 0) state.stageBanner -= dt;

  // --- Turkey: timers, then the jump/duck/dash verbs. ---
  t.coyote = t.grounded ? TURKEY.coyoteSeconds : Math.max(0, t.coyote - dt);
  t.jumpBuffer = controls.jumpPressed ? TURKEY.jumpBufferSeconds : Math.max(0, t.jumpBuffer - dt);
  t.dashCooldown = Math.max(0, t.dashCooldown - dt);
  t.dashTime = Math.max(0, t.dashTime - dt);
  t.hurtTime = Math.max(0, t.hurtTime - dt);
  t.invulnerable = Math.max(0, t.invulnerable - dt);
  t.brake = controls.brake;

  if (controls.dash && !state.prevDash && t.dashCooldown <= 0 && t.dashTime <= 0) {
    t.dashTime = TURKEY.dashSeconds;
    t.dashCooldown = TURKEY.dashCooldown;
    state.stats.dashes += 1;
    events.push({ type: 'dash' });
  }
  state.prevDash = controls.dash;

  t.ducking = controls.duck && t.grounded;
  if (t.jumpBuffer > 0 && (t.grounded || t.coyote > 0)) {
    t.vy = TURKEY.jumpVelocity;
    t.grounded = false;
    t.coyote = 0;
    t.jumpBuffer = 0;
    t.ducking = false;
    events.push({ type: 'jump' });
  }
  if (!t.grounded) {
    t.vy += TURKEY.gravity * dt * (controls.duck ? 2.1 : 1); // duck in the air: slam down
    if (!controls.jumpHeld && t.vy < -360) t.vy = -360; // let go early: short hop
    t.y += t.vy * dt;
    if (t.y >= GROUND - STAND_H) {
      t.y = GROUND - STAND_H;
      t.vy = 0;
      t.grounded = true;
    }
  }

  // --- Scroll the world, count the distance, spawn what's next. ---
  const speed = currentSpeed(state);
  const dx = speed * dt;
  state.scrollPx += dx;
  state.distance += dx * RUN.metersPerPixel;
  state.score += dx * RUN.metersPerPixel * SCORES.meterBonus;
  t.phase += dt * (speed / 34);
  f.phase += dt * (speed / 30);

  if (state.scrollPx >= state.nextSpawnAt) {
    const plan = planSpawn(rng, state.stageIndex);
    for (const item of plan.items) placeEntity(state, item.kind, VIEW.width + 60 + item.dx, item.lift);
    state.nextSpawnAt = state.scrollPx + plan.gapMeters / RUN.metersPerPixel;
  }

  const newStage = stageIndexAt(state.distance);
  if (newStage !== state.stageIndex) {
    state.stageIndex = newStage;
    state.stageBanner = 2.4;
    events.push({ type: 'stage', stage: newStage });
  }

  // --- Entities: move, collide, collect, score the near misses. ---
  const box = liveBox(t);
  state.inMud = false;
  const farmerFrontX = t.x - f.gap + 96;

  for (const e of state.entities) {
    e.x -= dx;
    if (e.kind === 'knife') {
      e.x -= 265 * dt;
      if (!e.announced && e.x < VIEW.width) {
        e.announced = true;
        events.push({ type: 'knife' });
      }
    }

    // The farmer trips over ground obstacles that reach him, sometimes.
    if (!e.farmerChecked && e.x + e.w < farmerFrontX) {
      e.farmerChecked = true;
      if (!['mud', 'knife', 'corn', 'goldcorn'].includes(e.kind) && f.stumbleTime <= 0 && rng.chance(FARMER.stumbleChance)) {
        f.stumbleTime = FARMER.stumbleSeconds;
        events.push({ type: 'stumble', x: e.x, y: GROUND });
      }
    }

    if (e.kind === 'mud') {
      const mid = t.x + TURKEY.width / 2;
      if (t.grounded && mid > e.x && mid < e.x + e.w) state.inMud = true;
      continue;
    }

    const hb = hitboxOf(e, GROUND);
    if (!hb) continue;

    if (e.kind === 'corn' || e.kind === 'goldcorn') {
      if (!e.hit && boxesOverlap(box, hb)) {
        e.hit = true;
        state.corn += 1;
        state.score += e.kind === 'goldcorn' ? SCORES.goldenCorn : SCORES.corn;
        events.push({ type: e.kind === 'goldcorn' ? 'goldcorn' : 'corn', x: e.x, y: e.y });
      }
      continue;
    }

    // A danger: track the whisker clearance while it crosses the turkey — for a
    // ground obstacle that is the gap between the turkey's belly and its top,
    // for a table the gap between the turkey's head and the slab's underside.
    if (!e.hit && !e.scored && e.x < box.x + box.w && e.x + e.w > box.x) {
      const clearance = e.kind === 'table' ? box.y - (hb.y + hb.h) : hb.y - (box.y + box.h);
      if (clearance > 0) e.minClear = Math.min(e.minClear, clearance);
    }
    if (!e.hit && t.invulnerable <= 0 && boxesOverlap(box, hb)) {
      e.hit = true;
      state.feathers -= 1;
      state.stats.hits += 1;
      t.hurtTime = TURKEY.hurtSeconds;
      t.invulnerable = TURKEY.invulnerableSeconds;
      f.gap -= FARMER.hitGain;
      events.push({ type: 'hurt', x: t.x + TURKEY.width / 2, y: t.y, feathersLeft: state.feathers });
      if (state.feathers <= 0) {
        state.status = 'caught';
        state.caughtReason = 'feathers';
        events.push({ type: 'caught', reason: 'feathers' });
        return events;
      }
    }
    if (!e.scored && e.x + e.w < box.x) {
      e.scored = true;
      state.stats.cleared += 1;
      if (e.minClear < 34) {
        state.stats.nearMisses += 1;
        state.score += SCORES.nearMiss;
        events.push({ type: 'nearmiss', x: t.x, y: t.y - 30 });
      }
    }
  }
  state.entities = state.entities.filter((e) => e.x + e.w > -90 && !e.hit);

  // --- The farmer: drift, rubber-band, lunge, stumble. ---
  if (f.stumbleTime > 0) {
    f.stumbleTime -= dt;
    f.gap += 165 * dt;
  } else {
    if (t.hurtTime <= 0 && !state.inMud) f.gap += FARMER.driftGain * dt;
    if (t.dashTime > 0) f.gap += FARMER.dashGain * dt;
    if (state.inMud) f.gap -= FARMER.mudGain * dt;
    if (f.gap > 430) f.gap -= (f.gap - 430) * FARMER.rubberBand * dt;

    if (f.lungePhase === 'stalk') {
      f.lungeTimer -= dt;
      if (f.lungeTimer <= 0) {
        f.lungePhase = 'windup';
        f.lungeTime = FARMER.lungeWindup;
        events.push({ type: 'windup' });
      }
    } else if (f.lungePhase === 'windup') {
      f.lungeTime -= dt;
      if (f.lungeTime <= 0) {
        f.lungePhase = 'lunge';
        f.lungeTime = FARMER.lungeSeconds;
        events.push({ type: 'lunge' });
      }
    } else if (f.lungePhase === 'lunge') {
      f.lungeTime -= dt;
      f.gap -= FARMER.lungeSpeed * (t.dashTime > 0 ? 0.25 : 1) * dt;
      if (f.lungeTime <= 0) {
        f.lungePhase = 'stalk';
        f.lungeTimer = rng.range(FARMER.lungeEvery[0], FARMER.lungeEvery[1]);
      }
    }
  }
  f.gap = Math.min(f.gap, 540);

  // The turkey surges forward on screen when it dashes, sags when hurt.
  const homeTarget = RUN.turkeyHomeX + (t.dashTime > 0 ? 40 : 0) - (t.hurtTime > 0 ? 30 : 0);
  t.x += (homeTarget - t.x) * Math.min(1, dt * 7);

  // --- Endings. ---
  if (f.gap <= FARMER.catchGap) {
    state.status = 'caught';
    state.caughtReason = 'farmer';
    events.push({ type: 'caught', reason: 'farmer' });
  } else if (state.distance >= RUN.goalMeters) {
    state.status = 'escaped';
    events.push({ type: 'escaped' });
  }
  return events;
}
