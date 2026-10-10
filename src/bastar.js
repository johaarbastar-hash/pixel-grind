// Bastar road theme: a village road through sal forest in Bastar
// (Chhattisgarh), same gameplay types as the city, same 16 colours.
//   lowBlock = milestone, tallBlock = haystack, ledge = laterite wall,
//   rail = bamboo railing, gap = pothole, kicker / bigKicker = earth ramp,
//   overhead = boom gate.
// Background layers use the same sizes as the city's, so render.js draws
// either theme the same way. phases: PHASES from sprites.js (sunset to night).

import { createRng } from './rng.js';
import { COL, makeCanvas, fillRects, fromRows } from './pixels.js';

// --- Obstacles ----------------------------------------------------------------

// Indian roadside milestone: saffron cap, white stone.
function buildMilestone() {
  return fromRows(
    ['..oooo..', '.oooooo.', '.wwwwws.', '.wkkkws.', '.wwwwws.', '.wkkwws.', '.wwwwws.', 'bbbbbbbb'],
    { o: COL.orange, w: COL.white, s: COL.steel, k: COL.ink, b: COL.brown },
  );
}

function buildHaystack() {
  return fromRows(
    [
      '.....bb.....',
      '....gggg....',
      '...gggggg...',
      '..ggggcggg..',
      '..gggggggb..',
      '.ggcgggggbg.',
      '.ggggggcggb.',
      '.gggggggggb.',
      'gggcgggggbgb',
      'ggggggggbggb',
      'ggggggcggggb',
      'gbggggggggbb',
      'gggggbgggggb',
      'ggcggggggbgb',
      'gggggggggggb',
      'bbbbbbbbbbbb',
    ],
    { g: COL.gold, b: COL.brown, c: COL.cream },
  );
}

// Red-earth (laterite) ramp; the launch ramp is the same, bigger.
function buildEarthRamp(w, h) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const rng = createRng(w * 31 + h);
  for (let x = 0; x < w; x++) {
    const colH = Math.ceil((h * (x + 1)) / w);
    g.fillStyle = COL.brown;
    g.fillRect(x, h - colH, 1, colH);
    g.fillStyle = COL.orange; // packed riding surface
    g.fillRect(x, h - colH, 1, 1);
    if (colH > 3 && rng.chance(0.35)) g.fillRect(x, h - rng.int(1, colH - 2), 1, 1); // pebbles
  }
  g.fillStyle = COL.ink; // shaded back
  g.fillRect(w - 1, 1, 1, h - 1);
  return c;
}

// Boom gate: red and white bar on two posts (only the bar is solid).
function buildBoomGate(cfg) {
  const { w, h, clearance } = cfg.obstacles.overhead;
  const c = makeCanvas(w, h + clearance);
  const g = c.getContext('2d');
  fillRects(g, [
    [COL.slate, 1, h, 2, clearance], // posts
    [COL.slate, w - 3, h, 2, clearance],
    [COL.white, 0, 0, w, h], // bar
  ]);
  g.fillStyle = COL.rose;
  for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
  fillRects(g, [
    [COL.ink, 0, h - 1, w, 1], // underside shadow
    [COL.ink, 0, 0, 3, h], // counterweight end
  ]);
  return c;
}

// Laterite brick wall with a whitewashed top.
function buildWall(w, h) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  fillRects(g, [
    [COL.brown, 0, 0, w, h], // mortar
    [COL.cream, 0, 0, w, 1], // whitewashed top: the grind edge
    [COL.steel, 0, 1, w, 1],
  ]);
  g.fillStyle = COL.orange;
  for (let y = 2, row = 0; y < h - 1; y += 3, row++) {
    for (let x = row % 2 ? -3 : 0; x < w; x += 7) {
      const x0 = Math.max(0, x);
      const x1 = Math.min(w - 1, x + 6);
      if (x1 > x0) g.fillRect(x0, y, x1 - x0, Math.min(2, h - 1 - y));
    }
  }
  fillRects(g, [
    [COL.ink, 0, h - 1, w, 1], // shadowed base
    [COL.brown, w - 1, 1, 1, h - 1],
  ]);
  return c;
}

// Bamboo railing: a bamboo pole on bamboo posts, a thin bamboo underneath.
function buildBambooRail(w, h) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const posts = [2, w - 4];
  for (let x = 40; x < w - 20; x += 40) posts.push(x);
  for (const x of posts) {
    fillRects(g, [
      [COL.gold, x, 2, 2, h - 3],
      [COL.brown, x + 1, 2, 1, h - 3],
      [COL.brown, x - 1, h - 1, 4, 1], // foot
    ]);
    g.fillStyle = COL.brown; // nodes
    for (let y = 5; y < h - 2; y += 4) g.fillRect(x, y, 2, 1);
  }
  fillRects(g, [
    [COL.brown, 0, 7, w, 1], // lower bamboo
    [COL.cream, 0, 0, w, 1], // pole top: the grind surface
    [COL.gold, 0, 1, w, 1],
  ]);
  g.fillStyle = COL.brown; // nodes along the pole
  for (let x = 6; x < w; x += 12) g.fillRect(x, 1, 1, 1);
  return c;
}

// Pothole: crumbly red-earth rim, muddy water at the bottom.
function buildPothole(w) {
  const c = makeCanvas(w, 10);
  fillRects(c.getContext('2d'), [
    [COL.ink, 0, 0, w, 10],
    [COL.brown, 0, 0, 2, 2], // crumbling edges
    [COL.brown, w - 2, 0, 2, 3],
    [COL.navy, 1, 7, w - 2, 3], // muddy water
    [COL.slate, 3, 7, Math.min(4, w - 6), 1],
  ]);
  return c;
}

// --- Background layers ----------------------------------------------------------

// Far: forested hills (same in every phase except a few village lights after
// dark). Profiles built from whole periods of the tile, so it tiles.
function buildHills(w, h, phase) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const rng = createRng(53);
  const TAU = Math.PI * 2;
  const top = (x) => Math.round(h - 34 - 10 * Math.sin((TAU * 2 * x) / w) - 6 * Math.sin((TAU * 5 * x) / w + 1));
  g.fillStyle = COL.navy;
  for (let x = 0; x < w; x++) g.fillRect(x, top(x), 1, h - top(x));
  // Treeline: little bumps along the ridge.
  for (let x = 0; x < w; x += 3) {
    const r = rng.int(1, 3);
    const y = top(x);
    g.fillRect(x - r, y - r, r * 2 + 1, r);
    g.fillRect(x - r + 1, y - r - 1, r * 2 - 1, 1);
  }
  const lights = Math.round(phase.windows * 60);
  for (let i = 0; i < lights; i++) {
    const x = rng.int(2, w - 3);
    g.fillStyle = rng.chance(0.2) ? COL.cream : COL.gold;
    g.fillRect(x, rng.int(top(x) + 6, h - 3), 1, 1);
  }
  return c;
}

// Mid: sal trees (straight trunks, round crowns) and village huts with tiled
// roofs. Darker phase by phase; hut windows light up after dark.
const LEAF = [COL.navy, COL.navy, COL.ink, COL.ink];
const LEAF_HI = [COL.teal, COL.indigo, COL.navy, COL.navy];
const WALL = [COL.brown, COL.brown, COL.indigo, COL.navy];
const ROOF = [COL.magenta, COL.purple, COL.indigo, COL.navy];

function buildForest(w, h, phase, index) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const rng = createRng(61);
  const disc = (cx, cy, r, col) => {
    g.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.floor(Math.sqrt(r * r - dy * dy));
      g.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
    }
  };
  let x = rng.int(4, 16);
  while (x < w - 30) {
    if (rng.chance(0.3)) {
      // Hut: mud wall, tiled roof, door, a window.
      const hw = rng.int(18, 26);
      const wallH = rng.int(9, 12);
      const top = h - wallH;
      g.fillStyle = WALL[index];
      g.fillRect(x, top, hw, wallH);
      g.fillStyle = ROOF[index];
      for (let r = 0; r < 6; r++) g.fillRect(x + 3 - r, top - 6 + r, hw - 6 + r * 2, 1); // eaves overhang 2 px
      g.fillStyle = COL.ink;
      g.fillRect(x + 3, h - 7, 3, 7); // door
      const lit = rng.next() < phase.windows * 2;
      g.fillStyle = lit ? COL.gold : COL.ink;
      g.fillRect(x + hw - 7, top + 3, 3, 2);
      x += hw + rng.int(6, 16);
    } else {
      // Sal tree: tall straight trunk, a round crown of a few discs.
      const trunkH = rng.int(22, 44);
      const cx = x + 4;
      g.fillStyle = COL.ink;
      g.fillRect(cx, h - trunkH, 2, trunkH);
      const cy = h - trunkH;
      const r = rng.int(5, 8);
      disc(cx - 3, cy + 2, r - 2, LEAF[index]);
      disc(cx + 4, cy + 3, r - 2, LEAF[index]);
      disc(cx + 1, cy - 2, r, LEAF[index]);
      // Lit leaves on the sun side.
      g.fillStyle = LEAF_HI[index];
      for (let i = 0; i < 10; i++) g.fillRect(cx - r + rng.int(0, r), cy - r + rng.int(1, r), 1, 1);
      x += rng.int(10, 22);
    }
  }
  return c;
}

// Near: bamboo fence and electric poles with wires and a street lamp (lit
// from dusk). Drawn from y = groundY - h + 6, like the city props.
function buildVillageProps(w, h, lit) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const base = h - 6;
  // Bamboo fence: dark sticks of uneven height, two bindings.
  for (let x = 0; x < w; x += 3) {
    g.fillStyle = COL.brown;
    const sh = x % 9 === 0 ? 10 : 9;
    g.fillRect(x, base - sh, 1, sh);
  }
  g.fillStyle = COL.ink;
  g.fillRect(0, base - 7, w, 1);
  g.fillRect(0, base - 3, w, 1);
  // Poles every 160 px (the tile is 320), wires sagging between them.
  const poles = [40, 200];
  const armY = base - 44;
  for (const px of poles) {
    for (const dx of [-4, 5]) {
      // Wire to the next pole (wraps round the tile).
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const y = Math.round(armY + 6 * 4 * t * (1 - t));
        g.fillStyle = COL.ink;
        g.fillRect((px + dx + i) % w, y, 1, 1);
      }
    }
  }
  for (const px of poles) {
    fillRects(g, [
      [COL.slate, px, armY, 2, base - armY], // pole
      [COL.slate, px - 4, armY, 11, 1], // cross-arm
      [COL.cream, px - 4, armY - 1, 1, 1], // insulators
      [COL.cream, px + 6, armY - 1, 1, 1],
      [COL.slate, px + 2, armY + 6, 5, 1], // lamp arm
      [lit ? COL.cream : COL.steel, px + 6, armY + 7, 3, 2], // lamp
    ]);
    if (lit) {
      g.fillStyle = COL.gold;
      g.fillRect(px + 5, armY + 9, 5, 1);
      // Light pool on the path, dithered.
      for (let x = px - 6; x < px + 22; x++) {
        for (let y = base; y < h; y++) {
          if ((x + y) & 1) continue;
          g.fillStyle = COL.orange;
          g.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  return c;
}

// Ground: red-earth path (its top row is the riding surface), a grass verge
// and the village road.
function buildVillageStreet() {
  const c = makeCanvas(64, 32);
  const g = c.getContext('2d');
  fillRects(g, [
    [COL.brown, 0, 0, 64, 10], // red-earth path
    [COL.orange, 0, 0, 64, 1], // its top edge
    [COL.teal, 0, 10, 64, 2], // grass verge
    [COL.navy, 0, 12, 64, 20], // road
    [COL.cream, 6, 22, 18, 1], // centre-line dash
  ]);
  const rng = createRng(37);
  g.fillStyle = COL.orange;
  for (let i = 0; i < 14; i++) g.fillRect(rng.int(0, 63), rng.int(2, 9), 1, 1);
  g.fillStyle = COL.ink;
  for (let i = 0; i < 8; i++) g.fillRect(rng.int(0, 63), rng.int(2, 9), 1, 1);
  g.fillStyle = COL.mint; // grass tufts
  for (let i = 0; i < 9; i++) g.fillRect(rng.int(0, 63), 10, 1, 1);
  g.fillStyle = COL.ink;
  for (let i = 0; i < 12; i++) g.fillRect(rng.int(0, 63), rng.int(13, 31), 1, 1);
  return c;
}

// Everything the world layer needs for this theme (see buildWorld in
// sprites.js for the shape).
export function buildBastar(cfg, phases) {
  const o = cfg.obstacles;
  return {
    fixed: {
      lowBlock: buildMilestone(),
      tallBlock: buildHaystack(),
      kicker: buildEarthRamp(o.kicker.w, o.kicker.h),
      bigKicker: buildEarthRamp(o.bigKicker.w, o.bigKicker.h),
      overhead: buildBoomGate(cfg),
    },
    ledge: buildWall,
    rail: buildBambooRail,
    gap: buildPothole,
    skyline: phases.map((p) => buildHills(512, 80, p)),
    mid: phases.map((p, i) => buildForest(448, 56, p, i)),
    props: [buildVillageProps(320, 56, false), buildVillageProps(320, 56, true)],
    street: buildVillageStreet(),
  };
}
