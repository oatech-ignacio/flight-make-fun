import { MISSIONS } from '../missions/missionCatalog.js';
import { startMission } from '../missions/missionProgress.js';
import { setAirborne } from '../flight/flightState.js';

// Scene poses use the actual mission, world meshes, aircraft and live instrument renderer.
// No screenshot-only geometry, image backdrops or post-render image edits are involved.
export function stageDeterministicScene(name) {
  const index = name === 'cockpit' || name === 'rings' || name === 'map' ? 1 : 2;
  const run = startMission(MISSIONS[index]), s = run.state;
  if (name === 'approach' || !['cockpit', 'rings', 'map'].includes(name)) {
    setAirborne(s, -633, 139, 1515, 32, .012); s.roll = -.10; s.flaps = 1; s.gear = true; s.throttle = .36; s.vel.y = -1.9; s.fuel = 38; run.elapsed = 154;
  } else {
    const gateIndex = name === 'rings' ? 2 : 0, gate = run.mission.route[gateIndex];
    setAirborne(s, gate.x - 18, gate.y - 4, gate.z + (name === 'cockpit' ? 148 : 128), 42, -.095);
    s.roll = name === 'rings' ? .16 : -.035; s.gear = false; s.flaps = 0; s.throttle = .73; s.fuel = 64; run.gate = gateIndex; run.elapsed = name === 'rings' ? 24 : 8;
  }
  s.heading = ((270 - s.yaw * 180 / Math.PI) % 360 + 360) % 360;
  s.time = run.elapsed; s.controls.roll = s.roll; s.g = 1 / Math.cos(s.roll);
  run.previous.copy(s.pos);
  return { run, camera: name === 'cockpit' ? 'cockpit' : 'chase', menu: name === 'map' };
}
