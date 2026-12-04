// ship.js — the survey ship SS Peregrine: thrust and drift physics, steering,
// fuel burn, hull damage, and the click-to-plot-course autopilot.

import { WORLD_W, WORLD_H } from './world.js';

export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, hull: 100, ore: 0, credits: 0, data: 0,
    thrusting: false, speed: 0, waypoint: null,
    invulnerableUntil: 0, stranded: false,
  };
}

const THRUST = 170;      // px per second squared
const TURN = 3.4;        // radians per second
const MAX_SPEED = 330;
const DRAG = 0.12;       // gentle drift decay per second
const FUEL_PER_SECOND = 4.5;

export function updateShip(ship, input, dt, now) {
  ship.thrusting = false;
  let wantThrust = false;

  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) wantThrust = true;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ship.angle -= TURN * dt;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ship.angle += TURN * dt;

  // Click-to-plot-course: the autopilot turns the ship toward the waypoint and
  // thrusts until it arrives, so long routes are one click instead of held keys.
  if (ship.waypoint) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 60) {
      ship.waypoint = null;
    } else {
      const targetAngle = Math.atan2(dy, dx);
      let diff = targetAngle - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-TURN * dt, Math.min(TURN * dt, diff));
      ship.angle += turn;
      if (Math.abs(diff) < 0.6) wantThrust = true;
    }
  }

  // S brakes hard; any manual steering key cancels the autopilot.
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) {
    ship.vx *= Math.max(0, 1 - 2.4 * dt);
    ship.vy *= Math.max(0, 1 - 2.4 * dt);
    ship.waypoint = null;
  }
  if (input.keys.has('KeyW') || input.keys.has('KeyA') || input.keys.has('KeyD')) ship.waypoint = null;

  if (wantThrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_PER_SECOND * dt);
  }

  // Drift: velocity decays only slightly, so the ship keeps gliding.
  ship.vx *= Math.max(0, 1 - DRAG * dt);
  ship.vy *= Math.max(0, 1 - DRAG * dt);
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > MAX_SPEED) {
    ship.vx = (ship.vx / sp) * MAX_SPEED;
    ship.vy = (ship.vy / sp) * MAX_SPEED;
  }
  ship.speed = Math.hypot(ship.vx, ship.vy);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The Reach has an edge: bounce softly off it rather than leaving the map.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (ship.fuel <= 0 && ship.speed < 15) ship.stranded = true;
}

export function damageShip(ship, amount, now) {
  if (now < ship.invulnerableUntil) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invulnerableUntil = now + 1.0;
  // A hard knock throws the ship off course.
  ship.vx = -ship.vx * 0.4 + (Math.random() - 0.5) * 60;
  ship.vy = -ship.vy * 0.4 + (Math.random() - 0.5) * 60;
  return true;
}
