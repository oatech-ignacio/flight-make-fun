import { AIRCRAFT, computeLift, computeDrag, computeThrust } from './aerodynamics.js';
import { assessTouchdown } from './landingAssessment.js';
import { terrainHeight } from '../world/terrainHeight.js';
import { clamp, wrapAngle } from '../core/math.js';

export function stepFlight(s, input, dt, weather = {}, assistance = true) {
  if (s.crashed) { s.time += dt; return; }
  s.time += dt;
  s.throttle = clamp(s.throttle + input.power * dt * .34, 0, 1);
  s.controls.pitch += (input.pitch - s.controls.pitch) * Math.min(1, dt * 7);
  s.controls.roll += (input.roll - s.controls.roll) * Math.min(1, dt * 7);
  s.controls.rudder += (input.rudder - s.controls.rudder) * Math.min(1, dt * 6);
  s.brake = input.brake;
  const windX = (weather.crosswind || 0) + (weather.storm ? Math.sin(s.time * 1.8) * 3 : 0);
  const airX = s.vel.x - windX, airZ = s.vel.z;
  const horizontal = Math.hypot(airX, airZ), airspeed = Math.hypot(horizontal, s.vel.y);
  const path = Math.atan2(s.vel.y, Math.max(1, horizontal));
  const authority = clamp(airspeed / 27, .2, 1.35);
  s.rollRate += (s.controls.roll * .95 * authority - s.rollRate * 3.5) * dt;
  s.pitchRate += (s.controls.pitch * .66 * authority - s.pitchRate * 3.0) * dt;
  s.roll = clamp(s.roll + s.rollRate * dt, -1.35, 1.35);
  s.pitch = clamp(s.pitch + s.pitchRate * dt, -.75, .85);
  if (!s.grounded && assistance) {
    const pressure = .5 * 1.225 * Math.max(400, airspeed * airspeed) * AIRCRAFT.wingArea;
    const trimAlpha = clamp((AIRCRAFT.mass * 9.81 / (pressure * Math.max(.4, Math.cos(s.roll))) - .32 - s.flaps * .17) / 4.8, -.02, .16);
    const safePath = airspeed < 28 ? Math.min(path, (airspeed - 25) * .018) : path;
    if (Math.abs(input.pitch) < .05) s.pitch += (safePath + trimAlpha - s.pitch) * dt * (airspeed < 25 ? 2.2 : 1.0);
    if (Math.abs(input.roll) < .05) s.roll *= 1 - dt * .045;
  }
  if (s.grounded) {
    s.roll *= Math.max(0, 1 - dt * 8); s.pitch = clamp(s.pitch, -.015, .22);
    s.yaw += (s.controls.rudder * .5 + s.controls.roll * .2) * dt * clamp(airspeed / 10, 0, 1);
  } else {
    s.yaw += (9.81 * Math.tan(clamp(s.roll, -1.1, 1.1)) / Math.max(22, airspeed) + s.controls.rudder * .17) * dt;
  }
  s.yaw = wrapAngle(s.yaw); s.heading = ((270 - s.yaw * 180 / Math.PI) % 360 + 360) % 360;
  s.aoa = s.pitch - path;
  const aero = computeLift(airspeed, s.aoa, s.flaps, s.pos.y);
  s.lift = aero.lift; s.drag = computeDrag(aero.pressure, aero.coefficient, s.flaps, s.gear, s.damage);
  s.stall = !s.grounded && (aero.stalled || airspeed < 20);
  s.g = clamp(s.lift / (AIRCRAFT.mass * 9.81), -2, 6);
  const thrust = computeThrust(s.throttle, airspeed, s.fuel, s.damage);
  const fX = -Math.sin(s.yaw), fZ = -Math.cos(s.yaw), mass = AIRCRAFT.mass;
  // Lift is perpendicular to the velocity in the vertical plane, then banked.
  const liftVertical = s.lift * Math.cos(s.roll) * Math.cos(path);
  const liftHorizontal = -s.lift * Math.cos(s.roll) * Math.sin(path);
  let ax = fX * (thrust * Math.cos(s.pitch) + liftHorizontal) / mass;
  let az = fZ * (thrust * Math.cos(s.pitch) + liftHorizontal) / mass;
  const speedSafe = Math.max(1, airspeed);
  ax -= s.drag * airX / speedSafe / mass;
  az -= s.drag * airZ / speedSafe / mass;
  let ay = (liftVertical + thrust * Math.sin(s.pitch) - s.drag * s.vel.y / speedSafe) / mass - 9.81;
  if (s.grounded) {
    const friction = (input.brake ? 5.8 : .24) * clamp(horizontal, 0, 1);
    ax -= s.vel.x / Math.max(1, horizontal) * friction; az -= s.vel.z / Math.max(1, horizontal) * friction;
    const along = s.vel.x * fX + s.vel.z * fZ;
    s.vel.x += (fX * along - s.vel.x) * Math.min(1, dt * 6); s.vel.z += (fZ * along - s.vel.z) * Math.min(1, dt * 6);
    if (liftVertical > mass * 9.81 * .91 && s.pitch > .055 && horizontal > 23) { s.grounded = false; s.vel.y = 1.4; s.pos.y += .2; }
    else { ay = 0; s.vel.y = 0; }
  } else {
    // Coordinated-turn sideslip correction follows the heading without teleporting velocity.
    const along = horizontal;
    ax += (fX * along + windX - s.vel.x) * .75;
    az += (fZ * along - s.vel.z) * .75;
    if (s.stall) { s.roll += Math.sin(s.time * 31) * dt * .07; s.pitch -= dt * .035; }
    if (weather.storm) ay += Math.sin(s.time * 2.1) * .65;
  }
  s.vel.x += ax * dt; s.vel.y += ay * dt; s.vel.z += az * dt;
  if (s.grounded && s.vel.length() < .14 && s.throttle < .05) s.vel.set(0, 0, 0);
  s.pos.addScaledVector(s.vel, dt); s.speed = Math.hypot(s.vel.x - windX, s.vel.y, s.vel.z);
  s.distance += Math.hypot(s.vel.x, s.vel.z) * dt;
  s.fuel = Math.max(0, s.fuel - (.011 + s.throttle * .065) * dt * (s.aircraft === 'courier' ? .86 : 1));
  if (s.speed > AIRCRAFT.maxSpeed) s.damage += (s.speed - AIRCRAFT.maxSpeed) * dt * .25;
  const ground = Math.max(.8, terrainHeight(s.pos.x, s.pos.z)) + (s.gear ? 1.65 : .7);
  if (s.pos.y <= ground) {
    if (!s.grounded) {
      s.lastLanding = assessTouchdown(s, Math.max(0, -s.vel.y)); s.damage += s.lastLanding.damage; s.touchdownCount++;
      if (s.lastLanding.unsafe || s.damage >= 100) s.crashed = true;
    }
    s.pos.y = ground; s.vel.y = 0; s.grounded = true;
    if (s.crashed) s.vel.multiplyScalar(.04);
  }
  if (s.damage >= 100 || Math.abs(s.pos.x) > 15000 || Math.abs(s.pos.z) > 15000) s.crashed = true;
}
