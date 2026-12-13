// Casting, waiting, the bite and the fight. The catch is won by reading the
// fish, not by mashing: reel while tension sits in the green zone, ease off
// when it climbs, and never let the line stay in the red.
import { WATER, baitOf, rodOf, timePhaseOf } from './state.js';
import { pickSpecies, spawnFish, updateFish } from './fish.js';

const ANGLER_X = 300;
const ANGLER_Y = 430;

export function rodTip() { return { x: ANGLER_X + 66, y: ANGLER_Y - 62 }; }

/** Begin charging a cast (hold Space / mouse). Power swings 0..100 and back. */
export function startCharging(world) {
  if (world.phase !== 'idle') return;
  world.phase = 'casting';
  world.charging = true;
  world.castPower = 0;
  world.castDir = 1;
}

export function updateCharging(world, dt) {
  if (world.phase !== 'casting') return;
  world.castPower += world.castDir * dt * 130;
  if (world.castPower >= 100) { world.castPower = 100; world.castDir = -1; }
  if (world.castPower <= 0) { world.castPower = 0; world.castDir = 1; }
}

/** Release the cast: the bobber flies out as far as the power meter says. */
export function releaseCast(world, sfx) {
  if (world.phase !== 'casting') return;
  const power = world.castPower / 100;
  world.charging = false;
  const tip = rodTip();
  const dist = 180 + power * 520;
  world.bobber.x = Math.min(WATER.right - 60, tip.x + dist);
  world.bobber.y = WATER.top + 8;
  world.bobber.sunk = 0;
  world.phase = 'waiting';
  const bait = baitOf(world);
  const base = 9 - bait.bite * 3;
  world.biteTimer = Math.max(2.2, base + world.rng.range(0, 5));
  const species = pickSpecies(world.rng, world.spotId, timePhaseOf(world.elapsed).id, world.baitId);
  world.fish = spawnFish(world.rng, species, world.bobber, WATER);
  addRipple(world, world.bobber.x, world.bobber.y + 4, 26);
  if (sfx) sfx.plop();
}

export function addRipple(world, x, y, max) {
  world.ripples.push({ x, y, r: 2, max, a: 0.8 });
  if (world.ripples.length > 24) world.ripples.shift();
}

export function addSplash(world, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    world.splash.push({
      x, y,
      vx: world.rng.range(-90, 90), vy: world.rng.range(-190, -40),
      life: world.rng.range(0.3, 0.7),
    });
  }
}

/** While waiting, the fish closes in; when it arrives it bites. */
export function updateWaiting(world, dt, sfx) {
  world.biteTimer -= dt;
  if (world.fish) updateFish(world.fish, dt, 'waiting', world.bobber, world.rng);
  if (world.fish && world.biteTimer <= 0) {
    const d = Math.hypot(world.fish.x - world.bobber.x, world.fish.y - (world.bobber.y + 14));
    if (d < 26) {
      world.phase = 'bite';
      world.biteWindow = 1.15;
      world.bobber.sunk = 1;
      addRipple(world, world.bobber.x, world.bobber.y + 4, 34);
      if (sfx) sfx.bite();
    } else {
      world.biteTimer = 0.6;
    }
  }
}

/** The bite window: hook in time or the fish steals the bait and swims off. */
export function updateBite(world, dt) {
  world.biteWindow -= dt;
  world.bobber.sunk = 0.7 + 0.3 * Math.sin(world.time * 22);
  if (world.fish) updateFish(world.fish, dt, 'bite', world.bobber, world.rng);
  if (world.biteWindow <= 0) {
    world.message = 'Too slow — it stole the bait!';
    world.messageT = 2.5;
    world.fish = null;
    world.phase = 'idle';
    world.bobber.sunk = 0;
  }
}

/** Hook the fish: the fight starts. Returns true when a hook landed. */
export function hookFish(world, sfx) {
  if (world.phase !== 'bite' || !world.fish) return false;
  world.hooked = world.fish;
  world.fish = null;
  world.phase = 'fight';
  world.tension = 34;
  world.distance = 26 + world.hooked.species.pull * 26;
  world.bobber.sunk = 0;
  addSplash(world, world.bobber.x, world.bobber.y, 14);
  if (sfx) sfx.hook();
  return true;
}

/** Reel the line in: distance shrinks, tension climbs. Let go to ease off. */
export function updateFight(world, dt, sfx) {
  const fish = world.hooked;
  if (!fish) { world.phase = 'idle'; return; }
  const rod = rodOf(world);
  updateFish(fish, dt, 'fight', world.bobber, world.rng);
  const zoneHalf = rod.zone * 50; // green zone half-width around 50
  const zoneLo = 50 - zoneHalf;
  const zoneHi = 50 + zoneHalf;

  // The fish pulls: tension rises with its surge, falls when it rests.
  const pull = fish.species.pull * (0.35 + fish.surge);
  world.tension += pull * 26 * dt;
  if (world.reeling) {
    world.tension += 30 * dt;
    world.distance -= 7.5 * rod.reel * dt * (0.5 + fish.surge * 0.4);
    fish.stamina -= dt * (10 + rod.reel * 6);
    if (sfx && Math.floor(world.time * 8) !== Math.floor((world.time - dt) * 8)) sfx.reel();
  } else {
    world.tension -= 34 * dt;
    world.distance += fish.species.pull * 2.2 * dt;
  }
  world.tension = Math.max(0, Math.min(100, world.tension));
  // A tired fish stops pulling hard; a fresh one surges.
  if (fish.stamina < 0) fish.stamina = 0;

  // In the green zone the line is safe; above the rod's strength it frays.
  if (world.tension > rod.strength + 18) {
    world.lineStress = (world.lineStress || 0) + dt;
  } else {
    world.lineStress = 0;
  }
  if (world.lineStress > 0.9) {
    world.message = 'SNAP! The line broke — too much tension!';
    world.messageT = 3;
    world.hooked = null;
    world.phase = 'idle';
    if (sfx) sfx.snap();
    return;
  }
  if (world.distance > 70) {
    world.message = 'It got away — it swam too far out!';
    world.messageT = 3;
    world.hooked = null;
    world.phase = 'idle';
    return;
  }
  if (world.distance <= 0 || fish.stamina <= 0) {
    // Landed! The catch card shows what it was worth.
    const w = fish.weight;
    world.phase = 'catch';
    world.hooked = null;
    world.catchT = 0;
    addSplash(world, world.bobber.x, world.bobber.y, 22);
    addRipple(world, world.bobber.x, world.bobber.y + 4, 60);
    if (sfx) sfx.catchFanfare();
    world.pendingCatch = { species: fish.species, weight: w };
  }
  // Keep zone bounds handy for the renderer.
  world.zoneLo = zoneLo;
  world.zoneHi = zoneHi;
}

/** Reel the bobber back in without a fish (click while waiting). */
export function reelIn(world) {
  if (world.phase !== 'waiting') return;
  world.fish = null;
  world.phase = 'idle';
  world.message = 'Reeled in. Cast again!';
  world.messageT = 2;
}
