import * as T from 'three';
import { AIRFIELD } from '../world/terrainHeight.js';

export function createFlightState() {
  return {
    pos: new T.Vector3(AIRFIELD.x, AIRFIELD.y + 1.65, AIRFIELD.z + 460), vel: new T.Vector3(),
    pitch: 0, roll: 0, yaw: 0, pitchRate: 0, rollRate: 0, speed: 0, heading: 270,
    throttle: 0, fuel: 100, damage: 0, gear: true, flaps: 0, grounded: true,
    stall: false, aoa: 0, lift: 0, drag: 0, g: 1, brake: false, crashed: false,
    time: 0, distance: 0, lastLanding: null, touchdownCount: 0,
    controls: { pitch: 0, roll: 0, rudder: 0 }, aircraft: 'aster',
  };
}
export function setAirborne(state, x, y, z, speed = 36, yaw = 0) {
  state.pos.set(x, y, z); state.vel.set(-Math.sin(yaw) * speed, 0, -Math.cos(yaw) * speed);
  state.yaw = yaw; state.speed = speed; state.pitch = .035; state.throttle = .66; state.grounded = false;
}
