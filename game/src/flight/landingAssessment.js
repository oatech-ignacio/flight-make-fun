import { runwayAt, terrainHeight } from '../world/terrainHeight.js';
import { clamp, wrapAngle } from '../core/math.js';

export function assessTouchdown(state, impactSpeed) {
  const field = runwayAt(state.pos.x, state.pos.z);
  const centreline = field ? Math.abs(state.pos.x - field.x) : 999;
  const headingError = Math.min(Math.abs(wrapAngle(state.yaw)), Math.abs(wrapAngle(state.yaw - Math.PI)));
  const water = terrainHeight(state.pos.x, state.pos.z) < 1;
  const slopeX = (terrainHeight(state.pos.x + 4, state.pos.z) - terrainHeight(state.pos.x - 4, state.pos.z)) / 8;
  const slopeZ = (terrainHeight(state.pos.x, state.pos.z + 4) - terrainHeight(state.pos.x, state.pos.z - 4)) / 8;
  const terrainStrike = !field && (slopeX * state.vel.x + slopeZ * state.vel.z - state.vel.y) / Math.sqrt(1 + slopeX * slopeX + slopeZ * slopeZ) > 6;
  const unsafe = water || terrainStrike || !state.gear || impactSpeed > 7 || Math.abs(state.roll) > .55 || state.speed > 68;
  const damage = unsafe ? 100 : Math.max(0, impactSpeed - 2.1) * 15 + (field ? 0 : 27);
  const score = field && !unsafe ? Math.round(clamp(100 - impactSpeed * 7 - centreline * 1.2 - headingError * 40, 0, 100)) : 0;
  return { field, centreline, headingError, sink: impactSpeed, score, damage, unsafe,
    reason: water ? 'Ditching in open water' : terrainStrike ? 'Rising terrain collision' : !state.gear ? 'Gear-up landing' : impactSpeed > 7 ? 'Excessive sink rate' : Math.abs(state.roll) > .55 ? 'Wing strike on touchdown' : !field ? 'Off-airfield touchdown' : 'Runway touchdown' };
}
