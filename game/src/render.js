// Draws the star chart itself: nebulae, worlds, rocks, the storm front,
// the survey ship and every effect that sells speed and discovery.
import { HOME, WORLD_W, WORLD_H, BODY_KINDS } from './world.js';
import { makeRng } from './rng.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

export function cameraFor(state) {
  const ship = state.ship;
  const cx = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W * 0.42));
  const cy = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H * 0.5));
  const shake = state.shake > 0 ? state.shake * 10 : 0;
  return {
    x: cx + (shake ? (Math.random() - 0.5) * shake : 0),
    y: cy + (shake ? (Math.random() - 0.5) * shake : 0),
  };
}

export function drawWorld(ctx, state, cam) {
  ctx.fillStyle = '#070b1d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawNebulae(ctx, state, cam);
  drawStars(ctx, state, cam);
  drawCourse(ctx, state, cam);
  drawHome(ctx, state, cam);
  for (const b of state.world.bodies) drawBody(ctx, state, b, cam);
  for (const rock of state.world.rocks) drawRock(ctx, rock, cam);
  drawStorm(ctx, state, cam);
  drawScan(ctx, state, cam);
  drawEffects(ctx, state, cam);
  drawShip(ctx, state, cam);
}

function drawNebulae(ctx, state, cam) {
  for (const n of state.world.nebulae) {
    const x = n.x - cam.x * 0.55, y = n.y - cam.y * 0.55;
    if (x < -n.r || y < -n.r || x > VIEW_W + n.r || y > VIEW_H + n.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, 'hsla(' + n.hue + ', 80%, 55%, ' + n.alpha + ')');
    g.addColorStop(1, 'hsla(' + n.hue + ', 80%, 55%, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, n.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawStars(ctx, state, cam) {
  for (const s of state.world.stars) {
    const f = 0.35 + s.layer * 0.3;
    let x = (s.x - cam.x * f) % VIEW_W; if (x < 0) x += VIEW_W;
    let y = (s.y - cam.y * f) % VIEW_H; if (y < 0) y += VIEW_H;
    ctx.fillStyle = s.layer === 2 ? '#eaf2ff' : 'rgba(200,215,255,0.55)';
    ctx.beginPath(); ctx.arc(x, y, s.s, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCourse(ctx, state, cam) {
  const ship = state.ship;
  const sx = ship.x - cam.x, sy = ship.y - cam.y;
  if (state.waypoint) {
    const wx = state.waypoint.x - cam.x, wy = state.waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(120,220,255,0.75)';
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(wx, wy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7cdcff';
    ctx.beginPath();
    ctx.moveTo(wx - 10, wy); ctx.lineTo(wx + 10, wy);
    ctx.moveTo(wx, wy - 10); ctx.lineTo(wx, wy + 10);
    ctx.stroke();
  }
  if (state.chartTarget) {
    const b = state.chartTarget;
    ctx.strokeStyle = 'rgba(255,214,110,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x - cam.x, b.y - cam.y, b.r + 16, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawHome(ctx, state, cam) {
  const x = HOME.x - cam.x, y = HOME.y - cam.y;
  if (x < -160 || y < -160 || x > VIEW_W + 160 || y > VIEW_H + 160) return;
  ctx.strokeStyle = 'rgba(110,255,170,0.5)';
  ctx.setLineDash([6, 8]);
  ctx.beginPath(); ctx.arc(x, y, HOME.r + 44, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#123524';
  ctx.strokeStyle = '#6effaa';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, HOME.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, HOME.r * 0.55, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c9ffe0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOME STATION', x, y - HOME.r - 14);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('slow down, press E to dock', x, y + HOME.r + 24);
}

function drawBody(ctx, state, b, cam) {
  const x = b.x - cam.x, y = b.y - cam.y;
  if (x < -220 || y < -220 || x > VIEW_W + 220 || y > VIEW_H + 220) return;
  const known = b.scanned || b.charted;
  if (b.ring) {
    ctx.strokeStyle = 'hsla(' + b.hue + ', 70%, 72%, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y, b.r * 1.7, b.r * 0.42, -0.3, 0, Math.PI * 2); ctx.stroke();
  }
  const g = ctx.createRadialGradient(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.1, x, y, b.r);
  if (known) {
    g.addColorStop(0, 'hsl(' + b.hue + ', 85%, 74%)');
    g.addColorStop(0.55, 'hsl(' + b.hue + ', 75%, 48%)');
    g.addColorStop(1, 'hsl(' + b.hue + ', 70%, 20%)');
  } else {
    g.addColorStop(0, '#5a6a8c');
    g.addColorStop(1, '#1c2438');
  }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.fill();
  if (b.kind === 'gas' && known) {
    ctx.strokeStyle = 'hsla(' + b.hue + ', 85%, 82%, 0.5)';
    ctx.lineWidth = 3;
    for (const off of [-0.45, -0.1, 0.25, 0.55]) {
      ctx.beginPath(); ctx.ellipse(x, y + b.r * off, b.r * 0.92, b.r * 0.16, 0, 0, Math.PI); ctx.stroke();
    }
  }
  if (b.kind === 'anomaly') {
    const pulse = 1 + Math.sin(state.time * 3 + b.wobble) * 0.12;
    ctx.strokeStyle = 'rgba(255,110,220,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, b.r * 1.5 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, b.r * 2.1 * pulse, 0, Math.PI * 2); ctx.stroke();
  }
  if (b.kind === 'depot') {
    ctx.fillStyle = '#baffd2';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FUEL', x, y + 5);
  }
  if (b.chartProgress > 0 && b.chartProgress < 1) {
    ctx.strokeStyle = '#ffd66e';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, b.r + 12, -Math.PI / 2, -Math.PI / 2 + b.chartProgress * Math.PI * 2); ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = b.charted ? '#9fe8b4' : known ? '#ffffff' : 'rgba(180,195,225,0.85)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(b.charted ? b.name + ' ✓' : known ? b.name : 'Uncharted signal', x, y - b.r - 12);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210,225,255,0.9)';
  const sub = b.charted ? 'charted' : known ? BODY_KINDS[b.kind].label + ' · ~' + b.value + ' data' : 'scan to identify';
  ctx.fillText(sub, x, y + b.r + 20);
}

function drawRock(ctx, rock, cam) {
  const x = rock.x - cam.x, y = rock.y - cam.y;
  if (x < -40 || y < -40 || x > VIEW_W + 40 || y > VIEW_H + 40) return;
  const rng = makeRng(rock.seed);
  ctx.fillStyle = '#6b5a4a';
  ctx.strokeStyle = '#a08a6d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = rock.angle + (i / 7) * Math.PI * 2;
    const rr = rock.r * (0.72 + rng() * 0.45);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawStorm(ctx, state, cam) {
  const fx = state.storm.frontX - cam.x;
  if (fx > VIEW_W + 400) {
    ctx.fillStyle = 'rgba(255,90,120,0.9)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('ION STORM →', 990, 84);
    return;
  }
  const g = ctx.createLinearGradient(fx - 160, 0, fx + 240, 0);
  g.addColorStop(0, 'rgba(255,60,110,0)');
  g.addColorStop(0.45, 'rgba(255,60,110,0.30)');
  g.addColorStop(1, 'rgba(190,30,80,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(fx - 160, 0, VIEW_W - fx + 400, VIEW_H);
  ctx.strokeStyle = 'rgba(255,140,170,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let y = 0; y <= VIEW_H; y += 24) {
    const wob = Math.sin(y * 0.05 + state.time * 4) * 12;
    if (y === 0) ctx.moveTo(fx + wob, y); else ctx.lineTo(fx + wob, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffd3de';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ION STORM', Math.max(10, fx + 14), 84);
}

function drawScan(ctx, state, cam) {
  if (!state.scan.active) return;
  const x = state.ship.x - cam.x, y = state.ship.y - cam.y;
  ctx.strokeStyle = 'rgba(124,220,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, state.scan.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(124,220,255,0.35)';
  ctx.beginPath(); ctx.arc(x, y, state.scan.r * 0.72, 0, Math.PI * 2); ctx.stroke();
}

function drawEffects(ctx, state, cam) {
  for (const p of state.particles) {
    const a = 1 - p.t / p.life;
    ctx.fillStyle = 'hsla(' + p.hue + ', 95%, 65%, ' + (a * 0.85) + ')';
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, 3.2 * a + 0.6, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of state.pings) {
    const x = p.x - cam.x, y = p.y - cam.y;
    ctx.strokeStyle = 'rgba(124,220,255,' + (1 - p.t / 1.4) + ')';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 20 + p.t * 90, 0, Math.PI * 2); ctx.stroke();
  }
  for (const b of state.bursts) {
    const x = b.x - cam.x, y = b.y - cam.y;
    ctx.strokeStyle = 'hsla(' + b.hue + ', 90%, 70%, ' + (1 - b.t / 1.6) + ')';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 30 + b.t * 130, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawShip(ctx, state, cam) {
  const ship = state.ship;
  const x = ship.x - cam.x, y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = ship.boosting ? 30 : 19;
    ctx.fillStyle = ship.boosting ? '#ffb35c' : '#7cdcff';
    ctx.beginPath();
    ctx.moveTo(-13, -5); ctx.lineTo(-13 - flame - Math.random() * 7, 0); ctx.lineTo(-13, 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f2f6ff';
  ctx.strokeStyle = '#2b3f66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(19, 0); ctx.lineTo(-6, -11); ctx.lineTo(-13, -16); ctx.lineTo(-10, 0); ctx.lineTo(-13, 16); ctx.lineTo(-6, 11);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff7847';
  ctx.beginPath(); ctx.arc(5, 0, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (ship.invuln > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.stroke();
  }
}
