// input.js — keyboard and mouse state. Clicking the star map plots a course;
// keys are read by the game loop each frame, and fresh presses are queued.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: [],          // key codes pressed since the last poll
    clicks: [],           // {x, y} in canvas pixels since the last poll
    mouse: { x: 0, y: 0 },
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(e.code);
      input.pressed.push(e.code);
    }
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    input.mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clicks.push({
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    });
  });

  return input;
}

// Drain the press queue: returns the codes pressed since the last call.
export function takePressed(input) {
  const out = input.pressed;
  input.pressed = [];
  return out;
}

// Drain the click queue the same way.
export function takeClicks(input) {
  const out = input.clicks;
  input.clicks = [];
  return out;
}
