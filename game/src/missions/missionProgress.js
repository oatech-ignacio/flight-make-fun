import { createFlightState, setAirborne } from '../flight/flightState.js';
import { terrainHeight, valleyCenter, MOUNTAIN_STRIP } from '../world/terrainHeight.js';
import { clamp } from '../core/math.js';

export function startMission(mission, aircraft = 'aster') {
  const state = createFlightState(); state.aircraft = aircraft; state.fuel = mission.fuel;
  if (mission.start === 'approach') { setAirborne(state, -650, 148, 1840, 32); state.flaps = 1; state.throttle = .38; state.pitch = -.035; state.vel.y = -2.6; }
  if (mission.start === 'valley') { const x = valleyCenter(-250); setAirborne(state, x, terrainHeight(x, -480) + 155, -230, 37); state.gear = false; }
  if (mission.start === 'cargo') { setAirborne(state, MOUNTAIN_STRIP.x, MOUNTAIN_STRIP.y + 182, MOUNTAIN_STRIP.z + 1010, 35); state.gear = false; }
  if (mission.start === 'coast') { setAirborne(state, -1250, 220, 900, 38); state.gear = false; }
  return { state, mission, gate: 0, elapsed: 0, score: 0, done: false, result: null, previous: state.pos.clone(), tookOff: false, events: [] };
}
export function advanceMission(run, dt) {
  const s = run.state, m = run.mission; run.elapsed += dt;
  if (run.done) return;
  if (s.crashed) return finishMission(run, false, 0, s.lastLanding?.reason || 'Airframe lost');
  if (s.fuel <= 0 && s.grounded && s.speed < 2) return finishMission(run, false, 0, 'Fuel exhausted before completing the sortie');
  const gate = m.route[run.gate];
  if (gate) {
    // Segment-to-centre distance catches gates even when a frame crosses the ring plane.
    const dx = s.pos.x - run.previous.x, dy = s.pos.y - run.previous.y, dz = s.pos.z - run.previous.z;
    const t = clamp(((gate.x - run.previous.x) * dx + (gate.y - run.previous.y) * dy + (gate.z - run.previous.z) * dz) / Math.max(.0001, dx * dx + dy * dy + dz * dz), 0, 1);
    const distance = Math.hypot(run.previous.x + dx * t - gate.x, run.previous.y + dy * t - gate.y, run.previous.z + dz * t - gate.z);
    if (distance < gate.radius) { run.gate++; run.score += 100; run.events.push('gate'); }
  }
  if (!s.grounded) run.tookOff = true;
  if (m.kind === 'takeoff' && s.pos.y > 155 && run.tookOff) finishMission(run, true, Math.round(clamp(120 - run.elapsed * .5 - s.damage, 0, 100)), 'First solo complete — you earned your wings');
  if (['rings', 'race'].includes(m.kind) && run.gate === m.route.length) finishMission(run, true, Math.round(clamp(100 - Math.max(0, run.elapsed - m.gold) * .6 - s.damage, 0, 100)), 'Every gate cleared');
  if (['landing', 'cargo', 'tour'].includes(m.kind) && s.lastLanding && (m.kind !== 'tour' || run.gate > 0)) {
    const correct = s.lastLanding.field === m.field;
    finishMission(run, correct, correct ? s.lastLanding.score : 0, correct ? m.kind === 'cargo' ? 'Supplies delivered to Summit Strip' : 'Welcome home to Golden Coast' : 'Touchdown away from the assigned airfield');
  }
  run.previous.copy(s.pos);
}
export function finishMission(run, success, score, reason) {
  const medal = !success ? 'none' : score >= 85 ? 'gold' : score >= 65 ? 'silver' : 'bronze';
  run.done = true; run.result = { success, score, medal, reason, elapsed: run.elapsed, landing: run.state.lastLanding, fuel: run.state.fuel, damage: run.state.damage };
  run.events.push(success ? 'complete' : 'crash');
  return run.result;
}
