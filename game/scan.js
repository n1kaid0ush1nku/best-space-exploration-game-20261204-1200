// scan.js — scanning worlds and anomalies, harvesting ore, and docking at
// Halcyon Gate to sell ore, refuel and finish the mission.

import { scannables, dist, DATA_GOAL } from './world.js';

export const SCAN_RANGE = 340;
export const SCAN_TIME = 2.5;
export const HARVEST_RANGE_EXTRA = 46;

export function createScanState() {
  return { active: null, progress: 0, harvesting: false, docked: false, refuelNoteAt: 0 };
}

// The nearest unscanned (or already scanned, for a re-read) body in scan range.
export function nearestScannable(game) {
  let best = null;
  let bestD = Infinity;
  for (const body of scannables(game.world)) {
    const d = dist(game.ship.x, game.ship.y, body.x, body.y) - body.radius;
    if (d < SCAN_RANGE && d < bestD) { best = body; bestD = d; }
  }
  return best ? { body: best, gap: bestD } : null;
}

export function startScan(game) {
  const found = nearestScannable(game);
  if (!found || game.scan.active) return false;
  if (game.ship.fuel < 3) {
    game.addLog('Not enough fuel to run the scanner.', 'warn');
    return false;
  }
  game.scan.active = found.body;
  game.scan.progress = 0;
  game.ship.fuel = Math.max(0, game.ship.fuel - 3);
  game.audio.scanStart();
  return true;
}

export function updateScan(game, dt) {
  const scan = game.scan;
  if (!scan.active) return;
  const body = scan.active;
  const d = dist(game.ship.x, game.ship.y, body.x, body.y) - body.radius;
  if (d > SCAN_RANGE + 60) {
    // Flew out of range: the scan aborts.
    scan.active = null;
    scan.progress = 0;
    game.addLog(`Scan of ${body.name} aborted — out of range.`, 'warn');
    return;
  }
  scan.progress += dt / SCAN_TIME;
  if (scan.progress >= 1) {
    scan.active = null;
    scan.progress = 0;
    completeScan(game, body);
  }
}

function completeScan(game, body) {
  const ship = game.ship;
  game.audio.scanDone();
  if (body.scanned) {
    game.addLog(`Re-scan of ${body.name}: no new readings.`, '');
    game.showToast(`${body.name} — already surveyed`, 'Nothing new on the scanners.');
    return;
  }
  body.scanned = true;
  ship.data += body.kind === 'planet' ? body.surveyValue : body.data;
  if (body.kind === 'planet') {
    const detail = body.resource === 'fuel'
      ? `Hydrogen ice — refuel by holding station close and slow.`
      : `${body.resourceName} detected — ${body.ore} units ready to harvest.`;
    game.addLog(`Surveyed ${body.name}: ${detail}`, 'found');
    game.showToast(`${body.name} surveyed  (+${body.surveyValue} data)`, detail);
  } else {
    const detail = body.type === 'nebula'
      ? 'The nebula sings in radio — a strange, regular pattern.'
      : body.type === 'wreck'
        ? 'The Kestrel’s black box is intact. Her last entry: “the Reach is worth it.”'
        : 'The pulsar’s beam sweeps like a lighthouse. Navigation charts updated.';
    game.addLog(`Discovered ${body.name}: ${detail}`, 'found');
    game.showToast(`${body.name} discovered  (+${body.data} data)`, detail);
  }
  if (ship.data >= DATA_GOAL) {
    game.addLog('Survey data complete. Return to Halcyon Gate and dock.', 'found');
    game.objective = 'Survey complete — dock at Halcyon Gate to finish the mission.';
  }
}

// Harvesting: hold F (or the button) near a scanned planet with ore, slow and close.
export function updateHarvest(game, dt) {
  const ship = game.ship;
  const scan = game.scan;
  let target = null;
  for (const p of game.world.planets) {
    if (!p.scanned || p.ore <= 0 || p.resource === 'fuel') continue;
    const d = dist(ship.x, ship.y, p.x, p.y) - p.radius;
    if (d < HARVEST_RANGE_EXTRA && ship.speed < 70) { target = p; break; }
  }
  scan.harvesting = !!target && game.harvestHeld;
  if (scan.harvesting) {
    const take = Math.min(2 * dt, target.ore);
    target.ore -= take;
    ship.ore += take;
    ship.fuel = Math.max(0, ship.fuel - 0.8 * dt);
    game.harvestAcc = (game.harvestAcc || 0) + take;
    if (game.harvestAcc >= 5) {
      game.audio.harvestTick();
      game.harvestAcc = 0;
    }
    if (target.ore <= 0) {
      game.addLog(`${target.name} is mined out.`, '');
      game.showToast(`${target.name} mined out`, 'Move on — richer ground lies further out.');
    }
  }
  return target;
}

// Glaciermere's hydrogen ice refuels a slow ship parked close by.
export function updateIceRefuel(game, dt, now) {
  const ship = game.ship;
  const ice = game.world.planets.find((p) => p.name === 'Glaciermere');
  if (!ice || !ice.scanned) return;
  const d = dist(ship.x, ship.y, ice.x, ice.y) - ice.radius;
  if (d < HARVEST_RANGE_EXTRA && ship.speed < 70 && ship.fuel < 100) {
    ship.fuel = Math.min(100, ship.fuel + 9 * dt);
    if (now - game.scan.refuelNoteAt > 8) {
      game.scan.refuelNoteAt = now;
      game.addLog('Scooping hydrogen ice at Glaciermere — fuel rising.', '');
    }
  }
}

// Docking at Halcyon Gate: sells ore, refuels, and ends the mission when the
// survey is complete.
export function updateDocking(game, dt) {
  const ship = game.ship;
  const st = game.world.station;
  const d = dist(ship.x, ship.y, st.x, st.y) - st.radius;
  const docked = d < 60 && ship.speed < 50;
  game.scan.docked = docked;
  if (!docked) return;

  if (ship.ore >= 1) {
    const sold = Math.floor(ship.ore);
    ship.ore -= sold;
    ship.credits += sold * 6;
    game.addLog(`Sold ${sold} ore at Halcyon Gate for ${sold * 6} credits.`, 'found');
    game.audio.sell();
  }
  if (ship.fuel < 100) {
    ship.fuel = Math.min(100, ship.fuel + 30 * dt);
  }
  if (ship.data >= DATA_GOAL && game.phase === 'playing') {
    game.finishMission(true, 'The survey is complete and the Peregrine is home.');
  }
}
