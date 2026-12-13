// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between title, play, catch card and day summary, with the tackle shop as
// an overlay on top of play.
//
// ?seed=N fixes the lake. ?shot=start|play|catch|shop (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP, DAY_SECONDS, createWorld, startDay, endDay, addCatch } from './state.js';
import {
  startCharging, updateCharging, releaseCast, updateWaiting,
  updateBite, hookFish, updateFight, reelIn, addRipple, addSplash,
} from './casting.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SHOP, ACTION_MUTE, createInput } from './input.js';
import { createRenderer, uiButtons } from './render.js';
import { buyItem } from './shop.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const sfx = createAudio();
// Exposed for automated play-testing only (screenshots / input checks).
window.__world = world;

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function handleClick(x, y) {
    for (const b of uiButtons(world)) {
      if (b.disabled) continue;
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.id.startsWith('spot:')) {
          world.spotId = b.id.slice(5);
          sfx.click();
          return true;
        }
        if (b.id === 'start') {
          startDay(world);
          announce('Day ' + world.day + '. Cast a line!');
          sfx.click();
          return true;
        }
        if (b.id === 'nextday') {
          world.day += 1;
          startDay(world);
          sfx.click();
          return true;
        }
        if (b.id === 'keep') {
          world.phase = 'idle';
          world.lastCatch = null;
          sfx.click();
          return true;
        }
        if (b.id === 'closeshop') {
          world.shopOpen = false;
          sfx.click();
          return true;
        }
        if (b.id === 'shop') {
          world.shopOpen = true;
          sfx.click();
          return true;
        }
        if (b.id === 'spotbtn') {
          world.phase = 'title';
          sfx.click();
          return true;
        }
        if (b.id.startsWith('buy:')) {
          const [, kind, id] = b.id.split(':');
          world.message = buyItem(world, kind, id, sfx);
          world.messageT = 2.5;
          return true;
        }
        if (b.id.startsWith('bait:')) {
          const id = b.id.slice(5);
          if (world.ownedBaits.includes(id)) {
            world.baitId = id;
            world.message = 'Rigged up: ' + id;
            world.messageT = 2;
            sfx.click();
          }
          return true;
        }
      }
    }
    return false;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      world.muted = !world.muted;
      sfx.setMuted(world.muted);
      announce(world.muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_SHOP && world.phase !== 'title' && world.phase !== 'summary') {
      world.shopOpen = !world.shopOpen;
      sfx.click();
    }
    if (actions & ACTION_PAUSE) {
      if (world.phase === 'title') return;
      if (world.shopOpen) { world.shopOpen = false; return; }
      world.paused = !world.paused;
      announce(world.paused ? 'Paused.' : 'Playing.');
    }
    const clicks = input.takeClicks();
    for (const c of clicks) {
      if (handleClick(c.x, c.y)) continue;
      // A click on the water is a game action, not a button.
      if (world.phase === 'bite') hookFish(world, sfx);
      else if (world.phase === 'waiting') reelIn(world);
      else if (world.phase === 'idle' && !world.shopOpen) startCharging(world);
    }
    if (actions & ACTION_CONFIRM) {
      if (world.phase === 'title') { startDay(world); announce('Day ' + world.day + '. Cast a line!'); }
      else if (world.phase === 'summary') { world.day += 1; startDay(world); }
      else if (world.phase === 'catch') { world.phase = 'idle'; world.lastCatch = null; }
      else if (world.phase === 'idle' && !world.shopOpen) startCharging(world);
      else if (world.phase === 'bite') hookFish(world, sfx);
      else if (world.phase === 'waiting') reelIn(world);
    }
  }

  function step() {
    world.time += STEP;
    // Ripples fade, splash falls, messages fade.
    for (const r of world.ripples) { r.r += 90 * STEP; r.a -= 0.5 * STEP; }
    world.ripples = world.ripples.filter((r) => r.a > 0);
    for (const s of world.splash) { s.x += s.vx * STEP; s.y += s.vy * STEP; s.vy += 500 * STEP; s.life -= STEP; }
    world.splash = world.splash.filter((s) => s.life > 0);
    if (world.messageT > 0) world.messageT -= STEP;
    if (world.paused || world.phase === 'title' || world.phase === 'summary' || world.phase === 'catch') return;
    if (world.shopOpen) return;
    world.elapsed += STEP;
    if (world.elapsed >= DAY_SECONDS) {
      if (world.phase === 'fight' || world.phase === 'waiting' || world.phase === 'bite') {
        world.message = 'The day ends — the fish gets away!';
        world.messageT = 2;
      }
      endDay(world);
      sfx.dayEnd();
      announce('Day ' + world.day + ' over. ' + world.catches + ' fish, $' + world.todayValue + '.');
      return;
    }
    world.reeling = input.isHeld();
    if (world.phase === 'casting') {
      if (input.isHeld()) updateCharging(world, STEP);
      else releaseCast(world, sfx);
    } else if (world.phase === 'waiting') {
      updateWaiting(world, STEP, sfx);
    } else if (world.phase === 'bite') {
      updateBite(world, STEP);
    } else if (world.phase === 'fight') {
      updateFight(world, STEP, sfx);
      if (world.phase === 'catch' && world.pendingCatch) {
        const p = world.pendingCatch;
        world.pendingCatch = null;
        addCatch(world, p.species, p.weight);
        announce('Caught a ' + p.species.name + ' worth $' + world.lastCatch.value + '!');
      }
    }
    void addRipple;
    void addSplash;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(world);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.phase !== 'title' && world.phase !== 'summary') {
      world.paused = true;
    }
  });

  announce('Emberlight Fishing. Press Space or click Start to fish.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
