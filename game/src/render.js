// Everything the eye sees: sky and water per time of day, the angler, the
// line, each fish species drawn its own way, and every panel (HUD, log,
// shop, catch card, title, day summary). Buttons are laid out here too, so
// the click map and the picture can never drift apart.
import { WATER, SPOTS, BAITS, RODS, timePhaseOf, spotOf, baitOf, rodOf } from './state.js';
import { logLines, shopItems } from './shop.js';
import { rodTip } from './casting.js';

export const W = 1280;
export const H = 800;

const ANGLER = { x: 300, y: 470 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || '600') + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** One fish, drawn its own way: body, tail, fins, eye, and species marks. */
export function drawFishShape(ctx, species, x, y, scale, angle, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  const L = species.size * 2 * scale;
  const Ht = species.size * scale;
  // Tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.62, -Ht * 0.42);
  ctx.lineTo(-L * 0.62, Ht * 0.42);
  ctx.closePath();
  ctx.fill();
  // Body
  ctx.fillStyle = species.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.5, Ht * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(L * 0.05, Ht * 0.18, L * 0.36, Ht * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.12, -Ht * 0.42);
  ctx.quadraticCurveTo(0, -Ht * 0.85, L * 0.2, -Ht * 0.4);
  ctx.closePath();
  ctx.fill();
  // Species marks
  if (species.id === 'perch') {
    ctx.strokeStyle = 'rgba(40,60,70,0.55)';
    ctx.lineWidth = 3 * scale;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(L * 0.08 * i - 4, -Ht * 0.34);
      ctx.lineTo(L * 0.08 * i - 4, Ht * 0.34);
      ctx.stroke();
    }
  }
  if (species.id === 'koi') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.1, -Ht * 0.16, L * 0.14, Ht * 0.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(L * 0.22, Ht * 0.05, L * 0.1, Ht * 0.14, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (species.id === 'catfish' || species.id === 'bass') {
    ctx.strokeStyle = species.id === 'catfish' ? '#2c313a' : species.fin;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(L * 0.46, -2);
    ctx.quadraticCurveTo(L * 0.62, -Ht * 0.3, L * 0.66, -Ht * 0.1);
    ctx.moveTo(L * 0.46, 2);
    ctx.quadraticCurveTo(L * 0.62, Ht * 0.3, L * 0.66, Ht * 0.1);
    ctx.stroke();
  }
  if (species.id === 'carp') {
    ctx.fillStyle = '#f7e08a';
    ctx.beginPath();
    ctx.ellipse(L * 0.1, -Ht * 0.1, L * 0.2, Ht * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(L * 0.32, -Ht * 0.12, 4.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(L * 0.33, -Ht * 0.12, 2.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, world, phase) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER.top);
  g.addColorStop(0, phase.sky[0]);
  g.addColorStop(0.6, phase.sky[1]);
  g.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER.top);
  // Sun or moon
  const fx = 1020;
  const fy = phase.id === 'night' ? 110 : 120;
  ctx.fillStyle = phase.sun;
  ctx.beginPath();
  ctx.arc(fx, fy, phase.id === 'night' ? 34 : 44, 0, Math.PI * 2);
  ctx.fill();
  if (phase.id === 'night') {
    ctx.fillStyle = 'rgba(180,190,210,0.5)';
    ctx.beginPath(); ctx.arc(fx - 10, fy - 6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(fx + 8, fy + 10, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = phase.sun;
    ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.arc(fx, fy, 66, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Clouds
  ctx.fillStyle = phase.id === 'night' ? 'rgba(200,210,235,0.16)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + world.time * (6 + i * 2)) % 1500) - 120;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 50, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills + trees
  ctx.fillStyle = phase.id === 'night' ? '#1a2b45' : phase.id === 'dusk' ? '#5a3a5e' : '#4a7d5a';
  ctx.beginPath();
  ctx.moveTo(0, WATER.top);
  ctx.quadraticCurveTo(300, WATER.top - 120, 640, WATER.top - 30);
  ctx.quadraticCurveTo(980, WATER.top - 110, W, WATER.top - 40);
  ctx.lineTo(W, WATER.top);
  ctx.closePath();
  ctx.fill();
  // Trees along the far bank
  ctx.fillStyle = phase.id === 'night' ? '#122036' : phase.id === 'dusk' ? '#3f2b4a' : '#356b45';
  for (let i = 0; i < 14; i += 1) {
    const tx = 40 + i * 92;
    const th = 26 + ((i * 37) % 30);
    ctx.beginPath();
    ctx.moveTo(tx, WATER.top - 18);
    ctx.lineTo(tx + 12, WATER.top - 18 - th);
    ctx.lineTo(tx + 24, WATER.top - 18);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, world, phase) {
  const g = ctx.createLinearGradient(0, WATER.top, 0, H);
  g.addColorStop(0, phase.water[0]);
  g.addColorStop(1, phase.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER.top, W, H - WATER.top);
  // Sun/moon glitter on the water
  ctx.fillStyle = phase.id === 'night' ? 'rgba(240,230,200,0.35)' : 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 26; i += 1) {
    const gx = 980 + Math.sin(world.time * 1.3 + i * 2.4) * (30 + i * 6);
    const gy = WATER.top + 12 + i * 12;
    const gw = 26 + (i % 5) * 10;
    ctx.globalAlpha = 0.10 + 0.16 * Math.abs(Math.sin(world.time * 2 + i));
    ctx.fillRect(gx, gy, gw, 2.5);
  }
  ctx.globalAlpha = 1;
  // Animated wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    const wy = WATER.top + 34 + row * 52;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = wy + Math.sin(x * 0.02 + world.time * 1.8 + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Ripples
  for (const r of world.ripples) {
    ctx.strokeStyle = 'rgba(255,255,255,' + r.a.toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Splash droplets
  ctx.fillStyle = 'rgba(230,245,255,0.9)';
  for (const s of world.splash) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBankAndAngler(ctx, world, phase) {
  // Grassy bank on the left where the angler stands
  ctx.fillStyle = phase.id === 'night' ? '#1d3320' : phase.id === 'dusk' ? '#4a5a33' : '#5d8a48';
  ctx.beginPath();
  ctx.moveTo(0, WATER.top - 46);
  ctx.quadraticCurveTo(180, WATER.top - 70, 380, WATER.top - 8);
  ctx.lineTo(380, WATER.top + 4);
  ctx.lineTo(0, WATER.top + 4);
  ctx.closePath();
  ctx.fill();
  // The Old Pier's wooden planks, or the willow at Willow Bank
  if (world.spotId === 'pier') {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(560, WATER.top - 26, 340, 14);
    ctx.fillStyle = '#54371f';
    for (let x = 570; x < 900; x += 34) ctx.fillRect(x, WATER.top - 26, 4, 14);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(600, WATER.top - 12, 10, 60);
    ctx.fillRect(840, WATER.top - 12, 10, 60);
  } else if (world.spotId === 'willow') {
    ctx.strokeStyle = phase.id === 'night' ? '#1c2f1e' : '#3f6b34';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(120, WATER.top - 40);
    ctx.quadraticCurveTo(90, WATER.top - 160, 150, WATER.top - 190);
    ctx.stroke();
    ctx.strokeStyle = phase.id === 'night' ? '#24402a' : '#4d8a3e';
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i += 1) {
      const bx = 130 + i * 14 - 40;
      ctx.beginPath();
      ctx.moveTo(150, WATER.top - 180);
      ctx.quadraticCurveTo(bx, WATER.top - 120, bx - 8, WATER.top - 44);
      ctx.stroke();
    }
  } else {
    // Rocky Point: grey boulders
    ctx.fillStyle = '#7d7f82';
    for (const [rx, ry, rs] of [[60, WATER.top - 30, 34], [150, WATER.top - 22, 26], [220, WATER.top - 34, 40]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, rs, Math.PI, 0);
      ctx.fill();
    }
  }
  // The angler: hat, coat, boots, rod in hand
  const ax = ANGLER.x;
  const ay = ANGLER.y;
  ctx.fillStyle = '#5b4636';
  ctx.beginPath(); ctx.arc(ax, ay - 78, 13, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#8a6b3f';
  ctx.beginPath(); ctx.ellipse(ax, ay - 88, 22, 7, 0, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.fillRect(ax - 11, ay - 102, 22, 16); // hat top
  ctx.fillStyle = '#3f6b4a';
  rr(ctx, ax - 16, ay - 66, 32, 52, 8); ctx.fill(); // coat
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(ax - 14, ay - 16, 12, 18); // boots
  ctx.fillRect(ax + 2, ay - 16, 12, 18);
  // Arm + rod
  const tip = rodTip();
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ax + 8, ay - 52);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax + 2, ay - 50);
  ctx.lineTo(ax + 16, ay - 44);
  ctx.stroke();
}

function drawLineAndBobber(ctx, world) {
  const tip = rodTip();
  const b = world.bobber;
  const inWater = world.phase === 'waiting' || world.phase === 'bite' || world.phase === 'fight' || world.phase === 'catch';
  if (!inWater && world.phase !== 'casting') return;
  const endX = world.phase === 'fight' && world.hooked ? world.hooked.x : b.x;
  const endY = world.phase === 'fight' && world.hooked ? world.hooked.y - 6 : b.y;
  // Line with a gentle sag
  ctx.strokeStyle = 'rgba(240,240,230,0.9)';
  ctx.lineWidth = world.phase === 'fight' ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const midX = (tip.x + endX) / 2;
  const midY = Math.min(tip.y, endY) + Math.abs(endX - tip.x) * 0.06 + 14;
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  if (world.phase === 'fight' && world.hooked) {
    // The fish on the end of the line, thrashing just under the surface
    const f = world.hooked;
    drawFishShape(ctx, f.species, f.x, f.y, 1, Math.sin(world.time * 9) * 0.25, 0.95);
  } else {
    // Bobber, sinking when a fish bites
    const sink = b.sunk * 9;
    ctx.fillStyle = '#e8542f';
    ctx.beginPath();
    ctx.arc(b.x, b.y - sink, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(b.x, b.y - 4 - sink, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(b.x - 1, b.y - 16 - sink, 2, 10);
  }
  // The fish nosing the bobber while waiting: a shadow under the water
  if ((world.phase === 'waiting' || world.phase === 'bite') && world.fish) {
    const f = world.fish;
    const near = Math.hypot(f.x - b.x, f.y - (b.y + 14)) < 90;
    drawFishShape(ctx, f.species, f.x, f.y, 1, f.x < b.x ? 0 : Math.PI, near ? 0.85 : 0.45);
  }
}

function drawButton(ctx, b, hover) {
  ctx.fillStyle = b.disabled ? 'rgba(60,60,70,0.7)' : hover ? 'rgba(255,190,90,0.95)' : 'rgba(30,38,52,0.82)';
  rr(ctx, b.x, b.y, b.w, b.h, 9);
  ctx.fill();
  ctx.strokeStyle = b.accent ? '#ffbe5a' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = b.accent ? 2.5 : 1;
  rr(ctx, b.x, b.y, b.w, b.h, 9);
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 5, b.size || 15, b.disabled ? '#999' : hover ? '#222' : '#fff', 'center', '700');
}

/** Clickable buttons for the current phase. Render draws these; main hit-tests them. */
export function uiButtons(world) {
  const list = [];
  if (world.phase === 'title') {
    SPOTS.forEach((s, i) => {
      list.push({ id: 'spot:' + s.id, x: 250 + i * 270, y: 430, w: 240, h: 110, label: s.name, sub: s.fish, accent: world.spotId === s.id, size: 17 });
    });
    list.push({ id: 'start', x: 540, y: 580, w: 200, h: 56, label: 'START FISHING', accent: true, size: 18 });
  } else if (world.phase === 'summary') {
    list.push({ id: 'nextday', x: 540, y: 590, w: 200, h: 56, label: 'NEXT DAY →', accent: true, size: 18 });
  } else if (world.phase === 'catch') {
    list.push({ id: 'keep', x: 540, y: 600, w: 200, h: 52, label: 'KEEP FISHING', accent: true, size: 17 });
  } else if (world.shopOpen) {
    shopItems(world).forEach((it, i) => {
      list.push({ id: 'buy:' + it.kind + ':' + it.id, x: 830, y: 218 + i * 62, w: 110, h: 34, label: it.owned ? (it.equipped ? 'IN USE' : 'EQUIP') : 'BUY $' + it.price, accent: !it.owned, size: 13, disabled: !it.owned && world.money < it.price });
    });
    list.push({ id: 'closeshop', x: 830, y: 600, w: 110, h: 38, label: 'CLOSE', size: 14 });
  } else if (world.phase === 'idle' || world.phase === 'waiting' || world.phase === 'bite' || world.phase === 'fight' || world.phase === 'casting') {
    list.push({ id: 'shop', x: 1150, y: 56, w: 96, h: 34, label: '🛒 SHOP', size: 14 });
    BAITS.forEach((b, i) => {
      list.push({ id: 'bait:' + b.id, x: 24 + i * 150, y: 742, w: 140, h: 40, label: b.name + (world.baitStock[b.id] === Infinity ? '' : ' ×' + world.baitStock[b.id]), accent: world.baitId === b.id, size: 13, disabled: !world.ownedBaits.includes(b.id) });
    });
    list.push({ id: 'spotbtn', x: 490, y: 742, w: 130, h: 40, label: '📍 ' + spotOf(world).name, size: 13 });
  }
  return list;
}

function drawHud(ctx, world, phase) {
  // Top bar
  ctx.fillStyle = 'rgba(16,22,34,0.85)';
  ctx.fillRect(0, 0, W, 46);
  const frac = Math.min(1, world.elapsed / 150);
  text(ctx, 'DAY ' + world.day, 20, 30, 18, '#ffd76a', 'left', '800');
  text(ctx, phase.label + '  ·  ' + Math.max(0, Math.ceil(150 - world.elapsed)) + 's left', 120, 30, 15, '#fff');
  // Day progress arc
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 330, 16, 180, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  rr(ctx, 330, 16, 180 * frac, 12, 6); ctx.fill();
  text(ctx, '💰 $' + world.money, 560, 30, 17, '#8dff9a', 'left', '800');
  text(ctx, '🎣 Catches: ' + world.catches, 700, 30, 17, '#fff', 'left', '800');
  text(ctx, "Today's value: $" + world.todayValue, 880, 30, 17, '#ffbe5a', 'left', '800');
  text(ctx, world.muted ? '🔇 M' : '🔊 M', 1215, 30, 14, '#cdd6e4');
  // Daily log panel (right): what today was worth, catch by catch
  ctx.fillStyle = 'rgba(16,22,34,0.78)';
  rr(ctx, 1006, 100, 254, 72 + logLines(world).length * 22, 10);
  ctx.fill();
  text(ctx, "TODAY'S LOG  ·  $" + world.todayValue, 1020, 124, 14, '#ffbe5a', 'left', '800');
  logLines(world).forEach((line, i) => {
    text(ctx, line, 1020, 148 + i * 22, 12.5, '#e8eef5', 'left', '500');
  });
  text(ctx, 'Best today: ' + (world.bestCatch ? world.bestCatch.name + ' $' + world.bestCatch.value : '—'), 1020, 148 + logLines(world).length * 22 + 8, 12.5, '#9fb4cc');
}

function drawBottomBar(ctx, world) {
  ctx.fillStyle = 'rgba(16,22,34,0.78)';
  ctx.fillRect(0, 730, W, 70);
  const rod = rodOf(world);
  text(ctx, 'Rod: ' + rod.name + '  ·  Bait: ' + baitOf(world).name, 660, 768, 14, '#cdd6e4');
  const hint = world.phase === 'idle' ? 'Hold SPACE / click to charge a cast — release to throw!'
    : world.phase === 'casting' ? 'Release to cast!'
    : world.phase === 'waiting' ? 'Wait for a bite… click to reel in early.'
    : world.phase === 'bite' ? 'BITE! Click / SPACE now to hook it!'
    : world.phase === 'fight' ? 'Hold to reel, release to ease off — keep tension in the GREEN!'
    : world.phase === 'catch' ? 'A catch! See what it is worth.'
    : '';
  text(ctx, hint, 660, 788, 13, '#ffd76a', 'left', '600');
}

function drawPowerMeter(ctx, world) {
  const x = 480, y = 660, w = 320, h = 22;
  ctx.fillStyle = 'rgba(16,22,34,0.85)';
  rr(ctx, x - 8, y - 26, w + 16, h + 36, 10); ctx.fill();
  text(ctx, 'CAST POWER', x + w / 2, y - 6, 13, '#fff', 'center', '800');
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#7ddc7d'); g.addColorStop(0.6, '#ffd76a'); g.addColorStop(1, '#e8542f');
  ctx.fillStyle = '#222';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = g;
  rr(ctx, x, y, (w * world.castPower) / 100, h, 6); ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.72, y - 4); ctx.lineTo(x + w * 0.72, y + h + 4); ctx.stroke();
}

function drawTension(ctx, world) {
  const x = 440, y = 96, w = 400, h = 24;
  const fish = world.hooked;
  ctx.fillStyle = 'rgba(16,22,34,0.88)';
  rr(ctx, x - 14, y - 46, w + 28, h + 90, 12); ctx.fill();
  text(ctx, '🎣 ' + (fish ? fish.species.name : 'Fish') + '  ·  ' + Math.max(0, world.distance).toFixed(0) + 'm out  ·  stamina ' + Math.max(0, Math.round(fish ? fish.stamina : 0)), x + w / 2, y - 26, 14, '#fff', 'center', '700');
  // Green safe zone, red danger at the top
  const lo = world.zoneLo == null ? 35 : world.zoneLo;
  const hi = world.zoneHi == null ? 65 : world.zoneHi;
  ctx.fillStyle = '#c0392b';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = '#f39c12';
  ctx.fillRect(x + (w * hi) / 100, y, (w * (100 - hi)) / 100, h);
  ctx.fillStyle = '#37b24d';
  ctx.fillRect(x + (w * lo) / 100, y, (w * (hi - lo)) / 100, h);
  // Tension needle
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  const nx = x + (w * world.tension) / 100;
  ctx.beginPath();
  ctx.moveTo(nx, y - 6); ctx.lineTo(nx - 7, y - 16); ctx.lineTo(nx + 7, y - 16);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  text(ctx, world.reeling ? 'REELING…' : 'EASE OFF — let it run', x + w / 2, y + h + 20, 13, world.reeling ? '#8dff9a' : '#ffd76a', 'center', '700');
}

function drawShop(ctx, world) {
  ctx.fillStyle = 'rgba(8,12,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1d2735';
  rr(ctx, 300, 150, 680, 490, 14); ctx.fill();
  ctx.strokeStyle = '#ffbe5a'; ctx.lineWidth = 2;
  rr(ctx, 300, 150, 680, 490, 14); ctx.stroke();
  text(ctx, 'TACKLE SHOP', 640, 196, 26, '#ffbe5a', 'center', '800');
  text(ctx, 'Your money: $' + world.money + '  —  better bait finds rarer fish.', 640, 222, 14, '#cdd6e4', 'center');
  shopItems(world).forEach((it, i) => {
    const y = 238 + i * 62;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)';
    ctx.fillRect(320, y, 500, 52);
    text(ctx, it.name + (it.equipped ? '  ★ in use' : ''), 336, y + 22, 16, '#fff', 'left', '700');
    text(ctx, it.desc + '   ·   stock ' + it.stock, 336, y + 42, 12.5, '#9fb4cc');
  });
}

function drawCatchCard(ctx, world) {
  const c = world.lastCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(8,12,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1d2735';
  rr(ctx, 420, 180, 440, 380, 16); ctx.fill();
  ctx.strokeStyle = '#ffbe5a'; ctx.lineWidth = 2.5;
  rr(ctx, 420, 180, 440, 380, 16); ctx.stroke();
  text(ctx, 'CAUGHT!', 640, 226, 30, '#ffd76a', 'center', '800');
  drawFishShape(ctx, c.species, 640, 320, 1.6, 0, 1);
  text(ctx, c.species.name, 640, 420, 24, '#fff', 'center', '800');
  text(ctx, c.weight.toFixed(1) + ' kg  ·  worth $' + c.value, 640, 452, 18, '#8dff9a', 'center', '700');
  text(ctx, c.species.desc, 640, 480, 13.5, '#cdd6e4', 'center');
  text(ctx, 'Catches today: ' + world.catches + '   ·   Today\'s value: $' + world.todayValue, 640, 516, 14, '#ffbe5a', 'center', '700');
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,16,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'EMBERLIGHT FISHING', 640, 150, 58, '#ffd76a', 'center', '800');
  text(ctx, 'A quiet lake, four times of day, and one very big fish.', 640, 188, 19, '#fff', 'center', '500');
  text(ctx, 'Pick your spot, cast, watch the bobber — and when it sinks, hook it!', 640, 216, 15, '#cdd6e4', 'center');
  text(ctx, 'HOW TO PLAY', 640, 268, 15, '#ffbe5a', 'center', '800');
  text(ctx, 'Hold SPACE or click to charge a cast, release to throw.  When the bobber sinks, click to hook.', 640, 294, 14, '#e8eef5', 'center');
  text(ctx, 'In a fight, HOLD to reel and RELEASE to ease off. Keep the needle in the GREEN zone.', 640, 316, 14, '#e8eef5', 'center');
  text(ctx, 'Fish change with the spot, bait and time of day. Sell the day\'s catch in the shop (S).', 640, 338, 14, '#e8eef5', 'center');
  text(ctx, 'CHOOSE YOUR SPOT', 640, 400, 16, '#ffbe5a', 'center', '800');
  SPOTS.forEach((s, i) => {
    const x = 250 + i * 270;
    ctx.fillStyle = world.spotId === s.id ? 'rgba(255,190,90,0.25)' : 'rgba(16,22,34,0.8)';
    rr(ctx, x, 430, 240, 110, 12); ctx.fill();
    ctx.strokeStyle = world.spotId === s.id ? '#ffbe5a' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = world.spotId === s.id ? 2.5 : 1;
    rr(ctx, x, 430, 240, 110, 12); ctx.stroke();
    text(ctx, s.name, x + 120, 462, 17, '#fff', 'center', '800');
    text(ctx, s.depth + ' water', x + 120, 488, 13, '#ffd76a', 'center');
    text(ctx, s.fish, x + 120, 512, 12, '#cdd6e4', 'center');
  });
  text(ctx, 'Day length 2½ minutes · 6 species · 3 baits · 3 rods', 640, 668, 13, '#9fb4cc', 'center');
  text(ctx, 'Press SPACE or click START  ·  M mute  ·  S shop', 640, 692, 13, '#9fb4cc', 'center');
}

function drawSummary(ctx, world) {
  ctx.fillStyle = 'rgba(10,16,28,0.7)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1d2735';
  rr(ctx, 400, 160, 480, 400, 16); ctx.fill();
  ctx.strokeStyle = '#ffbe5a'; ctx.lineWidth = 2.5;
  rr(ctx, 400, 160, 480, 400, 16); ctx.stroke();
  text(ctx, 'DAY ' + world.day + ' — SUNSET', 640, 214, 30, '#ffd76a', 'center', '800');
  text(ctx, 'The lake goes quiet. Time to count the day.', 640, 244, 15, '#cdd6e4', 'center');
  text(ctx, 'Fish caught: ' + world.catches, 640, 300, 20, '#fff', 'center', '700');
  text(ctx, "Today's value: $" + world.todayValue, 640, 336, 20, '#8dff9a', 'center', '700');
  text(ctx, 'Best catch: ' + (world.bestCatch ? world.bestCatch.name + ' (' + world.bestCatch.weight.toFixed(1) + 'kg, $' + world.bestCatch.value + ')' : '—'), 640, 372, 16, '#fff', 'center');
  text(ctx, 'Wallet now: $' + world.money, 640, 408, 16, '#fff', 'center');
  text(ctx, 'Total catches so far: ' + world.totalCatches, 640, 438, 15, '#9fb4cc', 'center');
  text(ctx, world.todayValue >= 30 ? 'A fine day on the water!' : world.todayValue >= 10 ? 'A decent day — the big ones are still out there.' : 'Slow day. Try dusk, better bait, or the Old Pier.', 640, 478, 14, '#ffbe5a', 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;
  function draw(world) {
    const phase = timePhaseOf(world.elapsed);
    ctx.clearRect(0, 0, W, H);
    drawSky(ctx, world, phase);
    drawWater(ctx, world, phase);
    drawBankAndAngler(ctx, world, phase);
    // Free-swimming fish silhouettes in the lake for life
    if (world.phase !== 'title') {
      for (let i = 0; i < 3; i += 1) {
        const fx = 620 + ((i * 260 + world.time * (10 + i * 5)) % 560);
        const fy = WATER.top + 90 + i * 70 + Math.sin(world.time * 1.4 + i * 2) * 12;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#16324a';
        ctx.beginPath();
        ctx.ellipse(fx, fy, 26, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(fx - 24, fy);
        ctx.lineTo(fx - 38, fy - 8);
        ctx.lineTo(fx - 38, fy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    drawLineAndBobber(ctx, world);
    // Bite flash
    if (world.phase === 'bite') {
      const pulse = 1 + 0.12 * Math.sin(world.time * 16);
      ctx.save();
      ctx.translate(world.bobber.x, world.bobber.y - 64);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffdf3d';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c0392b';
      text(ctx, '!', 0, 10, 34, '#c0392b', 'center', '900');
      ctx.restore();
      text(ctx, 'BITE! CLICK NOW!', 640, 130, 30, '#ffdf3d', 'center', '900');
    }
    if (world.phase !== 'title') {
      drawHud(ctx, world, phase);
      drawBottomBar(ctx, world);
    }
    if (world.phase === 'casting') drawPowerMeter(ctx, world);
    if (world.phase === 'fight') drawTension(ctx, world);
    // Message toast
    if (world.messageT > 0 && world.message) {
      ctx.fillStyle = 'rgba(16,22,34,0.85)';
      const mw = ctx.measureText(world.message).width + 36;
      rr(ctx, 640 - mw / 2, 60, mw, 34, 9);
      ctx.fill();
      text(ctx, world.message, 640, 83, 15, '#ffd76a', 'center', '700');
    }
    // Overlays first, so their buttons paint crisp on top.
    if (world.shopOpen) drawShop(ctx, world);
    if (world.phase === 'catch') drawCatchCard(ctx, world);
    if (world.phase === 'title') drawTitle(ctx, world);
    if (world.phase === 'summary') drawSummary(ctx, world);
    // Buttons (drawn last, on top)
    for (const b of uiButtons(world)) {
      if (b.id.startsWith('spot:')) continue; // spot cards drawn by the title screen
      drawButton(ctx, b, false);
      if (b.sub) text(ctx, b.sub, b.x + b.w / 2, b.y + b.h + 16, 11, '#cdd6e4', 'center');
    }
    if (world.paused && world.phase !== 'title') {
      ctx.fillStyle = 'rgba(8,12,20,0.6)';
      ctx.fillRect(0, 0, W, H);
      text(ctx, 'PAUSED', 640, 380, 44, '#fff', 'center', '800');
      text(ctx, 'Press P or Esc to keep fishing', 640, 420, 16, '#cdd6e4', 'center');
    }
  }
  return { draw };
}
