// Obstacle types and hitboxes. Each obstacle is a gameplay type; themes only
// change how it looks (see sprites.js).
//   lowBlock, tallBlock   solid: ollie over, any hit = bail
//   ledge, rail           solid, grindable: land on top to grind, side hit = bail
//   kicker, bigKicker     ramp: riding up it launches you (bigKicker higher, 3 flips)
//   overhead              bar at head height: ride under it; jumping or
//                         grinding into it = bail
//   gap                   hole in the ground: be airborne across it

const SOLID = { lowBlock: true, tallBlock: true, ledge: true, rail: true, overhead: true };
const GRINDABLE = { ledge: true, rail: true };
const RAMP = { kicker: true, bigKicker: true };

// Seconds of air a ramp launches you for (read live, for the tuning panel).
export function rampAirtime(ob, cfg) {
  return ob.type === 'bigKicker' ? cfg.physics.bigKickerAirtime : cfg.physics.kickerAirtime;
}

export function makeObstacle(type, x, cfg, width, seg) {
  const size = cfg.obstacles[type] || {};
  const w = width ?? size.w;
  const h = size.h || 0;
  const y = cfg.world.groundY - h - (size.clearance || 0);
  const inset = cfg.obstacles.hitboxInset;
  return {
    type,
    seg: seg || null, // segment id, for debug and soak logs
    x,
    y,
    w,
    h,
    solid: !!SOLID[type],
    grind: !!GRINDABLE[type],
    ramp: !!RAMP[type],
    // 1 px inside the sprite on the left, right and top; flush with the ground.
    hit: { x: x + inset, y: y + inset, w: w - 2 * inset, h: h - inset },
  };
}

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
