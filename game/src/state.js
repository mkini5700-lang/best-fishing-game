// The world state: one day on the lake, the angler's money, gear and log.
// Phases: title -> idle (line in hand) -> casting -> waiting -> bite -> fight
//        -> catch (card) -> idle ... -> summary (day over) -> next day.
import { createRandom } from './random.js';

export const STEP = 1 / 60;
export const DAY_SECONDS = 150;
export const WATER = { top: 470, depth: 330, left: 0, right: 1280 };

export const SPOTS = [
  { id: 'willow', name: 'Willow Bank', desc: 'Calm shallows. Bluegill and perch love it here.', depth: 'Shallow', fish: 'Bluegill · Perch · Koi at dusk' },
  { id: 'rocky', name: 'Rocky Point', desc: 'Deep water off the rocks. Carp and catfish patrol.', depth: 'Deep', fish: 'Perch · Carp · Catfish at night' },
  { id: 'pier', name: 'Old Pier', desc: 'The old wooden pier. Something big lives underneath.', depth: 'Very deep', fish: 'Carp · Catfish · King Bass' },
];

export const BAITS = [
  { id: 'bread', name: 'Bread Crumb', price: 0, desc: 'Free. Small fish nibble it happily.', bite: 1.0 },
  { id: 'worm', name: 'Wriggly Worm', price: 5, desc: 'Juicy. Bites come faster, bigger fish notice.', bite: 1.6 },
  { id: 'glow', name: 'Glow Lure', price: 12, desc: 'Glows at dusk and night. Rare fish cannot resist.', bite: 2.2 },
];

export const RODS = [
  { id: 'twig', name: 'Twig Rod', price: 0, desc: 'A stick and some string. It works.', zone: 0.30, reel: 1.0, strength: 55 },
  { id: 'bamboo', name: 'Bamboo Rod', price: 25, desc: 'Springy bamboo. Wider safe zone, faster reel.', zone: 0.44, reel: 1.35, strength: 72 },
  { id: 'ember', name: 'Ember Rod', price: 60, desc: 'Copper and emberwood. Forgiving line, strong pull.', zone: 0.58, reel: 1.7, strength: 90 },
];

// Morning 0-25%, noon 25-50%, dusk 50-75%, night 75-100% of the day.
export const TIME_PHASES = [
  { id: 'morning', label: 'Morning', sky: ['#aee3f5', '#ffe9b8', '#7ec8e3'], sun: '#ffd76a', water: ['#4fa8c9', '#2b6f92'], glow: 0.25 },
  { id: 'noon', label: 'Noon', sky: ['#7ecbf2', '#cfeeff', '#5fb2e0'], sun: '#fff3a0', water: ['#3f9ec7', '#22698c'], glow: 0.15 },
  { id: 'dusk', label: 'Dusk', sky: ['#f7a35c', '#e86a7a', '#7a5a9e'], sun: '#ff9d45', water: ['#c96a5e', '#5e3a6e'], glow: 0.8 },
  { id: 'night', label: 'Night', sky: ['#1b2340', '#2c3a63', '#0e1428'], sun: '#f2ead0', water: ['#274b6d', '#12283f'], glow: 1.0 },
];

export function timePhaseOf(elapsed) {
  const f = Math.min(0.999, Math.max(0, elapsed / DAY_SECONDS));
  return TIME_PHASES[Math.floor(f * 4)];
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    rng,
    day: 1,
    money: 10,          // wallet: spend it in the shop, earn it from fish
    phase: 'title',
    elapsed: 0,         // seconds into the current day
    spotId: 'willow',
    baitId: 'bread',
    rodId: 'twig',
    ownedBaits: ['bread'],
    ownedRods: ['twig'],
    baitStock: { bread: Infinity, worm: 3, glow: 1 },
    catches: 0,         // catches today (the counted counter)
    totalCatches: 0,
    todayValue: 0,      // $ value of today's catch, shown in the log
    bestCatch: null,
    log: [],            // {name, weight, value, time} newest first
    castPower: 0,
    charging: false,
    bobber: { x: 640, y: WATER.top + 6, sunk: 0 },
    fish: null,         // the fish nosing the bobber
    hooked: null,       // the fish on the line during a fight
    tension: 0,         // 0..100, keep it in the green zone while fighting
    distance: 0,        // metres of line out during a fight
    reeling: false,
    biteTimer: 0,
    biteWindow: 0,      // seconds left to hook after the bite
    lastCatch: null,    // {species, weight, value} for the catch card
    message: '',
    messageT: 0,
    ripples: [],        // {x, y, r, max, a}
    splash: [],         // {x, y, vx, vy, life}
    paused: false,
    muted: false,
    shopOpen: false,
    selectedSpot: 0,
    time: 0,            // global animation clock
  };
  return world;
}

export function spotOf(world) { return SPOTS.find((s) => s.id === world.spotId); }
export function baitOf(world) { return BAITS.find((b) => b.id === world.baitId); }
export function rodOf(world) { return RODS.find((r) => r.id === world.rodId); }

export function startDay(world) {
  world.phase = 'idle';
  world.elapsed = 0;
  world.catches = 0;
  world.todayValue = 0;
  world.bestCatch = null;
  world.log = [];
  world.fish = null;
  world.hooked = null;
  world.tension = 0;
  world.shopOpen = false;
  world.lastCatch = null;
  world.message = 'Day ' + world.day + ' — pick a bait, cast, and catch!';
  world.messageT = 4;
}

export function addCatch(world, species, weight) {
  const value = Math.max(1, Math.round(species.value * (0.7 + (weight / species.maxW) * 0.8)));
  world.money += value;
  world.catches += 1;
  world.totalCatches += 1;
  world.todayValue += value;
  const entry = { name: species.name, weight, value, time: timePhaseOf(world.elapsed).label };
  world.log.unshift(entry);
  if (world.log.length > 8) world.log.length = 8;
  if (!world.bestCatch || value > world.bestCatch.value) world.bestCatch = entry;
  world.lastCatch = { species, weight, value };
  return entry;
}

export function endDay(world) {
  world.phase = 'summary';
  world.fish = null;
  world.hooked = null;
}
