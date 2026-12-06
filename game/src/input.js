// Keyboard and mouse, translated into one plain input object per frame.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    tx: 0, ty: 0, boost: false, brake: false, chart: false,
    scanPressed: false, dockPressed: false, startPressed: false,
    pausePressed: false, restartPressed: false, mutePressed: false,
    upgradePressed: -1, click: null, mouse: { x: 0, y: 0 },
  };
  const down = e => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ') input.scanPressed = true;
    if (k === 'e') input.dockPressed = true;
    if (k === 'enter') input.startPressed = true;
    if (k === 'p' || k === 'escape') input.pausePressed = true;
    if (k === 'r') input.restartPressed = true;
    if (k === 'm') input.mutePressed = true;
    if (k === '1') input.upgradePressed = 0;
    if (k === '2') input.upgradePressed = 1;
    if (k === '3') input.upgradePressed = 2;
  };
  const up = e => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', e => {
    const r = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
    input.startPressed = true;
  });
  input.poll = function poll() {
    input.tx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.ty = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    input.boost = keys.has('shift');
    input.brake = keys.has('x');
    input.chart = keys.has('e');
    return input;
  };
  input.consume = function consume() {
    input.scanPressed = false;
    input.dockPressed = false;
    input.startPressed = false;
    input.pausePressed = false;
    input.restartPressed = false;
    input.mutePressed = false;
    input.upgradePressed = -1;
    input.click = null;
  };
  return input;
}
