// shots.js — screenshot presets. A `?shot=` query puts the game into a fixed,
// readable state for a screenshot: title, mid-flight, scanning, or mission
// complete. The game itself is unchanged; only its starting state is set.

import { dist } from './world.js';

export function applyShot(game, name) {
  const ship = game.ship;
  const world = game.world;

  if (name === 'title') {
    game.phase = 'title';
    return;
  }

  if (name === 'flight') {
    // Mid-flight near Ferrum, autopilot carrying the ship onward, log already warm.
    const ferrum = world.planets.find((p) => p.name === 'Ferrum');
    ship.x = ferrum.x - 260;
    ship.y = ferrum.y - 180;
    ship.vx = 120;
    ship.vy = 60;
    ship.angle = Math.atan2(ferrum.y - ship.y, ferrum.x - ship.x);
    ship.waypoint = { x: ferrum.x, y: ferrum.y };
    ship.fuel = 68;
    ship.ore = 14;
    ship.credits = 120;
    ship.data = 45;
    world.planets.find((p) => p.name === 'Thistledown').scanned = true;
    world.planets.find((p) => p.name === 'Thistledown').ore = 9;
    game.addLog('Departed Halcyon Gate. Course laid for the inner Reach.', '');
    game.addLog('Surveyed Thistledown: verdant ore detected — 26 units ready to harvest.', 'found');
    game.addLog('Harvested 14 units of verdant ore. Hold is filling nicely.', '');
    game.addLog('Ferrum ahead — ferric ore on the scanners. Closing in.', '');
    game.phase = 'playing';
    game.started = true;
    return;
  }

  if (name === 'scan') {
    // A scan mid-sweep over Ember, with discoveries already in the log.
    const ember = world.planets.find((p) => p.name === 'Ember');
    ship.x = ember.x - ember.radius - 130;
    ship.y = ember.y + 60;
    ship.vx = 8;
    ship.vy = -4;
    ship.angle = Math.atan2(ember.y - ship.y, ember.x - ship.x);
    ship.fuel = 54;
    ship.ore = 22;
    ship.credits = 168;
    ship.data = 79;
    for (const n of ['Thistledown', 'Ferrum', 'Glaciermere']) {
      const p = world.planets.find((q) => q.name === n);
      p.scanned = true;
      p.ore = Math.max(0, p.ore - 12);
    }
    world.anomalies.find((a) => a.type === 'nebula').scanned = true;
    game.addLog('Surveyed Glaciermere: hydrogen ice — refuel by holding station close and slow.', 'found');
    game.addLog('Discovered The Whisper Nebula: the nebula sings in radio — a strange, regular pattern.', 'found');
    game.addLog('Ember on the scopes — volcanic world, ember crystals detected.', '');
    game.scan.active = ember;
    game.scan.progress = 0.62;
    game.phase = 'playing';
    game.started = true;
    return;
  }

  if (name === 'complete') {
    // Mission complete: surveyed worlds, full hold sold, docked at the Gate.
    for (const p of world.planets) { p.scanned = true; p.ore = 0; }
    for (const a of world.anomalies) a.scanned = true;
    ship.x = world.station.x;
    ship.y = world.station.y - 10;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = 100;
    ship.hull = 92;
    ship.ore = 0;
    ship.credits = 612;
    ship.data = 143;
    game.time = 742;
    game.addLog('Surveyed Vireo: golden ore detected — 22 units ready to harvest.', 'found');
    game.addLog('Discovered Pulsar PSR-117: the pulsar’s beam sweeps like a lighthouse.', 'found');
    game.addLog('Survey data complete. Return to Halcyon Gate and dock.', 'found');
    game.addLog('Docked at Halcyon Gate. Mission complete — the Reach is charted.', 'found');
    game.phase = 'playing';
    game.started = true;
    game.finishMission(true, 'The survey is complete and the Peregrine is home.', true);
    return;
  }

  // Unknown shot name: just start playing.
  game.phase = 'playing';
  game.started = true;
}
