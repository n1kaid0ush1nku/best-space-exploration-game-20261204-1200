// main.js — The Halcyon Survey. Boots the game, runs the loop, and wires the
// ship, the world, scanning, the HUD and the screenshot presets together.

import { createWorld, updateWorld, dist, DATA_GOAL } from './world.js';
import { createShip, updateShip, damageShip } from './ship.js';
import { createScanState, startScan, updateScan, updateHarvest, updateIceRefuel, updateDocking } from './scan.js';
import { createInput, takePressed, takeClicks } from './input.js';
import { createAudio } from './audio.js';
import { createLog, addLogEntry } from './log.js';
import { render } from './render.js';
import { initHud, updateHud, showTitle, showPlaying, showEnd, showPause } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  ctx,
  phase: 'title',           // title | playing | paused | complete | failed
  started: false,
  time: 0,
  world: null,
  ship: null,
  scan: null,
  log: null,
  input: null,
  audio: null,
  particles: [],
  cam: { x: 0, y: 0 },
  objective: 'Survey the Reach: scan worlds and anomalies until your survey data reaches 120, then dock at Halcyon Gate.',
  harvestHeld: false,
  harvestButtonUntil: 0,
  harvestAcc: 0,
  toastUntil: 0,
  lowFuelWarned: false,
};

// ---- helpers the other modules call back into ----

game.addLog = (text, kind) => addLogEntry(game.log, text, kind, game.time);

game.showToast = (title, sub) => {
  const el = game.el.toast;
  el.innerHTML = `${escapeHtml(title)}<span class="sub">${escapeHtml(sub)}</span>`;
  el.classList.remove('hidden');
  game.toastUntil = game.time + 4;
};

game.surveyedCount = () => {
  let n = 0;
  for (const p of game.world.planets) if (p.scanned) n++;
  for (const a of game.world.anomalies) if (a.scanned) n++;
  return n;
};

game.tryScan = () => {
  if (game.phase !== 'playing') return;
  startScan(game);
};

game.startPlaying = () => {
  game.audio.unlock();
  if (!game.started) {
    game.started = true;
    game.addLog('Departed Halcyon Gate. The Reach is ours to chart.', '');
  }
  game.phase = 'playing';
  showPlaying(game);
};

game.togglePause = () => {
  if (game.phase === 'playing') {
    game.phase = 'paused';
    showPause(game, true);
  } else if (game.phase === 'paused') {
    game.phase = 'playing';
    showPause(game, false);
  }
};

game.restart = () => {
  buildFreshState();
  game.phase = 'playing';
  game.started = true;
  game.addLog('Departed Halcyon Gate. The Reach is ours to chart.', '');
  showPlaying(game);
};

game.finishMission = (won, text, silent) => {
  if (game.phase === 'complete' || game.phase === 'failed') return;
  game.phase = won ? 'complete' : 'failed';
  if (!silent) {
    if (won) game.audio.win(); else game.audio.lose();
  }
  showEnd(game, won, text);
};

// ---- fresh state ----

function buildFreshState() {
  game.world = createWorld();
  const st = game.world.station;
  game.ship = createShip(st.x, st.y - 130);
  game.scan = createScanState();
  game.log = createLog();
  game.particles = [];
  game.time = 0;
  game.objective = 'Survey the Reach: scan worlds and anomalies until your survey data reaches 120, then dock at Halcyon Gate.';
  game.toastUntil = 0;
  game.lowFuelWarned = false;
  game.harvestAcc = 0;
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ---- per-frame update ----

function spawnThrustParticles() {
  const s = game.ship;
  const bx = s.x - Math.cos(s.angle) * 14;
  const by = s.y - Math.sin(s.angle) * 14;
  for (let i = 0; i < 2; i++) {
    game.particles.push({
      x: bx + (Math.random() - 0.5) * 6,
      y: by + (Math.random() - 0.5) * 6,
      vx: -Math.cos(s.angle) * 90 + (Math.random() - 0.5) * 40,
      vy: -Math.sin(s.angle) * 90 + (Math.random() - 0.5) * 40,
      life: 0.45, maxLife: 0.45, size: 2 + Math.random() * 2,
      color: Math.random() < 0.5 ? '#ffcf6e' : '#ff8a3d',
    });
  }
}

function updateParticles(dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  if (game.particles.length > 240) game.particles.splice(0, game.particles.length - 240);
}

function checkAsteroidCollisions() {
  const s = game.ship;
  for (const rock of game.world.asteroids) {
    if (dist(s.x, s.y, rock.x, rock.y) < rock.size + 12) {
      if (damageShip(s, 12, game.time)) {
        game.audio.thud();
        game.addLog('Hull strike! An asteroid clipped the Peregrine.', 'warn');
        for (let i = 0; i < 10; i++) {
          game.particles.push({
            x: s.x, y: s.y,
            vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
            life: 0.5, maxLife: 0.5, size: 2 + Math.random() * 2, color: '#ffb08a',
          });
        }
      }
      break;
    }
  }
}

function update(dt) {
  if (game.phase !== 'playing') return;
  game.time += dt;
  const ship = game.ship;

  updateWorld(game.world, dt);
  updateShip(ship, game.input, dt, game.time);
  if (ship.thrusting) {
    spawnThrustParticles();
    game.audio.thrust(game.time);
  }
  checkAsteroidCollisions();
  updateScan(game, dt);
  game.harvestHeld = game.input.keys.has('KeyF') || game.time < game.harvestButtonUntil;
  updateHarvest(game, dt);
  updateIceRefuel(game, dt, game.time);
  updateDocking(game, dt);
  updateParticles(dt);

  // Low-fuel warning, once until refuelled.
  if (ship.fuel < 20 && !game.lowFuelWarned) {
    game.lowFuelWarned = true;
    game.audio.alarm();
    game.addLog('Warning: fuel below 20. Find Glaciermere ice or return to the Gate.', 'warn');
  }
  if (ship.fuel > 30) game.lowFuelWarned = false;

  // Stranded: out of fuel, dead in space, too far from help.
  if (ship.fuel > 0) ship.stranded = false;
  if (ship.stranded && dist(ship.x, ship.y, game.world.station.x, game.world.station.y) > game.world.station.radius + 80) {
    game.finishMission(false, 'Out of fuel and adrift in the dark. A rescue tug is on its way — the survey ends here.');
    return;
  }
  // Hull gone: the ship is lost.
  if (ship.hull <= 0) {
    game.finishMission(false, 'The Peregrine broke apart in the asteroid belt. Her logs survive; her crew does not.');
  }
}

// ---- input dispatch ----

function handlePressed() {
  for (const code of takePressed(game.input)) {
    if (code === 'Enter' && game.phase === 'title') game.startPlaying();
    if (code === 'KeyP') game.togglePause();
    if (code === 'KeyM') {
      const on = game.audio.toggle();
      game.el.muteBtn.textContent = on ? 'SOUND [M]' : 'MUTED [M]';
    }
    if (code === 'KeyE') game.tryScan();
    if (game.phase !== 'playing') continue;
    if (code === 'Space') game.tryScan();
  }
}

function handleClicks() {
  for (const c of takeClicks(game.input)) {
    if (game.phase !== 'playing') continue;
    // Canvas pixels to world coordinates through the camera.
    game.ship.waypoint = { x: c.x + game.cam.x, y: c.y + game.cam.y };
    game.audio.unlock();
  }
}

// ---- boot ----

function boot() {
  buildFreshState();
  game.input = createInput(canvas);
  game.audio = createAudio();
  initHud(game);

  // Screenshot presets: ?shot=title|flight|scan|complete
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) {
    applyShot(game, shot);
    if (game.phase === 'playing') showPlaying(game);
    else if (game.phase === 'title') showTitle(game);
    else {
      // A preset that ends the mission (e.g. ?shot=complete) shows the end
      // screen over the live HUD: hide the title overlay it never left.
      game.el.title.classList.add('hidden');
      game.el.hud.classList.remove('hidden');
    }
  } else {
    showTitle(game);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handlePressed();
    handleClicks();
    update(dt);
    render(game);
    updateHud(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
