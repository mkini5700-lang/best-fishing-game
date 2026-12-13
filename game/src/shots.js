// The screenshot scenes behind ?shot=start|play|catch|shop (with &seed=N).
// Each one plays the real game forward from a fresh day with a simple
// autopilot — charge a cast, wait for the bite, hook it, and reel only while
// the tension sits in the green zone — so the frame is what a real game
// looks like, and the same seed always gives the same frame.
import { STEP, DAY_SECONDS, startDay, addCatch } from './state.js';
import { pickSpecies } from './fish.js';
import {
  startCharging, updateCharging, releaseCast, updateWaiting,
  updateBite, hookFish, updateFight,
} from './casting.js';

const SFX_NONE = null;

/** One autopilot step: returns the reeling flag for this frame. */
function autopilot(world) {
  if (world.phase === 'idle') startCharging(world);
  else if (world.phase === 'casting') {
    updateCharging(world, STEP);
    if (world.castPower >= 72) releaseCast(world, SFX_NONE);
  } else if (world.phase === 'waiting') {
    updateWaiting(world, STEP, SFX_NONE);
  } else if (world.phase === 'bite') {
    updateBite(world, STEP);
    hookFish(world, SFX_NONE);
  } else if (world.phase === 'fight') {
    const lo = world.zoneLo == null ? 35 : world.zoneLo;
    const hi = world.zoneHi == null ? 65 : world.zoneHi;
    // Reel while tension is below the middle of the green zone, ease off above it.
    world.reeling = world.tension < (lo + hi) / 2;
    updateFight(world, STEP, SFX_NONE);
  }
}

/** Step the world forward by `seconds`, steering with the autopilot. */
function playFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.time += STEP;
    if (world.phase !== 'catch' && world.phase !== 'summary') world.elapsed += STEP;
    // Ripples fade, splash falls, messages fade — the same as the live loop.
    for (const r of world.ripples) { r.r += 90 * STEP; r.a -= 0.5 * STEP; }
    world.ripples = world.ripples.filter((r) => r.a > 0);
    for (const s of world.splash) { s.x += s.vx * STEP; s.y += s.vy * STEP; s.vy += 500 * STEP; s.life -= STEP; }
    world.splash = world.splash.filter((s) => s.life > 0);
    if (world.messageT > 0) world.messageT -= STEP;
    autopilot(world);
    // A landed catch waits here with its fish in pendingCatch; the caller
    // banks it through addCatch, so the card and the log stay in sync.
    if (world.phase === 'catch') break;
    if (world.elapsed >= DAY_SECONDS) break;
  }
}

function setTimeOfDay(world, fraction) {
  world.elapsed = DAY_SECONDS * fraction;
}

/**
 * Stage `name` on a fresh world and return nothing — the caller draws the
 * world as it stands. Names: start, play, catch, shop (anything else: start).
 */
export function stageShot(name, world) {
  startDay(world);
  if (name === 'start') {
    world.phase = 'title';
    world.elapsed = DAY_SECONDS * 0.62; // dusk title: ember sky, glowing water
    world.time = 12;
    return;
  }
  if (name === 'play') {
    // Dusk, Rocky Point, worm bait: mid-fight, fish on the line, tension
    // gauge live. Play in short bursts and stop the moment the fight is
    // properly underway (line half reeled in) — but only after at least one
    // fish is already logged, so the cover shows a counted catch too.
    world.spotId = 'rocky';
    world.baitId = 'worm';
    setTimeOfDay(world, 0.55);
    world.time = 8;
    for (let round = 0; round < 40; round += 1) {
      playFor(world, 2);
      if (world.phase === 'fight' && world.hooked && world.distance < 42 && world.zoneLo != null && world.catches >= 1) break;
      if (world.phase === 'catch' && world.pendingCatch) {
        const p = world.pendingCatch;
        world.pendingCatch = null;
        addCatch(world, p.species, p.weight);
        world.phase = 'idle';
        world.hooked = null;
        world.fish = null;
      }
      if (world.elapsed >= DAY_SECONDS - 2) break;
    }
    return;
  }
  if (name === 'catch') {
    // Morning at Willow Bank: fish already logged, one just landed.
    world.spotId = 'willow';
    setTimeOfDay(world, 0.12);
    world.time = 6;
    playFor(world, 40);
    if (world.phase !== 'catch') playFor(world, 40);
    if (world.phase === 'catch' && world.pendingCatch) {
      const p = world.pendingCatch;
      world.pendingCatch = null;
      addCatch(world, p.species, p.weight);
    }
    if (world.phase !== 'catch' || !world.lastCatch) {
      // Fallback: land a real catch through the normal catch path so the
      // card and the log always show a genuine fish and value.
      const species = pickSpecies(world.rng, world.spotId, 'morning', world.baitId);
      const weight = species.minW + world.rng.next() * (species.maxW - species.minW);
      addCatch(world, species, weight);
      world.phase = 'catch';
    }
    return;
  }
  if (name === 'shop') {
    // Night at the Old Pier: a good day behind the angler, shop open.
    world.spotId = 'pier';
    world.baitId = 'glow';
    setTimeOfDay(world, 0.85);
    world.time = 10;
    playFor(world, 60);
    if (world.phase === 'catch' && world.pendingCatch) {
      const p = world.pendingCatch;
      world.pendingCatch = null;
      addCatch(world, p.species, p.weight);
    }
    world.phase = 'idle';
    world.shopOpen = true;
    return;
  }
  world.phase = 'title';
}
