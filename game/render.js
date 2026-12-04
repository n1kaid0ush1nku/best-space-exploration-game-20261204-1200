// render.js — draws the Reach on the canvas: starfield, nebulae, the sun,
// planets, anomalies, the asteroid belt, the station, the ship and its wake.

import { WORLD_W, WORLD_H, dist } from './world.js';

export function render(game) {
  const ctx = game.ctx;
  const W = 1280;
  const H = 720;
  ctx.clearRect(0, 0, W, H);

  // Camera follows the ship, clamped to the world.
  const camX = clamp(game.ship.x - W / 2, 0, WORLD_W - W);
  const camY = clamp(game.ship.y - H / 2, 0, WORLD_H - H);
  game.cam = { x: camX, y: camY };

  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);

  drawNebulae(game, ctx, camX, camY);
  drawStars(game, ctx, camX, camY);
  drawSun(game, ctx, camX, camY);
  drawOrbitGuides(game, ctx, camX, camY);
  drawStation(game, ctx, camX, camY);
  drawPlanets(game, ctx, camX, camY);
  drawAnomalies(game, ctx, camX, camY);
  drawAsteroids(game, ctx, camX, camY);
  drawParticles(game, ctx, camX, camY);
  drawWaypoint(game, ctx, camX, camY);
  drawShip(game, ctx, camX, camY);
  drawScanRing(game, ctx, camX, camY);
  drawEdgeHint(game, ctx, camX, camY);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function drawNebulae(game, ctx, camX, camY) {
  for (const n of game.world.nebulae) {
    const x = n.x - camX;
    const y = n.y - camY;
    if (x < -n.r || x > 1280 + n.r || y < -n.r || y > 720 + n.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, n.hue + '55');
    g.addColorStop(1, n.hue + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(game, ctx, camX, camY) {
  const t = game.time;
  for (const s of game.world.stars) {
    const x = s.x - camX * s.layer;
    const y = s.y - camY * s.layer;
    if (x < -4 || x > 1284 || y < -4 || y > 724) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.4 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawSun(game, ctx, camX, camY) {
  const s = game.world.sun;
  const x = s.x - camX;
  const y = s.y - camY;
  const glow = ctx.createRadialGradient(x, y, s.radius * 0.4, x, y, s.radius * 2.6);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 170, 80, 0.16)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, s.radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(x - 30, y - 30, 10, x, y, s.radius);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.6, '#ffc85e');
  body.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, s.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 190, 0.9)';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HALCYON STAR', x, y + s.radius + 20);
}

function drawOrbitGuides(game, ctx, camX, camY) {
  ctx.strokeStyle = 'rgba(120, 150, 210, 0.13)';
  ctx.lineWidth = 1;
  for (const p of game.world.planets) {
    ctx.beginPath();
    ctx.arc(game.world.cx - camX, game.world.cy - camY, p.orbitR, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStation(game, ctx, camX, camY) {
  const st = game.world.station;
  const x = st.x - camX;
  const y = st.y - camY;
  if (x < -120 || x > 1400 || y < -120 || y > 840) return;
  // Docking ring.
  ctx.strokeStyle = '#57b7ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, st.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(87, 183, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, st.radius + 14, 0, Math.PI * 2);
  ctx.stroke();
  // Hub and spokes.
  ctx.fillStyle = '#d8e4ff';
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9fb8e8';
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
    ctx.lineTo(x + Math.cos(a) * st.radius, y + Math.sin(a) * st.radius);
    ctx.stroke();
  }
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HALCYON GATE', x, y + st.radius + 32);
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('dock here to sell ore & refuel', x, y + st.radius + 48);
}

function drawPlanets(game, ctx, camX, camY) {
  for (const p of game.world.planets) {
    const x = p.x - camX;
    const y = p.y - camY;
    if (x < -160 || x > 1440 || y < -160 || y > 880) continue;
    if (p.ring) {
      ctx.strokeStyle = 'rgba(210, 200, 255, 0.45)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y, p.radius * 1.7, p.radius * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Atmosphere glow.
    const glow = ctx.createRadialGradient(x, y, p.radius * 0.8, x, y, p.radius * 1.5);
    glow.addColorStop(0, p.color + '44');
    glow.addColorStop(1, p.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, p.radius * 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Body with a light side and a dark side.
    const body = ctx.createRadialGradient(x - p.radius * 0.4, y - p.radius * 0.4, p.radius * 0.1, x, y, p.radius);
    body.addColorStop(0, p.color);
    body.addColorStop(1, p.color2);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface marks: a few darker patches, seeded by the planet's orbit.
    ctx.fillStyle = p.color2 + 'aa';
    for (let i = 0; i < 4; i++) {
      const a = p.orbitR * 0.01 + i * 1.7;
      const px = x + Math.cos(a) * p.radius * 0.45;
      const py = y + Math.sin(a * 1.3) * p.radius * 0.45;
      ctx.beginPath();
      ctx.arc(px, py, p.radius * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    // Scan ring for unscanned worlds.
    if (!p.scanned) {
      ctx.strokeStyle = 'rgba(255, 217, 122, 0.7)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, p.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Label.
    ctx.fillStyle = p.scanned ? '#cfe6ff' : '#ffe9a8';
    ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase(), x, y + p.radius + 20);
    ctx.font = '11px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#8fa3c8';
    const status = p.scanned
      ? (p.resource === 'fuel' ? 'surveyed · hydrogen ice' : p.ore > 0 ? `surveyed · ${Math.floor(p.ore)} ${p.resourceName.toLowerCase()} left` : 'surveyed · mined out')
      : 'unsurveyed — scan me';
    ctx.fillText(status, x, y + p.radius + 36);
  }
}

function drawAnomalies(game, ctx, camX, camY) {
  for (const a of game.world.anomalies) {
    const x = a.x - camX;
    const y = a.y - camY;
    if (x < -160 || x > 1440 || y < -160 || y > 880) continue;
    const pulse = 0.6 + 0.4 * Math.sin(game.time * 2 + a.x * 0.01);
    if (a.type === 'nebula') {
      const g = ctx.createRadialGradient(x, y, 0, x, y, a.radius * 1.6);
      g.addColorStop(0, a.hue + 'aa');
      g.addColorStop(1, a.hue + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, a.radius * 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.type === 'pulsar') {
      ctx.strokeStyle = a.hue;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - a.radius * 1.8, y);
      ctx.lineTo(x + a.radius * 1.8, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      // Wreck: a broken hull, two tilted plates.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.5);
      ctx.fillStyle = '#8a7a5e';
      ctx.fillRect(-26, -8, 52, 16);
      ctx.rotate(0.9);
      ctx.fillStyle = '#6a5e48';
      ctx.fillRect(-14, -6, 28, 12);
      ctx.restore();
    }
    ctx.fillStyle = a.hue;
    ctx.beginPath();
    ctx.arc(x, y, 7 * pulse + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = a.scanned ? '#cfe6ff' : '#ffe9a8';
    ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(a.name.toUpperCase(), x, y + a.radius + 22);
    ctx.font = '11px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText(a.scanned ? 'charted' : 'anomaly — scan me', x, y + a.radius + 38);
  }
}

function drawAsteroids(game, ctx, camX, camY) {
  ctx.fillStyle = '#7a6a58';
  for (const r of game.world.asteroids) {
    const x = r.x - camX;
    const y = r.y - camY;
    if (x < -40 || x > 1320 || y < -40 || y > 760) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r.rot);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = r.size * (0.75 + ((i * 37) % 10) / 28);
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(game, ctx, camX, camY) {
  for (const pt of game.particles) {
    const x = pt.x - camX;
    const y = pt.y - camY;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(x, y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWaypoint(game, ctx, camX, camY) {
  const wp = game.ship.waypoint;
  if (!wp) return;
  const x = wp.x - camX;
  const y = wp.y - camY;
  ctx.strokeStyle = '#57b7ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 20, y);
  ctx.lineTo(x + 20, y);
  ctx.moveTo(x, y - 20);
  ctx.lineTo(x, y + 20);
  ctx.stroke();
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COURSE SET', x, y - 24);
}

function drawShip(game, ctx, camX, camY) {
  const s = game.ship;
  const x = s.x - camX;
  const y = s.y - camY;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle);
  // Engine flame while thrusting.
  if (s.thrusting) {
    const flick = 14 + Math.random() * 10;
    const g = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    g.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept survey ship silhouette.
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#57b7ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a4e';
  ctx.fillRect(-13, -3, 3, 6);
  ctx.restore();

  // Brief flash while invulnerable after a collision.
  if (game.time < s.invulnerableUntil) {
    ctx.strokeStyle = 'rgba(255, 90, 78, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanRing(game, ctx, camX, camY) {
  const scan = game.scan;
  if (!scan.active) return;
  const b = scan.active;
  const x = b.x - camX;
  const y = b.y - camY;
  const r = b.radius + 26 + Math.sin(game.time * 6) * 4;
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 217, 122, 0.3)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${b.name.toUpperCase()}… ${Math.round(scan.progress * 100)}%`, x, y - r - 12);
}

function drawEdgeHint(game, ctx, camX, camY) {
  // Small markers for off-screen goals, kept inside a band clear of the HUD
  // panels (below the top bar and objective, left of the log panel).
  const s = game.ship;
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  const marks = [];
  for (const p of game.world.planets) if (!p.scanned) marks.push({ x: p.x, y: p.y, label: p.name, color: '#ffe9a8' });
  for (const a of game.world.anomalies) if (!a.scanned) marks.push({ x: a.x, y: a.y, label: a.name, color: '#ffe9a8' });
  marks.push({ x: game.world.station.x, y: game.world.station.y, label: 'Halcyon Gate', color: '#9fd8ff' });
  const drawn = [];
  for (const m of marks) {
    const sx = m.x - camX;
    const sy = m.y - camY;
    if (sx > -20 && sx < 1300 && sy > -20 && sy < 740) continue;
    const cx = Math.max(70, Math.min(1210, sx));
    const cy = Math.max(150, Math.min(650, sy));
    // Two goals in the same direction share one marker rather than printing
    // two labels on top of each other.
    if (drawn.some((d) => Math.hypot(d.x - cx, d.y - cy) < 45)) continue;
    drawn.push({ x: cx, y: cy });
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    // The log panel covers the right edge above y=360: dot only, no label there.
    if (!(cx > 920 && cy < 360)) ctx.fillText(m.label, cx, cy + 16);
  }
}
