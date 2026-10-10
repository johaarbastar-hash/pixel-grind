// Best possible combo per segment: a beam search over tap / swipe timings that
// keeps the action sequences scoring the biggest single combo without a bail.
// The hype tiers (CONFIG.hype.tiers) should be reachable: compare them with
// the best combos here (a frame-perfect upper bound; people get less).
//   npm run combos                     every segment with a rail, ledge or ramp
//   npm run combos -- --seg kicker-rail --beam 1500
//   npm run combos -- --speeds 100,150,200

import { CONFIG } from '../src/config.js';
import { SEGMENTS } from '../src/segments.js';
import { createRun, cloneRun, stepRun, runPress, runFlip } from '../src/run.js';
import { canPop, gravity, flipRemaining } from '../src/player.js';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : fallback;
};
const cfg = CONFIG;
const dt = 1 / cfg.loop.hz;
const BEAM = Number(arg('beam', 800));
const STEP = 2; // ticks between decisions
const SPEEDS = arg('speeds', '120,180').split(',').map(Number);
const only = arg('seg', null);
const FLIPS = ['flipL', 'flipR', 'flipU', 'flipD'];

// Actions worth trying in this state.
function candidates(run) {
  const p = run.player;
  if (canPop(p)) return [null, 'press', ...FLIPS];
  if (p.ramp) return p.pendingFlip ? [null] : [null, ...FLIPS];
  if (!p.flip || !p.queued) return [null, ...FLIPS];
  return [null];
}

function signature(run) {
  const p = run.player;
  const s = run.tricks;
  return [
    p.y.toFixed(2),
    p.vy.toFixed(2),
    p.onGround,
    p.grinding ? p.grinding.x : -1,
    p.flip,
    p.flipTime.toFixed(3),
    p.queued,
    p.pendingFlip,
    p.coyote > 0,
    p.buffer > 0,
    s.live,
    s.comboPoints,
    s.distinct,
    JSON.stringify(s.counts),
    s.best,
  ].join('|');
}

// Seconds until an airborne skater is back at ground level.
function timeToGround(p) {
  const g = gravity(cfg);
  const c = p.y - cfg.world.groundY; // negative while above the ground
  return (-p.vy + Math.sqrt(Math.max(0, p.vy * p.vy - 2 * g * c))) / g;
}

// Ranking: the best banked combo, or the live combo counting the flips still
// spinning or queued (a kicker launch is worth little until its flips land,
// but mustn't be pruned for it). Flips that can't finish before the ground
// make the state worthless (it's going to bail).
function rank(run) {
  const s = run.tricks;
  const p = run.player;
  const airborne = !p.onGround && !p.grinding;
  if (airborne && flipRemaining(p, cfg) > timeToGround(p) + cfg.timing.lateLandingGrace) return -1;
  const pending = [p.flip, p.queued, p.pendingFlip].filter(Boolean);
  if (!s.live && !pending.length) return s.best;
  let pts = s.live ? s.comboPoints : 0;
  let distinct = s.live ? s.distinct : 0;
  const counts = s.live ? { ...s.counts } : {};
  const f = cfg.score.repeatFactors;
  for (const t of pending) {
    const n = (counts[t] || 0) + 1;
    counts[t] = n;
    pts += cfg.tricks[t].points * f[Math.min(n, f.length) - 1];
    if (n === 1) distinct++;
  }
  return Math.max(s.best, Math.floor(pts * Math.max(1, distinct)));
}

function search(seg, speed) {
  const run = createRun(cfg, 7, { spawn: true });
  run.world.tierOverride = 4;
  run.world.speedOverride = speed;
  run.world.nextSpawnX = cfg.view.maxWidth + 40;
  run.world.forceNext = seg.id;
  run.invincible = false;
  // Ride up to just before the segment.
  const first = () => run.world.obstacles.find((o) => o.seg === seg.id);
  for (let i = 0; i < 600 && !first(); i++) stepRun(run, dt, cfg);
  const start = first().x;
  const segs = run.world.obstacles.filter((o) => o.seg === seg.id);
  const end = Math.max(...segs.map((o) => o.x + o.w));
  run.world.forceNext = null;
  // Nothing after it: only this segment counts.
  run.world.obstacles = run.world.obstacles.filter((o) => o.seg === seg.id);
  run.world.coins = run.world.coins.filter((c) => c.x < end + 60);
  run.world.nextSpawnX = Infinity;
  while (run.world.distance + cfg.world.skaterX + 200 < start) stepRun(run, dt, cfg);

  let beam = [{ run, trace: [] }];
  let best = { value: 0, trace: [] };
  // Until the skater is past the segment and back on the ground.
  for (let step = 0; step < 600 && beam.length; step++) {
    const next = new Map();
    for (const st of beam) {
      for (const a of candidates(st.run)) {
        const r = cloneRun(st.run, cfg);
        if (a === 'press') runPress(r, cfg);
        else if (a) runFlip(r, a, cfg);
        for (let k = 0; k < STEP && !r.down; k++) stepRun(r, dt, cfg);
        if (r.down) continue;
        const key = signature(r);
        if (next.has(key)) continue;
        next.set(key, { run: r, trace: a ? [...st.trace, `${(r.time - run.time).toFixed(2)}s ${a}`] : st.trace });
        if (r.tricks.best > best.value) best = { value: r.tricks.best, trace: next.get(key).trace };
      }
    }
    const all = [...next.values()];
    const done = all.every((s) => s.run.world.distance + cfg.world.skaterX > end + 40 && !s.run.tricks.live);
    if (done) break;
    // Most of the beam by combo; kept regardless: states riding up a kicker,
    // and a fifth for states not in a combo yet (waiting to pop at a better
    // moment).
    for (const s of all) s.rank = rank(s.run);
    all.sort((a, b) => b.rank - a.rank);
    const kept = new Set(all.filter((s) => s.run.player.ramp));
    for (const s of all.filter((x) => !x.run.tricks.live && !x.run.player.ramp).slice(0, Math.floor(BEAM / 5))) kept.add(s);
    for (const s of all) {
      if (kept.size >= BEAM) break;
      kept.add(s);
    }
    beam = [...kept];
  }
  return best;
}

const t0 = Date.now();
const tiers = cfg.hype.tiers;
const tierName = (v) => {
  let n = '-';
  for (const t of tiers) if (v >= t.points) n = t.word;
  return n;
};
const rows = [];
for (const seg of SEGMENTS) {
  if (only ? seg.id !== only : !seg.items.some((it) => ['rail', 'ledge', 'kicker', 'bigKicker'].includes(it.type))) continue;
  const results = SPEEDS.map((v) => search(seg, v));
  rows.push({ seg, results });
  const cells = results.map((r, i) => `${SPEEDS[i]}px/s ${String(r.value).padStart(5)} ${tierName(r.value).padEnd(9)}`);
  console.log(`${seg.id.padEnd(18)} tier ${seg.tier}  ${cells.join('  ')}`);
  if (only) for (const [i, r] of results.entries()) console.log(`  ${SPEEDS[i]} px/s: ${r.trace.join(', ')}`);
}
const top = Math.max(...rows.flatMap((r) => r.results.map((x) => x.value)));
console.log(`\nbest anywhere: ${top} (${tierName(top)})`);
console.log(`tiers: ${tiers.map((t) => `${t.word} ${t.points}`).join(', ')}`);
console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
