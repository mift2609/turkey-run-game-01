// Gobble Dash — the browser shell. It owns the canvas, the screen flow
// (title -> run -> caught/escaped, with pause), the fixed-step loop that feeds
// controls into the simulation, and the translation of simulation events into
// sound and particles. The simulation itself lives in sim.js and knows no DOM.
//
// Screenshot poses: opening the page with ?shot=title|chase|kitchen|caught|escaped
// arranges one frozen scene of the game's own states and renders it — that is how
// the maker's screenshots under screenshots/ were taken, in a real browser.

import { RUN, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { controlsFromSnapshot, createInput, idleControls } from './input.js';
import { AGAIN_BUTTON, PLAY_BUTTON, drawEnd, drawHUD, drawPaused, drawTitle, drawWorld, pointInRect } from './render.js';
import { createRun, placeEntity, stepRun } from './sim.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const STEP = 1 / 60;
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

let screen = 'title'; // 'title' | 'play' | 'end'
let paused = false;
let run = null;
let best = 0;
let particles = [];
let dustTimer = 0;
let viewTime = 0;
let framesRendered = 0;

function spawnParticles(kind, x, y) {
  const sets = {
    feathers: { n: 12, colors: ['#b07c3e', '#fdf3d8', '#9c6b33'], size: 6, spread: 190, up: -160 },
    sparkle: { n: 7, colors: ['#ffd94d', '#f2b234', '#fff3b0'], size: 4, spread: 120, up: -90 },
    dust: { n: 6, colors: ['#c9b18a', '#a98f63'], size: 5, spread: 60, up: 40 },
  };
  const set = sets[kind];
  if (!set) return;
  for (let i = 0; i < set.n; i += 1) {
    particles.push({
      x: x + (Math.random() - 0.5) * 26,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * set.spread,
      vy: set.up * Math.random() - 20,
      life: 0.55 + Math.random() * 0.4,
      maxLife: 0.95,
      size: set.size * (0.6 + Math.random() * 0.7),
      rot: Math.random() * Math.PI,
      color: set.colors[i % set.colors.length],
    });
  }
}

function spawnFloater(text, x, y, color = '#ffd94d') {
  particles.push({ x, y, vx: 0, vy: -46, life: 0.9, maxLife: 0.9, size: 0, rot: 0, color, text });
}

function updateParticles(dt) {
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (!p.text) p.vy += 320 * dt;
    p.rot += dt * 3;
  }
  particles = particles.filter((p) => p.life > 0);
}

function startRun() {
  run = createRun((Date.now() % 90000) + 17);
  particles = [];
  screen = 'play';
  paused = false;
  audio.wake();
  audio.startMusic();
}

function finishRun() {
  screen = 'end';
  best = Math.max(best, run.score);
  audio.stopMusic();
  if (run.status === 'escaped') audio.win();
  else audio.lose();
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'jump') audio.jump();
    else if (e.type === 'dash') audio.dash();
    else if (e.type === 'corn') {
      audio.corn();
      spawnParticles('sparkle', e.x + 15, e.y + 10);
      spawnFloater('+25', e.x + 15, e.y - 12);
    } else if (e.type === 'goldcorn') {
      audio.corn();
      spawnParticles('sparkle', e.x + 15, e.y + 10);
      spawnFloater('+100!', e.x + 15, e.y - 12, '#ffd94d');
    } else if (e.type === 'hurt') {
      audio.hurt();
      audio.gobble();
      spawnParticles('feathers', e.x, e.y + 30);
    } else if (e.type === 'knife') audio.knife();
    else if (e.type === 'lunge') audio.lunge();
    else if (e.type === 'stumble') {
      audio.stumble();
      spawnParticles('dust', e.x, e.y - 6);
    } else if (e.type === 'nearmiss') spawnFloater('CLOSE! +15', e.x + 30, e.y);
    else if (e.type === 'stage') audio.gobble();
  }
}

// A frozen chase scene used behind the title card and for screenshot poses.
function makePose({ distance = 120, gap = 235, stage = 0 } = {}) {
  const pose = createRun(9);
  pose.distance = distance;
  pose.scrollPx = distance / RUN.metersPerPixel;
  pose.stageIndex = stage;
  pose.farmer.gap = gap;
  placeEntity(pose, 'hay', 830);
  placeEntity(pose, 'corn', 852, 118);
  placeEntity(pose, 'corn', 902, 132);
  return pose;
}

function makeEndBackdrop(stage) {
  const pose = createRun(4);
  pose.stageIndex = stage;
  pose.scrollPx = 3000;
  pose.entities = [];
  return pose;
}

const view = {
  time: 0,
  mouse: { x: 0, y: 0 },
  particles: [],
  best: 0,
  muted: false,
  pose: makePose(),
  hideActors: false,
};

function setupShot(name) {
  audio.stopMusic();
  if (name === 'title') {
    screen = 'title';
    view.pose = makePose();
  } else if (name === 'chase' || name === 'kitchen') {
    const kitchen = name === 'kitchen';
    run = createRun(kitchen ? 21 : 11);
    run.distance = kitchen ? 700 : 210;
    run.scrollPx = run.distance / RUN.metersPerPixel;
    run.stageIndex = kitchen ? 2 : 0;
    run.stageBanner = 0;
    run.score = kitchen ? 5310 : 1240;
    run.corn = kitchen ? 14 : 9;
    run.farmer.gap = kitchen ? 305 : 205;
    if (kitchen) {
      run.turkey.ducking = true;
      placeEntity(run, 'oven', 700);
      placeEntity(run, 'table', 950);
      placeEntity(run, 'knife', 1105);
      placeEntity(run, 'corn', 905, 10);
    } else {
      // Mid-hop over the hay bale, on the corn arc's line, the farmer winding
      // up behind and a knife already in the air ahead: the whole game in one frame.
      run.turkey.y = VIEW.groundY - 78 - 96;
      run.turkey.grounded = false;
      run.farmer.lungePhase = 'windup';
      placeEntity(run, 'hay', 452);
      placeEntity(run, 'corn', 420, 128);
      placeEntity(run, 'corn', 472, 146);
      placeEntity(run, 'corn', 524, 128);
      placeEntity(run, 'knife', 1010);
    }
    screen = 'play';
  } else if (name === 'caught' || name === 'escaped') {
    run = createRun(3);
    run.status = name;
    run.caughtReason = 'farmer';
    run.score = name === 'escaped' ? 9840 : 6789;
    run.distance = name === 'escaped' ? 1000 : 812;
    run.corn = name === 'escaped' ? 23 : 17;
    run.time = name === 'escaped' ? 71.4 : 63.2;
    run.stats.nearMisses = 4;
    view.pose = makeEndBackdrop(name === 'escaped' ? 3 : 1);
    view.hideActors = true;
    screen = 'end';
  }
}

if (shotName) {
  document.body.classList.add('shot');
  setupShot(shotName);
}

let lastStamp = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  if (shotName) dt = 1 / 60; // poses advance on a fixed clock so renders are stable
  viewTime += dt;
  view.time = viewTime;
  view.best = best;
  view.muted = audio.isMuted();
  view.particles = particles;

  const snap = input.snapshot();
  view.mouse = snap.mouse;

  if (snap.pressed.has('mute') && !shotName) audio.toggleMute();

  if (screen === 'title') {
    const clickedPlay = snap.clicks.some((c) => pointInRect(c.x, c.y, PLAY_BUTTON));
    if (!shotName && (clickedPlay || snap.pressed.has('confirm'))) startRun();
    drawTitle(ctx, view);
  } else if (screen === 'play') {
    if (!shotName && snap.pressed.has('pause')) paused = !paused;
    if (paused) {
      drawWorld(ctx, run, view);
      drawHUD(ctx, run, view);
      drawPaused(ctx);
    } else if (shotName) {
      drawWorld(ctx, run, view);
      drawHUD(ctx, run, view);
    } else {
      accumulator += dt;
      const controls = controlsFromSnapshot(snap);
      let guard = 0;
      while (accumulator >= STEP && guard < 5) {
        const events = stepRun(run, controls, STEP);
        handleEvents(events);
        controls.jumpPressed = false; // a press is one tick's news, not five
        accumulator -= STEP;
        guard += 1;
        if (run.status !== 'running') break;
      }
      dustTimer -= dt;
      if (run.status === 'running' && dustTimer <= 0) {
        dustTimer = 0.08;
        spawnParticles('dust', run.turkey.x + 12, VIEW.groundY - 2);
      }
      updateParticles(dt);
      drawWorld(ctx, run, view);
      drawHUD(ctx, run, view);
      if (run.status !== 'running') finishRun();
    }
  } else if (screen === 'end') {
    const clickedAgain = snap.clicks.some((c) => pointInRect(c.x, c.y, AGAIN_BUTTON));
    if (!shotName && (clickedAgain || snap.pressed.has('confirm'))) startRun();
    updateParticles(dt);
    drawEnd(ctx, run, view);
  }

  framesRendered += 1;
  if (shotName && framesRendered > 30) window.__shotReady = true;
}

requestAnimationFrame(frame);
void idleControls;
