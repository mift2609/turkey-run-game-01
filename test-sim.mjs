// Gobble Dash smoke test — runs the game's simulation headlessly in Node.
//   node test-sim.mjs
// Three checks: an autopilot that jumps, ducks and dashes with intent must be
// able to ESCAPE (the game is winnable); a turkey given no input at all must be
// CAUGHT (the farmer is a real threat); and the same seed with the same inputs
// must replay to the same result (the simulation is deterministic).

import { TURKEY, VIEW } from './game/src/config.js';
import { createRun, stepRun } from './game/src/sim.js';
import { SPECS } from './game/src/world.js';

const STEP = 1 / 60;
const GROUND = VIEW.groundY;
const JUMP_KINDS = new Set(['hay', 'fence', 'crate', 'barrel', 'oven', 'mud']);
const DUCK_KINDS = new Set(['knife', 'table']);

function autopilot(state) {
  const t = state.turkey;
  const front = t.x + TURKEY.width;
  const controls = { jumpHeld: !t.grounded, jumpPressed: false, duck: false, dash: false, brake: false };

  // Judge every threat on its own clock, not just the nearest one: a knife
  // closes at scroll speed plus its own, and a table punishes a jump that a
  // nearer oven talked the turkey into. A threat counts until its TAIL has
  // cleared the turkey's box (front - 80): a knife is still lethal while it
  // crosses the body, so the duck must be held until then, not just until
  // its nose arrives.
  let jumpThreat = null;
  let duckThreat = null;
  for (const e of state.entities) {
    if (e.hit || e.kind === 'corn' || e.kind === 'goldcorn') continue;
    const ahead = e.x - front;
    if (e.x + e.w < front - 80) continue;
    // Only threats that have not reached the body yet can be jumped for: one
    // already overlapping is a hit in progress, and jumping for it would
    // stand the turkey up into a knife crossing at the same moment.
    if (JUMP_KINDS.has(e.kind) && ahead >= -5 && (jumpThreat === null || ahead < jumpThreat)) jumpThreat = ahead;
    if (DUCK_KINDS.has(e.kind) && (duckThreat === null || ahead < duckThreat.ahead)) {
      duckThreat = { ahead, kind: e.kind };
    }
  }

  if (t.grounded) {
    const duckRange = duckThreat && duckThreat.kind === 'knife' ? 260 : 180;
    if (jumpThreat !== null && jumpThreat < 105 && (duckThreat === null || jumpThreat < duckThreat.ahead)) {
      controls.jumpPressed = true;
    } else if (duckThreat !== null && duckThreat.ahead < duckRange) {
      controls.duck = true;
    }
  }
  // A jump this tick is a held jump: the sim reads jumpHeld on the very tick the
  // jump starts, and a policy that only "holds" from the next tick hops short.
  if (controls.jumpPressed) controls.jumpHeld = true;
  // Spend the dash to reopen the gap whenever Bramwell gets close.
  if (state.farmer.gap < 215 && t.dashCooldown <= 0) controls.dash = true;
  return controls;
}

function playRun(seed, policy, maxSeconds = 240) {
  const state = createRun(seed);
  let steps = 0;
  while (state.status === 'running' && steps < maxSeconds * 60) {
    stepRun(state, policy(state), STEP);
    steps += 1;
  }
  return state;
}

function describe(state) {
  return (
    `status=${state.status} reason=${state.caughtReason ?? '-'} distance=${state.distance.toFixed(0)}m ` +
    `score=${Math.floor(state.score)} corn=${state.corn} feathers=${state.feathers} ` +
    `hits=${state.stats.hits} cleared=${state.stats.cleared} nearMisses=${state.stats.nearMisses} time=${state.time.toFixed(1)}s`
  );
}

let failures = 0;
function check(label, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label} — ${detail}`);
  if (!ok) failures += 1;
}

const escaped = playRun(20261127, autopilot);
check('autopilot escapes', escaped.status === 'escaped', describe(escaped));

const idle = playRun(7, () => ({ jumpHeld: false, jumpPressed: false, duck: false, dash: false, brake: false }), 120);
check('idle turkey is caught', idle.status === 'caught', describe(idle));

const replayA = playRun(42, autopilot);
const replayB = playRun(42, autopilot);
check(
  'same seed replays identically',
  replayA.status === replayB.status && Math.abs(replayA.score - replayB.score) < 0.001 && replayA.corn === replayB.corn,
  `${describe(replayA)}  vs  ${describe(replayB)}`,
);

const seeds = [1, 99, 12345, 555, 8080];
const wins = seeds.filter((s) => playRun(s, autopilot).status === 'escaped').length;
check('autopilot wins most seeds', wins >= 3, `${wins}/${seeds.length} seeds escaped`);

console.log(failures === 0 ? 'SMOKE TEST: all checks passed' : `SMOKE TEST: ${failures} check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
