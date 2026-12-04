// hud.js — the cockpit interface: fuel/hull bars, resource figures, the ship's
// log, the minimap, scan/harvest buttons and the title/end overlays.

import { formatClock } from './log.js';
import { WORLD_W, WORLD_H, DATA_GOAL } from './world.js';
import { SCAN_RANGE, nearestScannable } from './scan.js';

export function initHud(game) {
  const $ = (id) => document.getElementById(id);
  game.el = {
    hud: $('hud'), title: $('titleScreen'), end: $('endScreen'), pause: $('pauseScreen'),
    fuelFill: $('fuelFill'), fuelNum: $('fuelNum'),
    hullFill: $('hullFill'), hullNum: $('hullNum'),
    oreNum: $('oreNum'), creditsNum: $('creditsNum'), dataNum: $('dataNum'), clockNum: $('clockNum'),
    objective: $('objectiveText'), logList: $('logList'),
    scanBtn: $('scanBtn'), harvestBtn: $('harvestBtn'), muteBtn: $('muteBtn'),
    minimap: $('minimap'), toast: $('scanToast'),
    endTitle: $('endTitle'), endText: $('endText'), endStats: $('endStats'),
    status: $('status'),
  };

  $('startBtn').addEventListener('click', () => game.startPlaying());
  $('againBtn').addEventListener('click', () => game.restart());
  $('resumeBtn').addEventListener('click', () => game.togglePause());
  game.el.scanBtn.addEventListener('click', () => game.tryScan());
  game.el.harvestBtn.addEventListener('click', () => { game.harvestHeld = true; setTimeout(() => { game.harvestHeld = false; }, 400); });
  game.el.muteBtn.addEventListener('click', () => {
    const on = game.audio.toggle();
    game.el.muteBtn.textContent = on ? 'SOUND [M]' : 'MUTED [M]';
  });

  game.toastUntil = 0;
}

export function updateHud(game) {
  const el = game.el;
  const ship = game.ship;
  if (!el) return;

  el.fuelFill.style.width = `${ship.fuel}%`;
  el.fuelFill.classList.toggle('low', ship.fuel < 25);
  el.fuelNum.textContent = String(Math.floor(ship.fuel));
  el.hullFill.style.width = `${ship.hull}%`;
  el.hullFill.classList.toggle('low', ship.hull < 30);
  el.hullNum.textContent = String(Math.floor(ship.hull));
  el.oreNum.textContent = String(Math.floor(ship.ore));
  el.creditsNum.textContent = String(ship.credits);
  el.dataNum.textContent = `${Math.floor(ship.data)} / ${DATA_GOAL}`;
  el.clockNum.textContent = formatClock(game.time);
  el.objective.textContent = game.objective;

  // Log panel: newest entries at the bottom, last seven shown.
  const entries = game.log.entries.slice(-7);
  const html = entries.map((e) => `<li class="${e.kind}"><span class="t">${e.t}</span>${escapeHtml(e.text)}</li>`).join('');
  if (el.logList.dataset.rendered !== html) {
    el.logList.innerHTML = html;
    el.logList.dataset.rendered = html;
  }

  // Buttons: scan is available near an unscanned body; harvest near scanned ore.
  const near = nearestScannable(game);
  el.scanBtn.disabled = !near || !!game.scan.active || game.phase !== 'playing';
  el.scanBtn.classList.toggle('active', !!game.scan.active);
  el.scanBtn.textContent = game.scan.active
    ? `SCANNING… ${Math.round(game.scan.progress * 100)}%`
    : (near ? `SCAN ${near.body.name.toUpperCase()} [E]` : 'SCAN [E]');
  el.harvestBtn.disabled = game.phase !== 'playing';
  el.harvestBtn.classList.toggle('active', !!game.scan.harvesting);

  if (game.toastUntil && game.time > game.toastUntil) {
    el.toast.classList.add('hidden');
    game.toastUntil = 0;
  }

  drawMinimap(game);
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function drawMinimap(game) {
  const c = game.el.minimap;
  const ctx = c.getContext('2d');
  const sx = c.width / WORLD_W;
  const sy = c.height / WORLD_H;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#0a1226';
  ctx.fillRect(0, 0, c.width, c.height);

  // Sun.
  ctx.fillStyle = '#ffcf6e';
  ctx.beginPath();
  ctx.arc(game.world.sun.x * sx, game.world.sun.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Planets: gold until surveyed, blue after.
  for (const p of game.world.planets) {
    ctx.fillStyle = p.scanned ? '#7fb7ff' : '#ffd97a';
    ctx.beginPath();
    ctx.arc(p.x * sx, p.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Anomalies as diamonds.
  for (const a of game.world.anomalies) {
    ctx.fillStyle = a.scanned ? '#7fb7ff' : '#d08aff';
    const x = a.x * sx;
    const y = a.y * sy;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x + 4, y);
    ctx.lineTo(x, y + 4);
    ctx.lineTo(x - 4, y);
    ctx.closePath();
    ctx.fill();
  }
  // Station.
  ctx.strokeStyle = '#57b7ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(game.world.station.x * sx, game.world.station.y * sy, 5, 0, Math.PI * 2);
  ctx.stroke();
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(game.ship.x * sx, game.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(game.cam.x * sx, game.cam.y * sy, 1280 * sx, 720 * sy);
}

export function showTitle(game) {
  game.el.hud.classList.add('hidden');
  game.el.title.classList.remove('hidden');
  game.el.end.classList.add('hidden');
  game.el.pause.classList.add('hidden');
}

export function showPlaying(game) {
  game.el.hud.classList.remove('hidden');
  game.el.title.classList.add('hidden');
  game.el.end.classList.add('hidden');
  game.el.pause.classList.add('hidden');
}

export function showEnd(game, won, text) {
  game.el.endTitle.textContent = won ? 'MISSION COMPLETE' : 'MISSION FAILED';
  game.el.endText.textContent = text;
  game.el.endStats.innerHTML =
    `<div><b>${Math.floor(game.ship.data)}</b>survey data</div>` +
    `<div><b>${game.ship.credits}</b>credits</div>` +
    `<div><b>${Math.floor(game.ship.ore)}</b>ore aboard</div>` +
    `<div><b>${formatClock(game.time)}</b>mission time</div>` +
    `<div><b>${game.surveyedCount()}</b>worlds surveyed</div>`;
  game.el.end.classList.remove('hidden');
  game.el.status.textContent = game.el.endTitle.textContent + '. ' + text;
}

export function showPause(game, paused) {
  game.el.pause.classList.toggle('hidden', !paused);
}
