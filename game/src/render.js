// Gobble Dash renderer: paints one frame of whatever the game is showing —
// the running world, the HUD, the title card and the two endings. It reads the
// simulation state and never changes it. All the character art lives in sprites.js.

import { FARMER, PALETTE, RUN, STAGES, TURKEY, VIEW } from './config.js';
import { drawCaughtPair, drawFarmer, drawGate, drawObstacle, drawPickup, drawTurkey } from './sprites.js';
import { stageIndexAt } from './world.js';

const W = VIEW.width;
const H = VIEW.height;
const GROUND = VIEW.groundY;

export const PLAY_BUTTON = { x: W / 2 - 130, y: 470, w: 260, h: 64 };
export const AGAIN_BUTTON = { x: W / 2 - 140, y: 624, w: 280, h: 62 };

function text(ctx, str, x, y, { size = 20, color = PALETTE.cream, align = 'center', bold = true, font = 'Georgia, serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
}

// A repeating scenery element placed by a cheap hash of its index, so the world
// looks the same scrolling either way and no scenery state is stored anywhere.
function hash(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

function drawSkyAndHills(ctx, state, time) {
  const stage = STAGES[state.stageIndex];
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND);
  grad.addColorStop(0, stage.sky);
  grad.addColorStop(1, '#f7e3bb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, GROUND);

  if (state.stageIndex === 2) {
    // The kitchen: wallpaper, a window, hanging pans, and no sky at all.
    ctx.fillStyle = '#6d5136';
    ctx.fillRect(0, 0, W, GROUND);
    ctx.fillStyle = '#7d5f3e';
    for (let x = 0; x < W; x += 46) ctx.fillRect(x, 0, 3, GROUND);
    ctx.fillStyle = '#a8c6df';
    ctx.fillRect(880, 70, 210, 150);
    ctx.strokeStyle = '#4c3a28';
    ctx.lineWidth = 8;
    ctx.strokeRect(880, 70, 210, 150);
    ctx.beginPath();
    ctx.moveTo(985, 70);
    ctx.lineTo(985, 220);
    ctx.stroke();
    const panOff = -(state.scrollPx * 0.5) % 300;
    ctx.fillStyle = '#3d3d44';
    for (let i = 0; i < 6; i += 1) {
      const x = ((i * 300 + panOff) % (W + 300)) - 150;
      ctx.fillRect(x, 40, 4, 26);
      ctx.beginPath();
      ctx.ellipse(x + 2, 92, 20, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Sun, low and golden.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.ellipse(1120, 96, 44, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.35)';
  ctx.beginPath();
  ctx.ellipse(1120, 96, 66, 66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drifting slow, hills and trees scrolling at parallax rates.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 340 + hash(i) * 120 - state.scrollPx * 0.12) % (W + 260)) - 130;
    const y = 52 + hash(i + 40) * 90;
    ctx.beginPath();
    ctx.ellipse(x, y, 52, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30, y + 5, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  for (let x = 0; x <= W; x += 32) {
    const worldX = x + state.scrollPx * 0.3;
    ctx.lineTo(x, GROUND - 120 - Math.sin(worldX * 0.004) * 46 - hash(Math.floor(worldX / 300)) * 20);
  }
  ctx.lineTo(W, GROUND);
  ctx.closePath();
  ctx.fill();

  // Autumn trees and fence posts in the mid-ground.
  const spacing = 210;
  const off = -(state.scrollPx * 0.55) % spacing;
  for (let i = -1; i < W / spacing + 2; i += 1) {
    const x = i * spacing + off + hash(i + Math.floor(state.scrollPx * 0.55 / spacing)) * 60;
    if (state.stageIndex === 1 && i % 3 === 0) {
      // The barnyard: a red barn slides by now and then.
      ctx.fillStyle = '#a03a2c';
      ctx.fillRect(x - 60, GROUND - 190, 130, 130);
      ctx.fillStyle = '#7d2c20';
      ctx.beginPath();
      ctx.moveTo(x - 72, GROUND - 190);
      ctx.lineTo(x + 5, GROUND - 248);
      ctx.lineTo(x + 82, GROUND - 190);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f7e3bb';
      ctx.fillRect(x - 14, GROUND - 128, 38, 68);
    } else {
      ctx.fillStyle = '#6e5133';
      ctx.fillRect(x - 4, GROUND - 108, 8, 108);
      ctx.fillStyle = ['#c96f2e', '#b3392c', '#e0a028'][i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2];
      ctx.beginPath();
      ctx.ellipse(x, GROUND - 138, 40, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(224,160,40,0.8)';
      ctx.beginPath();
      ctx.ellipse(x - 16, GROUND - 122, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGround(ctx, state) {
  const stage = STAGES[state.stageIndex];
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND, W, H - GROUND);
  if (state.stageIndex === 2) {
    // Kitchen tiles, scrolling at full speed.
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    const off = -(state.scrollPx % 64);
    for (let x = off; x < W; x += 64) ctx.fillRect(x, GROUND, 3, H - GROUND);
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(0, GROUND, W, 8);
  } else {
    ctx.fillStyle = '#679c46';
    ctx.fillRect(0, GROUND, W, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    const off = -(state.scrollPx % 90);
    for (let x = off; x < W; x += 90) ctx.fillRect(x, GROUND + 44, 34, 6);
  }
  // The running line the heroes' feet land on.
  ctx.fillStyle = 'rgba(43,26,12,0.35)';
  ctx.fillRect(0, GROUND + 1, W, 3);
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    if (p.text) {
      text(ctx, p.text, p.x, p.y, { size: 19, color: p.color });
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.7, p.rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawWorld(ctx, state, view) {
  drawSkyAndHills(ctx, state, view.time);
  drawGround(ctx, state);

  // The Freedom Gate slides in over the last stretch of the run.
  const metersLeft = RUN.goalMeters - state.distance;
  if (metersLeft < 42) {
    const gateX = state.turkey.x + metersLeft / RUN.metersPerPixel;
    if (gateX < W + 220) drawGate(ctx, gateX, GROUND, view.time);
  }

  for (const e of state.entities) drawObstacle(ctx, e, GROUND, view.time);
  for (const e of state.entities) {
    if (e.kind === 'corn' || e.kind === 'goldcorn') drawPickup(ctx, e, GROUND, view.time);
  }

  // The farmer, then the turkey in front of him — unless the caller is painting
  // an end screen, which poses its own actors over a plain backdrop.
  const f = state.farmer;
  const t = state.turkey;
  if (!view.hideActors) {
  const farmerX = t.x - f.gap + 62;
  if (farmerX > -90) {
    drawFarmer(ctx, farmerX, GROUND, {
      phase: f.phase,
      windup: f.lungePhase === 'windup',
      lunging: f.lungePhase === 'lunge',
      stumble: f.stumbleTime,
    });
    if (f.lungePhase === 'windup') {
      text(ctx, '!', farmerX + 6, GROUND - 196 + Math.sin(view.time * 16) * 4, { size: 44, color: '#b3392c' });
    }
    if (f.stumbleTime > 0) {
      text(ctx, '★ ★', farmerX + 4, GROUND - 190, { size: 20, color: PALETTE.gold });
    }
  }
  const flash = t.invulnerable > 0 && Math.floor(view.time * 14) % 2 === 0;
  drawTurkey(ctx, { x: t.x, y: t.y, w: TURKEY.width, h: TURKEY.height }, {
    phase: t.phase,
    ducking: t.ducking,
    airborne: !t.grounded,
    flash,
  });
  }

  drawParticles(ctx, view.particles);
}

function featherIcon(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillStyle = alive ? '#b07c3e' : 'rgba(120,110,95,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = alive ? '#7d5326' : 'rgba(90,80,65,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, 16);
  ctx.stroke();
  ctx.restore();
}

export function drawHUD(ctx, state, view) {
  panel(ctx, 14, 12, 252, 62, 'rgba(29,16,5,0.72)');
  text(ctx, 'SCORE', 34, 32, { size: 14, color: PALETTE.gold, align: 'left' });
  text(ctx, String(Math.floor(state.score)).padStart(6, '0'), 34, 58, { size: 26, align: 'left' });
  text(ctx, `🌽 ${state.corn}`, 196, 58, { size: 20, align: 'left' });

  // Distance and the road to the gate.
  panel(ctx, W / 2 - 210, 12, 420, 62, 'rgba(29,16,5,0.72)');
  const pct = Math.min(1, state.distance / RUN.goalMeters);
  text(ctx, `${Math.floor(state.distance)} m  /  ${RUN.goalMeters} m`, W / 2, 32, { size: 15, color: PALETTE.paper });
  ctx.fillStyle = 'rgba(253,243,216,0.25)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 180, 48, 360, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.orange;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 180, 48, 360 * pct, 12, 6);
  ctx.fill();
  text(ctx, '⛩', W / 2 + 196, 54, { size: 18 });

  // Feathers (lives) and the dash meter.
  panel(ctx, W - 266, 12, 252, 62, 'rgba(29,16,5,0.72)');
  for (let i = 0; i < RUN.startFeathers; i += 1) featherIcon(ctx, W - 238 + i * 34, 43, i < state.feathers);
  const dashReady = state.turkey.dashCooldown <= 0;
  ctx.fillStyle = 'rgba(253,243,216,0.25)';
  ctx.beginPath();
  ctx.roundRect(W - 130, 36, 104, 13, 6);
  ctx.fill();
  ctx.fillStyle = dashReady ? PALETTE.gold : '#8a97a5';
  ctx.beginPath();
  ctx.roundRect(W - 130, 36, 104 * (dashReady ? 1 : 1 - state.turkey.dashCooldown / 1.5), 13, 6);
  ctx.fill();
  text(ctx, 'DASH →', W - 78, 64, { size: 12, color: dashReady ? PALETTE.gold : '#cbbfa5' });

  text(ctx, STAGES[state.stageIndex].name, W - 18, H - 18, { size: 15, color: 'rgba(253,243,216,0.85)', align: 'right' });
  text(ctx, view.muted ? 'M — sound off' : 'M — sound on · P — pause', 18, H - 18, { size: 13, color: 'rgba(253,243,216,0.65)', align: 'left' });

  if (state.stageBanner > 0 && state.time > 1) {
    const alpha = Math.min(1, state.stageBanner / 0.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    panel(ctx, W / 2 - 240, 120, 480, 74, 'rgba(29,16,5,0.8)');
    text(ctx, STAGES[state.stageIndex].name.toUpperCase(), W / 2, 157, { size: 34, color: PALETTE.gold });
    ctx.restore();
  }

  if (state.farmer.gap < FARMER.scareGap && state.status === 'running') {
    const pulse = 0.5 + Math.sin(view.time * 10) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    text(ctx, "HE'S RIGHT BEHIND YOU!", W / 2, 108, { size: 24, color: '#ff5a3c' });
    ctx.restore();
    const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.85);
    grad.addColorStop(0, 'rgba(179,57,44,0)');
    grad.addColorStop(1, `rgba(179,57,44,${0.25 + pulse * 0.2})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawButton(ctx, rect, label, hover) {
  ctx.fillStyle = hover ? '#c94f30' : PALETTE.red;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 11);
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, { size: 27 });
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function drawTitle(ctx, view) {
  // A posed farmyard chase behind the card.
  drawWorld(ctx, view.pose, view);
  ctx.fillStyle = 'rgba(29,16,5,0.38)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 84, 720, 300, 'rgba(29,16,5,0.82)');
  text(ctx, 'GOBBLE DASH', W / 2, 152, { size: 74, color: PALETTE.gold });
  text(ctx, 'The Great Turkey Escape', W / 2, 208, { size: 30, color: PALETTE.cream });
  text(ctx, 'Farmer Bramwell has sharpened the carving knife.', W / 2, 262, { size: 19, bold: false });
  text(ctx, 'Sir Gobbles has other plans. Run 1,000 metres to the Freedom Gate!', W / 2, 292, { size: 19, bold: false });
  text(ctx, '↑ / SPACE jump · ↓ duck & slide · → dash · ← brake', W / 2, 336, { size: 18, color: PALETTE.gold });
  text(ctx, 'Dodge the ovens, duck the flying knives, grab the corn.', W / 2, 364, { size: 17, bold: false });
  drawButton(ctx, PLAY_BUTTON, '▶  RUN FOR IT!', pointInRect(view.mouse.x, view.mouse.y, PLAY_BUTTON));
  if (view.best > 0) text(ctx, `Best score so far: ${Math.floor(view.best)}`, W / 2, 566, { size: 17, color: PALETTE.paper });
  text(ctx, 'Click the button, or press Enter — the farmer is already warming up.', W / 2, 690, { size: 14, color: 'rgba(253,243,216,0.7)' });
}

export function drawEnd(ctx, state, view) {
  const escaped = state.status === 'escaped';
  drawWorld(ctx, view.pose ?? state, view);
  ctx.fillStyle = escaped ? 'rgba(20,40,10,0.45)' : 'rgba(50,8,4,0.55)';
  ctx.fillRect(0, 0, W, H);

  if (escaped) {
    drawGate(ctx, W / 2 - 83, GROUND, view.time);
    drawTurkey(ctx, { x: W / 2 - 46, y: GROUND - TURKEY.height, w: TURKEY.width, h: TURKEY.height }, { phase: view.time * 6 });
    text(ctx, 'ESCAPED!', W / 2, 130, { size: 72, color: '#ffd94d' });
    text(ctx, 'Sir Gobbles bursts through the Freedom Gate — no dinner today!', W / 2, 186, { size: 22 });
  } else {
    drawCaughtPair(ctx, W / 2 - 40, GROUND, view.time * 5);
    text(ctx, 'CAUGHT!', W / 2, 130, { size: 72, color: '#ff5a3c' });
    text(
      ctx,
      state.caughtReason === 'feathers'
        ? 'Out of feathers — one obstacle too many, and Bramwell pounces.'
        : 'Farmer Bramwell finally lays a hand on Sir Gobbles. Dinner is served…',
      W / 2,
      186,
      { size: 22 },
    );
  }

  // Layout: headline, then the stats card, then the actors on the ground with
  // nothing over them, and the restart button set into the dirt band below.
  panel(ctx, W / 2 - 250, 224, 500, 108, 'rgba(29,16,5,0.82)');
  text(ctx, `Score ${Math.floor(state.score)}    ·    Distance ${Math.floor(state.distance)} m`, W / 2, 258, { size: 21 });
  text(ctx, `Corn ${state.corn}  ·  Near misses ${state.stats.nearMisses}  ·  Time ${state.time.toFixed(1)} s`, W / 2, 296, { size: 18, color: PALETTE.paper });
  drawButton(ctx, AGAIN_BUTTON, '↻  RUN AGAIN', pointInRect(view.mouse.x, view.mouse.y, AGAIN_BUTTON));
  text(ctx, 'or press Enter', W / 2, 702, { size: 15, color: 'rgba(253,243,216,0.75)' });
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(29,16,5,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, H / 2 - 20, { size: 56, color: PALETTE.gold });
  text(ctx, 'Press P to keep running — Bramwell is catching his breath too.', W / 2, H / 2 + 34, { size: 18 });
}

export { stageIndexAt };
