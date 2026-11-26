import { clamp } from '../core/math.js';

export const AIRCRAFT = { mass: 620, wingArea: 15.4, thrust: 1850, fuelSeconds: 1380, stallAngle: .285, maxSpeed: 79 };
export function computeLift(airspeed, angleOfAttack, flaps = 0, altitude = 0) {
  const density = 1.225 * Math.exp(-Math.max(0, altitude) / 10000);
  const stalled = Math.abs(angleOfAttack) > AIRCRAFT.stallAngle;
  let coefficient = clamp(.32 + angleOfAttack * 4.8 + flaps * .17, -.8, 1.72);
  if (stalled) coefficient *= Math.max(.25, 1 - (Math.abs(angleOfAttack) - AIRCRAFT.stallAngle) * 3.3);
  const pressure = .5 * density * airspeed * airspeed;
  const lift = pressure * AIRCRAFT.wingArea * coefficient;
  return { lift, coefficient, pressure, stalled, density };
}
export function computeDrag(pressure, liftCoefficient, flaps, gear, damage) {
  const profile = .028 + flaps * .014 + (gear ? .018 : 0) + damage * .0007;
  const induced = .052 * liftCoefficient * liftCoefficient;
  return pressure * AIRCRAFT.wingArea * (profile + induced);
}
export function computeThrust(throttle, airspeed, fuel, damage) {
  return fuel > 0 ? throttle * AIRCRAFT.thrust * clamp(1 - airspeed / 145, .22, 1) * (1 - damage / 150) : 0;
}
