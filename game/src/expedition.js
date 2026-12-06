// One expedition: resources, the storm clock, docking, upgrades and the end.
import { generateWorld, makeStorm, stormTimeLeft, HOME } from './world.js';
import { createShip, stepShip, collideRocks, nearHome, shipSpeed } from './ship.js';
import { pushLog, updateScan, updateCharting } from './scan.js';
import { makeRng, pick, dist } from './rng.js';

export const UPGRADES = [
  { id: 'tank',   name: 'Extended Tank',  text: '+45 max fuel, tank refilled', apply: s => { s.mods.fuelMax += 45; s.fuel = s.mods.fuelMax; } },
  { id: 'scoop',  name: 'Ion Scoop',      text: 'Thrust burns 25% less fuel', apply: s => { s.mods.fuelRate *= 0.75; } },
  { id: 'scan',   name: 'Long Scanner',   text: '+140 scan range, cheaper pulses', apply: s => { s.mods.scanRange += 140; s.mods.scanCost = Math.max(1, s.mods.scanCost - 1); } },
  { id: 'plate',  name: 'Hull Plating',   text: '+30 max hull, fully repaired', apply: s => { s.mods.hullMax += 30; s.hull = s.mods.hullMax; } },
  { id: 'fins',   name: 'Drift Fins',     text: 'Stronger thrust and brakes', apply: s => { s.mods.accel *= 1.3; } },
  { id: 'vault',  name: 'Data Vault',     text: 'Charting pays 20% more data', apply: s => { s.mods.dataBonus *= 1.2; } },
];

export function createExpedition(seed, expedition) {
  const world = generateWorld(seed, expedition);
  const state = {
    mode: 'title',
    seed, expedition,
    world,
    ship: createShip(),
    storm: makeStorm(expedition),
    mods: { accel: 210, fuelRate: 3.4, fuelMax: 100, hullMax: 100, scanRange: 360, scanCost: 3, dataBonus: 1 },
    fuel: 100, hull: 100,
    dataHeld: 0, dataBanked: 0,
    target: 900 + expedition * 350,
    chartedCount: 0,
    time: 0,
    log: [],
    scan: { active: false, r: 0, hit: new Set() },
    pings: [], bursts: [], particles: [],
    waypoint: null,
    banner: null,
    chartTarget: null,
    dockChoices: null,
    shake: 0,
    endReason: '',
    tripBanked: 0,
  };
  pushLog(state, 'Expedition ' + expedition + ' begins. Bank ' + state.target + ' data before the storm.', 'info');
  pushLog(state, 'Fourteen worlds east of home. The far ones pay best.', 'info');
  return state;
}

export function startPlay(state) {
  state.mode = 'play';
}

export function updateExpedition(state, input, dt) {
  if (state.mode !== 'play') return;
  state.time += dt;
  state.storm.elapsed += dt;
  state.storm.frontX -= state.storm.speed * dt;
  if (state.shake > 0) state.shake -= dt;
  if (state.banner) { state.banner.t += dt; if (state.banner.t > 3.4) state.banner = null; }

  const burned = stepShip(state.ship, input, dt, state.mods, state.world.bodies);
  state.fuel -= burned;
  spawnThrust(state, dt);

  const hit = collideRocks(state.ship, state.world.rocks);
  if (hit > 0) {
    state.hull -= hit;
    state.shake = Math.max(state.shake, 0.35);
    pushLog(state, 'Rock strike. Hull -' + hit + '.', 'warn');
  }
  for (const rock of state.world.rocks) {
    rock.x += rock.vx * dt; rock.y += rock.vy * dt; rock.angle += rock.spin * dt;
    if (rock.x < 20 || rock.x > 4580) rock.vx *= -1;
    if (rock.y < 20 || rock.y > 2780) rock.vy *= -1;
  }
  updateScan(state, dt);
  updateCharting(state, dt, input.chart);
  if (state.ship.x > state.storm.frontX) {
    state.hull -= 9 * dt;
    if (!state.stormWarned || state.time - state.stormWarned > 6) {
      state.stormWarned = state.time;
      pushLog(state, 'Inside the ion storm. Hull is coming apart.', 'warn');
    }
  }
  updateParticles(state, dt);
  checkEnd(state);
}

function spawnThrust(state, dt) {
  if (!state.ship.thrusting) return;
  const ship = state.ship;
  for (let i = 0; i < 2; i++) {
    state.particles.push({
      x: ship.x - Math.cos(ship.angle) * 14, y: ship.y - Math.sin(ship.angle) * 14,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      t: 0, life: 0.5, hue: ship.boosting ? 28 : 199,
    });
  }
  if (state.particles.length > 260) state.particles.splice(0, state.particles.length - 260);
}

function updateParticles(state, dt) {
  for (const p of state.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  state.particles = state.particles.filter(p => p.t < p.life);
  for (const p of state.pings) p.t += dt;
  state.pings = state.pings.filter(p => p.t < 1.4);
  for (const b of state.bursts) b.t += dt;
  state.bursts = state.bursts.filter(b => b.t < 1.6);
}

// Docking banks held data and refuels. A good trip earns one upgrade choice.
export function tryDock(state) {
  if (!nearHome(state.ship) || shipSpeed(state.ship) > 60) return false;
  state.tripBanked = state.dataHeld;
  state.dataBanked += state.dataHeld;
  state.dataHeld = 0;
  state.fuel = state.mods.fuelMax;
  state.ship.vx = 0; state.ship.vy = 0;
  pushLog(state, 'Docked. Banked ' + state.tripBanked + ' data. Total ' + state.dataBanked + ' / ' + state.target + '.', 'good');
  if (state.dataBanked >= state.target) {
    state.mode = 'win';
    state.endReason = 'Chart banked with ' + Math.ceil(stormTimeLeft(state.storm)) + ' seconds to spare.';
    return true;
  }
  if (state.tripBanked >= 80) {
    const rng = makeRng(state.seed + state.chartedCount * 31 + Math.floor(state.time));
    const pool = [...UPGRADES];
    state.dockChoices = [];
    while (state.dockChoices.length < 3 && pool.length) {
      const u = pick(rng, pool);
      pool.splice(pool.indexOf(u), 1);
      state.dockChoices.push(u);
    }
    state.mode = 'dock';
  }
  return true;
}

export function chooseUpgrade(state, index) {
  if (state.mode !== 'dock' || !state.dockChoices) return false;
  const u = state.dockChoices[index];
  if (!u) return false;
  u.apply(state);
  pushLog(state, 'Refit complete: ' + u.name + '.', 'good');
  state.dockChoices = null;
  state.mode = 'play';
  return true;
}

function checkEnd(state) {
  if (state.hull <= 0) {
    state.mode = 'lose';
    state.endReason = 'The ship broke up with ' + state.dataHeld + ' data still aboard.';
  } else if (state.fuel <= 0) {
    state.mode = 'lose';
    state.endReason = 'Tanks dry, drifting east of home. The chart stayed unfinished.';
  } else if (stormTimeLeft(state.storm) <= 0) {
    state.mode = 'lose';
    state.endReason = 'The storm reached home station. ' + state.dataBanked + ' of ' + state.target + ' data banked.';
  }
}

// Rough fuel cost of a straight run, shown beside the course line so a
// route is a decision the player can price before committing.
export function fuelEstimate(state, tx, ty) {
  const d = dist(state.ship.x, state.ship.y, tx, ty);
  return Math.round(d * 0.016 * (state.mods.fuelRate / 3.4) + d / 900);
}

export function homeDistance(state) {
  return Math.round(dist(state.ship.x, state.ship.y, HOME.x, HOME.y));
}
