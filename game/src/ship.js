// The survey ship: drift physics, fuel burn, gravity slingshots and rock hits.
import { clamp, dist } from './rng.js';
import { HOME, WORLD_W, WORLD_H } from './world.js';

export function createShip() {
  return {
    x: HOME.x + 120, y: HOME.y, vx: 0, vy: 0,
    angle: 0, thrusting: false, boosting: false,
    invuln: 0, docked: false,
  };
}

// input: { tx, ty } thrust direction in -1..1, boost, brake.
// mods: { accel, fuelRate } from upgrades. Returns fuel burned this step.
export function stepShip(ship, input, dt, mods, bodies) {
  let burned = 0;
  const mag = Math.hypot(input.tx, input.ty);
  ship.thrusting = mag > 0.05;
  ship.boosting = ship.thrusting && input.boost;
  if (ship.thrusting) {
    const power = mods.accel * (input.boost ? 1.9 : 1);
    ship.vx += (input.tx / mag) * power * dt;
    ship.vy += (input.ty / mag) * power * dt;
    burned = mods.fuelRate * (input.boost ? 2.6 : 1) * dt;
    ship.angle = Math.atan2(input.ty, input.tx);
  } else if (Math.hypot(ship.vx, ship.vy) > 14) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  // Gas giants bend a passing ship. Riding the bend is free speed.
  for (const b of bodies) {
    if (b.kind !== 'gas') continue;
    const d = dist(ship.x, ship.y, b.x, b.y);
    if (d < b.r * 4.2 && d > b.r * 0.9) {
      const pull = 26000 / (d * d) * 60;
      ship.vx += ((b.x - ship.x) / d) * pull * dt;
      ship.vy += ((b.y - ship.y) / d) * pull * dt;
    }
  }
  const drag = input.brake ? 2.6 : 0.055;
  const keep = Math.max(0, 1 - drag * dt);
  ship.vx *= keep; ship.vy *= keep;
  const speed = Math.hypot(ship.vx, ship.vy);
  const maxSpeed = input.boost ? 430 : 300;
  if (speed > maxSpeed) { ship.vx *= maxSpeed / speed; ship.vy *= maxSpeed / speed; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = clamp(ship.x, 30, WORLD_W - 30);
  ship.y = clamp(ship.y, 30, WORLD_H - 30);
  if (ship.invuln > 0) ship.invuln -= dt;
  return burned;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// One rock hit: bounce off, report the hull damage (0 while invulnerable).
export function collideRocks(ship, rocks) {
  if (ship.invuln > 0) return 0;
  for (const rock of rocks) {
    const d = dist(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.r + 13) {
      const nx = (ship.x - rock.x) / (d || 1), ny = (ship.y - rock.y) / (d || 1);
      ship.x = rock.x + nx * (rock.r + 14);
      ship.y = rock.y + ny * (rock.r + 14);
      ship.vx = nx * 130; ship.vy = ny * 130;
      ship.invuln = 0.9;
      return 7;
    }
  }
  return 0;
}

export function nearHome(ship) {
  return dist(ship.x, ship.y, HOME.x, HOME.y) < HOME.r + 46;
}
