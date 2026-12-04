// world.js — builds the Halcyon Reach: its star, planets, anomalies, asteroid belt,
// home station and background stars. Positions are seeded so every visit starts the same.

export const WORLD_W = 5200;
export const WORLD_H = 3800;
export const DATA_GOAL = 120;

// Small deterministic RNG so the starfield and planet details never change between loads.
export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function planetDef(name, orbitR, startAngle, speed, radius, color, color2, resource, resourceName, surveyValue, ore, ring) {
  return {
    kind: 'planet', name, orbitR, angle: startAngle, speed, radius,
    color, color2, resource, resourceName, surveyValue, ore,
    scanned: false, harvested: 0, ring: !!ring, x: 0, y: 0,
  };
}

export function createWorld() {
  const rng = makeRng(20261204);
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;

  const sun = { x: cx, y: cy, radius: 150, name: 'Halcyon Star' };

  const planets = [
    planetDef('Thistledown', 420, 0.6, 0.020, 46, '#5ec98a', '#2f7d54', 'ore', 'Verdant ore', 18, 26, false),
    planetDef('Ferrum', 640, 2.4, 0.016, 38, '#c98a5e', '#7d4f2f', 'ore', 'Ferric ore', 16, 30, false),
    planetDef('Glaciermere', 880, 4.1, 0.012, 52, '#a8d8f0', '#5e8fb0', 'fuel', 'Hydrogen ice', 20, 0, false),
    planetDef('Ember', 1140, 5.5, 0.009, 42, '#e05e3a', '#7d2413', 'crystal', 'Ember crystals', 24, 18, false),
    planetDef('Holloway', 1420, 1.2, 0.007, 34, '#9a8fc8', '#544a7d', 'relic', 'Old relics', 22, 12, true),
    planetDef('Vireo', 1700, 3.3, 0.005, 58, '#d8c86a', '#8a7d2f', 'ore', 'Golden ore', 26, 22, true),
  ];

  const anomalies = [
    { kind: 'anomaly', name: 'The Whisper Nebula', type: 'nebula', x: 900, y: 700, vx: 2.5, vy: 1.2, radius: 90, data: 25, scanned: false, hue: '#b06ad8' },
    { kind: 'anomaly', name: 'Derelict of the Kestrel', type: 'wreck', x: 4300, y: 2900, vx: -1.5, vy: 0.8, radius: 70, data: 25, scanned: false, hue: '#d8b06a' },
    { kind: 'anomaly', name: 'Pulsar PSR-117', type: 'pulsar', x: 2600, y: 420, vx: 0.8, vy: -0.5, radius: 80, data: 25, scanned: false, hue: '#6ad8d0' },
  ];

  // Asteroid belt drifting between the Ferrum and Glaciermere orbits.
  const asteroids = [];
  for (let i = 0; i < 42; i++) {
    const a = rng() * Math.PI * 2;
    const r = 730 + rng() * 130;
    asteroids.push({
      x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r,
      vx: (rng() - 0.5) * 14, vy: (rng() - 0.5) * 14,
      size: 8 + rng() * 16, rot: rng() * Math.PI * 2, vr: (rng() - 0.5) * 0.6,
    });
  }

  const station = { kind: 'station', name: 'Halcyon Gate', x: 700, y: 3100, radius: 64 };

  // Background stars in three parallax layers.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * WORLD_W, y: rng() * WORLD_H,
      size: 0.6 + rng() * 1.8, layer: 0.25 + rng() * 0.55,
      twinkle: rng() * Math.PI * 2,
    });
  }

  // Soft nebula clouds, fixed in the world.
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: 300 + rng() * (WORLD_W - 600), y: 300 + rng() * (WORLD_H - 600),
      r: 220 + rng() * 320, hue: ['#243a6e', '#4a2a5e', '#1d4a4a', '#5e2a3a'][i % 4],
    });
  }

  const world = { sun, planets, anomalies, asteroids, station, stars, nebulae, cx, cy };
  updateWorld(world, 0);
  return world;
}

export function updateWorld(world, dt) {
  for (const p of world.planets) {
    p.angle += p.speed * dt;
    p.x = world.cx + Math.cos(p.angle) * p.orbitR;
    p.y = world.cy + Math.sin(p.angle) * p.orbitR;
  }
  for (const a of world.anomalies) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    if (a.x < 150 || a.x > WORLD_W - 150) a.vx *= -1;
    if (a.y < 150 || a.y > WORLD_H - 150) a.vy *= -1;
  }
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;
    if (rock.x < 60) rock.x = WORLD_W - 60;
    if (rock.x > WORLD_W - 60) rock.x = 60;
    if (rock.y < 60) rock.y = WORLD_H - 60;
    if (rock.y > WORLD_H - 60) rock.y = 60;
  }
}

// Every scannable body in the Reach, planets and anomalies alike.
export function scannables(world) {
  return [...world.planets, ...world.anomalies];
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
