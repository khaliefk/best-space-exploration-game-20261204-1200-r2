// Everything the player reads: resource bars, the discovery log, the chart
// map, the objective line and the title, dock and end screens.
import { VIEW_W, VIEW_H } from './render.js';
import { HOME, WORLD_W, WORLD_H, stormTimeLeft } from './world.js';
import { nearestChartable } from './scan.js';
import { fuelEstimate, homeDistance } from './expedition.js';

const PANEL_X = 1004;
const PANEL_W = 262;

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawLogPanel(ctx, state);
  drawMinimap(ctx, state);
  drawObjective(ctx, state);
  if (state.banner) drawBanner(ctx, state);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,12,28,0.82)';
  ctx.strokeStyle = 'rgba(124,170,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
}

function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), 13, 6); ctx.fill();
  ctx.fillStyle = '#eef3ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label + ' ' + value, x, y - 4);
}

function drawTopBar(ctx, state) {
  panel(ctx, 10, 8, VIEW_W - 20, 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DRIFT ATLAS', 24, 32);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#a9bde0';
  ctx.fillText('Expedition ' + state.expedition + ' · chart the east, beat the storm', 24, 52);
  bar(ctx, 300, 34, 170, state.fuel / state.mods.fuelMax, state.fuel < 22 ? '#ff5d6c' : '#ffb35c', 'FUEL', Math.ceil(state.fuel) + '/' + state.mods.fuelMax);
  bar(ctx, 492, 34, 150, state.hull / state.mods.hullMax, state.hull < 30 ? '#ff5d6c' : '#6effaa', 'HULL', Math.ceil(state.hull) + '/' + state.mods.hullMax);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('DATA banked ' + state.dataBanked + ' / ' + state.target, 664, 32);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfdaf5';
  ctx.fillText('aboard +' + state.dataHeld + ' · charted ' + state.chartedCount + '/14', 664, 52);
  const left = stormTimeLeft(state.storm);
  const mm = Math.floor(left / 60), ss = String(Math.floor(left % 60)).padStart(2, '0');
  ctx.fillStyle = left < 45 ? '#ff5d6c' : '#ff9db0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('STORM ' + mm + ':' + ss, VIEW_W - 24, 32);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#a9bde0';
  ctx.fillText('until it reaches home', VIEW_W - 24, 52);
}

const LOG_COLORS = { info: '#cfdaf5', scan: '#7cdcff', find: '#ffd66e', good: '#6effaa', warn: '#ff8b96' };

function drawLogPanel(ctx, state) {
  panel(ctx, PANEL_X, 76, PANEL_W, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', PANEL_X + 14, 100);
  ctx.strokeStyle = 'rgba(124,170,255,0.35)';
  ctx.beginPath(); ctx.moveTo(PANEL_X + 14, 110); ctx.lineTo(PANEL_X + PANEL_W - 14, 110); ctx.stroke();
  ctx.font = '12.5px system-ui, sans-serif';
  const entries = state.log.slice(-8);
  let y = 132;
  for (const entry of entries) {
    ctx.fillStyle = LOG_COLORS[entry.kind] || '#cfdaf5';
    const lines = wrapText(ctx, entry.text, PANEL_W - 28);
    for (const line of lines.slice(0, 2)) {
      ctx.fillText(line, PANEL_X + 14, y);
      y += 16;
    }
    y += 5;
    if (y > 360) break;
  }
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawMinimap(ctx, state) {
  const x0 = PANEL_X, y0 = 388, w = PANEL_W, h = 162;
  panel(ctx, x0, y0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x0 + 14, y0 + 22);
  const mx = x0 + 12, my = y0 + 32, mw = w - 24, mh = h - 46;
  ctx.fillStyle = '#0a1024';
  ctx.fillRect(mx, my, mw, mh);
  const px = v => mx + (v / WORLD_W) * mw;
  const py = v => my + (v / WORLD_H) * mh;
  ctx.fillStyle = 'rgba(255,60,110,0.35)';
  const fx = px(Math.max(0, state.storm.frontX));
  ctx.fillRect(fx, my, mx + mw - fx, mh);
  for (const b of state.world.bodies) {
    ctx.fillStyle = b.charted ? '#6effaa' : b.scanned ? 'hsl(' + b.hue + ',85%,65%)' : '#5a6a8c';
    ctx.beginPath(); ctx.arc(px(b.x), py(b.y), b.charted ? 4 : 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#6effaa';
  ctx.fillRect(px(HOME.x) - 4, py(HOME.y) - 4, 8, 8);
  if (state.waypoint) {
    ctx.strokeStyle = '#7cdcff';
    ctx.beginPath();
    ctx.moveTo(px(state.waypoint.x) - 6, py(state.waypoint.y)); ctx.lineTo(px(state.waypoint.x) + 6, py(state.waypoint.y));
    ctx.moveTo(px(state.waypoint.x), py(state.waypoint.y) - 6); ctx.lineTo(px(state.waypoint.x), py(state.waypoint.y) + 6);
    ctx.stroke();
  }
  const sx = px(state.ship.x), sy = py(state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(sx + Math.cos(state.ship.angle) * 8, sy + Math.sin(state.ship.angle) * 8);
  ctx.lineTo(sx + Math.cos(state.ship.angle + 2.5) * 6, sy + Math.sin(state.ship.angle + 2.5) * 6);
  ctx.lineTo(sx + Math.cos(state.ship.angle - 2.5) * 6, sy + Math.sin(state.ship.angle - 2.5) * 6);
  ctx.closePath(); ctx.fill();
}

function drawObjective(ctx, state) {
  panel(ctx, 10, VIEW_H - 64, VIEW_W - 20, 54);
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  let goal;
  if (state.chartTarget) {
    goal = 'Hold E to chart ' + state.chartTarget.name + ' (' + Math.round(state.chartTarget.chartProgress * 100) + '%)';
  } else {
    const near = nearestChartable(state);
    if (near) {
      goal = 'Next: ' + (near.body.scanned ? near.body.name : 'uncharted signal') + ' · ' + Math.round(near.d) + 'm · est. ' +
        fuelEstimate(state, near.body.x, near.body.y) + ' fuel · home is ' + homeDistance(state) + 'm (' +
        fuelEstimate(state, HOME.x, HOME.y) + ' fuel)';
    } else {
      goal = 'Every world charted. Take the data home.';
    }
  }
  ctx.fillText(goal, 24, VIEW_H - 40);
  ctx.font = '12.5px system-ui, sans-serif';
  ctx.fillStyle = '#a9bde0';
  ctx.fillText('WASD thrust · Shift boost · X brake · SPACE scan · E chart / dock · Click set course · P pause · M mute', 24, VIEW_H - 20);
}

function drawBanner(ctx, state) {
  const a = state.banner.t < 0.25 ? state.banner.t / 0.25 : state.banner.t > 2.8 ? Math.max(0, (3.4 - state.banner.t) / 0.6) : 1;
  ctx.save();
  ctx.globalAlpha = a;
  panel(ctx, 300, 86, 480, 74);
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner.title, 540, 120);
  ctx.fillStyle = '#eef3ff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(state.banner.sub, 540, 144);
  ctx.restore();
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,16,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px system-ui, sans-serif';
  ctx.fillText('DRIFT ATLAS', VIEW_W / 2, 190);
  ctx.fillStyle = '#7cdcff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Chart fourteen worlds. Bank the data. Outrun the storm.', VIEW_W / 2, 228);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '16px system-ui, sans-serif';
  const lines = [
    'Fly east from home station. Far worlds pay more data, and the storm eats the chart from the east.',
    'SPACE fires a scan pulse that names what is out there. Hold E beside a world to chart it.',
    'Fuel is the real map: price every leg, scoop gas giants, trade at cache buoys, come home to refit.',
    'Bank ' + state.target + ' data at home before the ion storm arrives. Data still aboard is lost with the ship.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 292 + i * 28));
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to launch', VIEW_W / 2, 462);
  ctx.fillStyle = '#a9bde0';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD thrust · Shift boost · X brake · SPACE scan · E chart / dock · Click set course', VIEW_W / 2, 498);
}

export function drawDock(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,16,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6effaa';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('DOCKED AT HOME STATION', VIEW_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Banked ' + state.tripBanked + ' data this trip · total ' + state.dataBanked + ' / ' + state.target + ' · tank refilled', VIEW_W / 2, 186);
  ctx.fillStyle = '#a9bde0';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('The yard offers one refit. Pick with 1, 2, 3 or a click.', VIEW_W / 2, 216);
  if (!state.dockChoices) return;
  state.dockChoices.forEach((u, i) => {
    const x = 190 + i * 310, y = 260, w = 280, h = 190;
    panel(ctx, x, y, w, h);
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText((i + 1) + ' · ' + u.name, x + w / 2, y + 48);
    ctx.fillStyle = '#eef3ff';
    ctx.font = '15px system-ui, sans-serif';
    wrapText(ctx, u.text, w - 36).forEach((line, j) => ctx.fillText(line, x + w / 2, y + 88 + j * 22));
    ctx.fillStyle = '#7cdcff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('press ' + (i + 1), x + w / 2, y + h - 24);
  });
  ctx.fillStyle = '#a9bde0';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Storm clock keeps running while you choose.', VIEW_W / 2, 500);
}

export function drawEnd(ctx, state) {
  const won = state.mode === 'win';
  ctx.fillStyle = won ? 'rgba(6,24,14,0.72)' : 'rgba(26,6,12,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#6effaa' : '#ff8b96';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(won ? 'CHART COMPLETE' : 'EXPEDITION LOST', VIEW_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(state.endReason, VIEW_W / 2, 256);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText('Data banked ' + state.dataBanked + ' / ' + state.target + ' · worlds charted ' + state.chartedCount + '/14 · expedition ' + state.expedition, VIEW_W / 2, 296);
  const charted = state.world.bodies.filter(b => b.charted).map(b => b.name);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#a9bde0';
  wrapText(ctx, charted.length ? 'Charted: ' + charted.join(', ') : 'No worlds charted this time.', 900)
    .slice(0, 3).forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 336 + i * 22));
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(won ? 'Press ENTER for a harder expedition · R to replay this chart' : 'Press R or ENTER to fly again', VIEW_W / 2, 440);
}
