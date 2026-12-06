// Deterministic staged states for screenshots, reached with ?shot=cover
// and friends. Each one is a real moment of play, set up honestly:
// worlds already charted are marked charted, the log says what happened.
import { pushLog } from './scan.js';
import { tryDock } from './expedition.js';

function chartQuietly(state, body, note) {
  body.scanned = true;
  body.charted = true;
  body.chartProgress = 1;
  state.chartedCount++;
  if (note) pushLog(state, note, 'find');
}

function placeShip(state, x, y, angle) {
  state.ship.x = x; state.ship.y = y;
  state.ship.vx = 60; state.ship.vy = -18;
  state.ship.angle = angle;
  state.ship.thrusting = true;
}

export function applyShotMode(state, mode) {
  const bodies = state.world.bodies;
  state.mode = 'play';
  state.time = 74;
  if (mode === 'cover') {
    chartQuietly(state, bodies[0], 'Charted ' + bodies[0].name + ' (rocky world): +' + bodies[0].value + ' data held.');
    chartQuietly(state, bodies[1], 'Charted ' + bodies[1].name + ' (ice world): +' + bodies[1].value + ' data held.');
    pushLog(state, 'Coolant ice patched the hull: +14.', 'good');
    bodies[4].scanned = true;
    bodies[5].scanned = true;
    pushLog(state, 'Scan: ' + bodies[5].name + ', gas giant, worth about ' + bodies[5].value + ' data.', 'scan');
    state.dataHeld = bodies[0].value + bodies[1].value;
    state.dataBanked = 210;
    state.fuel = 63; state.hull = 86;
    state.storm.elapsed = 74;
    state.storm.frontX -= state.storm.speed * 74;
    placeShip(state, bodies[4].x - 320, bodies[4].y + 110, -0.32);
    state.scan.active = true; state.scan.r = 265;
    for (let i = 0; i < 14; i++) {
      state.particles.push({
        x: state.ship.x - 16 - i * 7, y: state.ship.y + 6 + (i % 3) * 3,
        vx: 0, vy: 0, t: i * 0.03, life: 0.6, hue: 199,
      });
    }
    state.waypoint = { x: bodies[5].x, y: bodies[5].y };
    state.banner = { title: bodies[4].name + ' in range', sub: 'Ocean world - something is moving in the shallows', t: 0.6 };
  } else if (mode === 'chart') {
    chartQuietly(state, bodies[0], 'Charted ' + bodies[0].name + ' (rocky world): +' + bodies[0].value + ' data held.');
    chartQuietly(state, bodies[3], 'Charted ' + bodies[3].name + ' (rocky world): +' + bodies[3].value + ' data held.');
    const target = bodies[7];
    target.scanned = true;
    target.chartProgress = 0.62;
    pushLog(state, 'Scan: ' + target.name + ', ruined world, worth about ' + target.value + ' data.', 'scan');
    pushLog(state, 'Charting ' + target.name + '... hold position.', 'info');
    state.chartTarget = target;
    state.dataHeld = bodies[0].value + bodies[3].value;
    state.fuel = 48; state.hull = 78;
    state.storm.elapsed = 128;
    state.storm.frontX -= state.storm.speed * 128;
    placeShip(state, target.x - target.r - 80, target.y + 30, 0.1);
    state.bursts.push({ x: target.x, y: target.y, t: 0.4, hue: target.hue });
  } else if (mode === 'dock') {
    chartQuietly(state, bodies[0], 'Charted ' + bodies[0].name + ' (rocky world): +' + bodies[0].value + ' data held.');
    chartQuietly(state, bodies[1], 'Charted ' + bodies[1].name + ' (ice world): +' + bodies[1].value + ' data held.');
    chartQuietly(state, bodies[4], 'Charted ' + bodies[4].name + ' (ocean world): +' + bodies[4].value + ' data held.');
    state.dataHeld = bodies[0].value + bodies[1].value + bodies[4].value;
    state.dataBanked = 0;
    state.fuel = 31; state.hull = 82;
    state.storm.elapsed = 96;
    state.storm.frontX -= state.storm.speed * 96;
    placeShip(state, 340, 1400, 0);
    state.ship.vx = 0; state.ship.vy = 0; state.ship.thrusting = false;
    tryDock(state);
  } else if (mode === 'storm') {
    for (const i of [0, 1, 3, 4, 5, 6]) chartQuietly(state, bodies[i]);
    pushLog(state, 'Scooped drive gas at ' + bodies[5].name + ': +26 fuel.', 'good');
    pushLog(state, 'Charted ' + bodies[6].name + ' (ice world): +' + bodies[6].value + ' data held.', 'find');
    pushLog(state, 'Inside the ion storm. Hull is coming apart.', 'warn');
    bodies[12].scanned = true;
    state.dataHeld = 640; state.dataBanked = 420;
    state.fuel = 19; state.hull = 44;
    state.storm.elapsed = 205;
    state.storm.frontX = bodies[12].x + 110;
    placeShip(state, bodies[12].x - 300, bodies[12].y + 60, Math.PI * 0.94);
    state.waypoint = { x: 340, y: 1400 };
    state.banner = { title: 'Run for home', sub: '640 data aboard - bank it before the storm closes', t: 0.6 };
  }
  return state;
}
