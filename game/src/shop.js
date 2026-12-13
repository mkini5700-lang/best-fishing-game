// The tackle shop and the daily catch log. Money earned from fish buys
// better bait and rods; the log shows what today was worth, catch by catch.
import { BAITS, RODS } from './state.js';

/** Everything the shop sells, with what the angler already owns. */
export function shopItems(world) {
  const items = [];
  for (const b of BAITS) {
    items.push({
      kind: 'bait', id: b.id, name: b.name, price: b.price, desc: b.desc,
      owned: world.ownedBaits.includes(b.id),
      stock: world.baitStock[b.id] === Infinity ? '∞' : String(world.baitStock[b.id]),
      equipped: world.baitId === b.id,
    });
  }
  for (const r of RODS) {
    items.push({
      kind: 'rod', id: r.id, name: r.name, price: r.price, desc: r.desc,
      owned: world.ownedRods.includes(r.id),
      stock: '—',
      equipped: world.rodId === r.id,
    });
  }
  return items;
}

/** Buy (or equip) an item. Returns a message for the player. */
export function buyItem(world, kind, id, sfx) {
  if (kind === 'bait') {
    const bait = BAITS.find((b) => b.id === id);
    if (!bait) return 'No such bait.';
    if (!world.ownedBaits.includes(id)) {
      if (world.money < bait.price) return 'Not enough money for ' + bait.name + '.';
      world.money -= bait.price;
      world.ownedBaits.push(id);
      world.baitStock[id] = (world.baitStock[id] || 0) + (id === 'worm' ? 3 : id === 'glow' ? 2 : 0);
      if (sfx) sfx.coin();
      return 'Bought ' + bait.name + '!';
    }
    world.baitId = id;
    if (sfx) sfx.click();
    return bait.name + ' rigged up.';
  }
  const rod = RODS.find((r) => r.id === id);
  if (!rod) return 'No such rod.';
  if (!world.ownedRods.includes(id)) {
    if (world.money < rod.price) return 'Not enough money for ' + rod.name + '.';
    world.money -= rod.price;
    world.ownedRods.push(id);
    if (sfx) sfx.coin();
    return 'Bought ' + rod.name + '!';
  }
  world.rodId = id;
  if (sfx) sfx.click();
  return rod.name + ' in hand.';
}

/** One line per catch for the daily log panel. */
export function logLines(world) {
  if (world.log.length === 0) return ['No fish yet today — cast a line!'];
  return world.log.map((e) => `${e.name} · ${e.weight.toFixed(1)}kg · $${e.value} · ${e.time}`);
}
