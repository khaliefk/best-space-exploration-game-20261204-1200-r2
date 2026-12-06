// The survey loop: a scan pulse that answers, then slow charting up close.
// What a world turns out to be changes the next leg of the route.
import { dist } from './rng.js';
import { BODY_KINDS } from './world.js';

export function pushLog(state, text, kind) {
  state.log.push({ t: state.time, text, kind: kind || 'info' });
  if (state.log.length > 40) state.log.shift();
}

export function startScan(state) {
  if (state.scan.active) return false;
  if (state.fuel < state.mods.scanCost) {
    pushLog(state, 'Not enough fuel to scan.', 'warn');
    return false;
  }
  state.fuel -= state.mods.scanCost;
  state.scan.active = true;
  state.scan.r = 0;
  state.scan.hit = new Set();
  return true;
}

// The pulse expands; every world it touches reports its kind and rough value.
export function updateScan(state, dt) {
  const scan = state.scan;
  if (!scan.active) return;
  scan.r += 620 * dt;
  for (const b of state.world.bodies) {
    if (scan.hit.has(b.id)) continue;
    if (dist(state.ship.x, state.ship.y, b.x, b.y) <= scan.r) {
      scan.hit.add(b.id);
      if (!b.scanned && !b.charted) {
        b.scanned = true;
        pushLog(state, 'Scan: ' + b.name + ', ' + BODY_KINDS[b.kind].label.toLowerCase() + ', worth about ' + b.value + ' data.', 'scan');
        state.pings.push({ x: b.x, y: b.y, t: 0 });
      }
    }
  }
  if (scan.r >= state.mods.scanRange) scan.active = false;
}

export function bodyInChartRange(state, b) {
  return dist(state.ship.x, state.ship.y, b.x, b.y) < b.r + 120;
}

export function nearestChartable(state) {
  let best = null, bestD = Infinity;
  for (const b of state.world.bodies) {
    if (b.charted) continue;
    const d = dist(state.ship.x, state.ship.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = b; }
  }
  return best ? { body: best, d: bestD } : null;
}

// Charting takes a held position near the world. Returns true on completion,
// after banking the discovery into held data and applying its side effect.
export function updateCharting(state, dt, holding) {
  const near = nearestChartable(state);
  state.chartTarget = null;
  if (!near || !bodyInChartRange(state, near.body)) return false;
  state.chartTarget = near.body;
  if (!holding) { near.body.chartProgress = Math.max(0, near.body.chartProgress - dt * 0.4); return false; }
  near.body.chartProgress += dt / 1.25;
  if (near.body.chartProgress < 1) return false;
  finishChart(state, near.body);
  return true;
}

function finishChart(state, b) {
  b.charted = true;
  b.scanned = true;
  b.chartProgress = 1;
  const kind = BODY_KINDS[b.kind];
  const paid = Math.round(b.value * (state.mods.dataBonus || 1));
  state.dataHeld += paid;
  state.chartedCount++;
  state.banner = { title: b.name + ' charted', sub: kind.label + ' - ' + kind.note + ' (+' + paid + ' data)', t: 0 };
  pushLog(state, 'Charted ' + b.name + ' (' + kind.label.toLowerCase() + '): +' + paid + ' data held.', 'find');
  state.bursts.push({ x: b.x, y: b.y, t: 0, hue: b.hue });
  if (b.kind === 'gas') {
    state.fuel = Math.min(state.mods.fuelMax, state.fuel + 26);
    pushLog(state, 'Scooped drive gas at ' + b.name + ': +26 fuel.', 'good');
  } else if (b.kind === 'ice') {
    state.hull = Math.min(state.mods.hullMax, state.hull + 14);
    pushLog(state, 'Coolant ice patched the hull: +14.', 'good');
  } else if (b.kind === 'rocky') {
    state.fuel = Math.min(state.mods.fuelMax, state.fuel + 9);
    pushLog(state, 'Cracked a fuel cell out of the regolith: +9 fuel.', 'good');
  } else if (b.kind === 'ruins') {
    const hidden = state.world.bodies.find(o => o.kind === 'anomaly' && !o.scanned && !o.charted);
    if (hidden) {
      hidden.scanned = true;
      pushLog(state, 'The towers point at ' + hidden.name + '. Marked on your chart.', 'scan');
    }
  } else if (b.kind === 'anomaly') {
    state.hull -= 11;
    const dx = state.ship.x - b.x, dy = state.ship.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ship.vx += (dx / d) * 240;
    state.ship.vy += (dy / d) * 240;
    state.shake = Math.max(state.shake, 0.5);
    pushLog(state, 'The anomaly pushed back. Hull -11, but the data is rich.', 'warn');
  } else if (b.kind === 'depot') {
    const cost = Math.min(40, state.dataHeld);
    state.dataHeld -= cost;
    state.fuel = state.mods.fuelMax;
    pushLog(state, 'Cache buoy traded ' + cost + ' data for a full tank.', 'good');
  }
}
