// The fish of Emberlight Lake: every species has its own look, habits and price.
// `active` lists the times of day it bites; `spots` the places it lives; `pull`
// shapes how it fights (0 = lazy, 1 = wild). Weight is drawn per catch.
export const SPECIES = [
  {
    id: 'bluegill', name: 'Sunny Bluegill', value: 3, minW: 0.2, maxW: 0.6,
    color: '#e8a13c', belly: '#f6d488', fin: '#c47f1e', size: 26,
    active: ['morning', 'noon'], spots: ['willow', 'rocky', 'pier'],
    pull: 0.25, stamina: 26, desc: 'A cheerful little sunfish. Easy to land.',
  },
  {
    id: 'perch', name: 'Silver Perch', value: 5, minW: 0.4, maxW: 1.1,
    color: '#b9c4cc', belly: '#eef3f5', fin: '#7d8b96', size: 34,
    active: ['morning', 'noon', 'dusk'], spots: ['willow', 'rocky', 'pier'],
    pull: 0.4, stamina: 38, desc: 'Striped and quick, it darts sideways.',
  },
  {
    id: 'carp', name: 'Golden Carp', value: 9, minW: 1.2, maxW: 3.4,
    color: '#d9a521', belly: '#f2d06b', fin: '#a87c10', size: 48,
    active: ['noon', 'dusk'], spots: ['rocky', 'pier'],
    pull: 0.55, stamina: 55, desc: 'Slow, heavy, stubborn. A proper fight.',
  },
  {
    id: 'catfish', name: 'Moon Catfish', value: 15, minW: 2.0, maxW: 5.5,
    color: '#5b6470', belly: '#c9cfd6', fin: '#3d434d', size: 62,
    active: ['dusk', 'night'], spots: ['rocky', 'pier'],
    pull: 0.65, stamina: 72, desc: 'Comes out after dark. Whiskers and all.',
  },
  {
    id: 'koi', name: 'Ember Koi', value: 25, minW: 1.5, maxW: 3.0,
    color: '#e8542f', belly: '#ffd9c2', fin: '#ffffff', size: 52,
    active: ['dusk'], spots: ['willow', 'pier'],
    pull: 0.8, stamina: 80, desc: 'Rare. Only at dusk, only on the best bait.',
    rare: true,
  },
  {
    id: 'bass', name: 'Old King Bass', value: 40, minW: 3.5, maxW: 7.0,
    color: '#3f6b3a', belly: '#d8e6c0', fin: '#2c4d29', size: 74,
    active: ['morning', 'dusk', 'night'], spots: ['pier'],
    pull: 0.95, stamina: 110, desc: 'The lake legend. Lives under the Old Pier.',
    rare: true,
  },
];

/** Pick a species that could bite here, now, on this bait. Rarer fish need better bait. */
export function pickSpecies(rng, spotId, timeOfDay, baitId) {
  const baitBoost = baitId === 'glow' ? 2.2 : baitId === 'worm' ? 1.4 : 1;
  const pool = [];
  for (const s of SPECIES) {
    if (!s.spots.includes(spotId) || !s.active.includes(timeOfDay)) continue;
    let weight = s.rare ? 0.35 * baitBoost : 1;
    if (s.rare && baitId === 'bread') weight *= 0.25;
    pool.push([s, weight]);
  }
  if (pool.length === 0) return SPECIES[0];
  let total = 0;
  for (const [, w] of pool) total += w;
  let roll = rng.next() * total;
  for (const [s, w] of pool) {
    roll -= w;
    if (roll <= 0) return s;
  }
  return pool[pool.length - 1][0];
}

/** A live fish instance: position, swim target, fight rhythm. */
export function spawnFish(rng, species, bobber, water) {
  const dir = rng.next() < 0.5 ? -1 : 1;
  return {
    species,
    weight: species.minW + rng.next() * (species.maxW - species.minW),
    x: bobber.x + dir * rng.range(220, 420),
    y: water.top + rng.range(70, water.depth - 60),
    tx: bobber.x, ty: bobber.y + 14,
    speed: 26 + species.pull * 60,
    wiggle: rng.next() * Math.PI * 2,
    // Fight rhythm: the fish surges in bursts; `surge` is 0..1 right now.
    surge: 0, surgeT: rng.range(0.4, 1.4), stamina: species.stamina,
    caught: false, escaped: false,
  };
}

/** Swim toward the bobber while waiting; surge in bursts while fighting. */
export function updateFish(fish, dt, phase, bobber, rng) {
  fish.wiggle += dt * 6;
  if (phase === 'waiting' || phase === 'bite') {
    const dx = fish.tx - fish.x;
    const dy = fish.ty - fish.y;
    const d = Math.hypot(dx, dy) || 1;
    const step = Math.min(d, fish.speed * dt);
    fish.x += (dx / d) * step;
    fish.y += (dy / d) * step + Math.sin(fish.wiggle) * 8 * dt;
  } else if (phase === 'fight') {
    fish.surgeT -= dt;
    if (fish.surgeT <= 0) {
      fish.surge = rng.next() < 0.55 ? rng.range(0.5, 1) : rng.range(0, 0.25);
      fish.surgeT = rng.range(0.5, 1.6);
    }
    // The hooked fish thrashes side to side under the bobber.
    fish.x = bobber.x + Math.sin(fish.wiggle * 1.7) * (18 + fish.species.pull * 46);
    fish.y = bobber.y + 26 + Math.sin(fish.wiggle * 0.9) * 10;
  }
}
