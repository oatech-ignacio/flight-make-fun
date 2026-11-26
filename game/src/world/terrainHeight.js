import { fractal, smooth, mix } from '../core/math.js';

export const AIRFIELD = { x: -650, z: 430, y: 22, length: 1120, width: 44, heading: 0 };
export const MOUNTAIN_STRIP = { x: 400, z: -1860, y: 418, length: 440, width: 27, heading: 0 };
export function valleyCenter(z) { return 280 + 270 * Math.sin((z + 700) / 730); }
function hill(x, z, cx, cz, radius, height) { return height * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / radius ** 2); }
export function terrainHeight(x, z) {
  const shore = Math.sqrt(((x - 300) / 2380) ** 2 + ((z + 1200) / 3240) ** 2);
  const coast = 1 - shore + .052 * Math.sin(z / 260) + .038 * Math.sin(x / 190 + z / 380);
  let h = coast * 180 - 29;
  h += hill(x, z, -720, -2050, 790, 1250) + hill(x, z, 1500, -2250, 900, 1400) + hill(x, z, 1600, -650, 600, 510);
  h += (fractal(x / 240, z / 240) - .46) * Math.max(18, h * .42);
  const valley = 1 - smooth(130, 470, Math.abs(x - valleyCenter(z)));
  const riverFloor = 30 + Math.max(0, -z - 200) * .057;
  h = mix(h, Math.min(h, riverFloor), valley * smooth(-100, -650, z));
  for (const field of [AIRFIELD, MOUNTAIN_STRIP]) {
    const d = Math.max(Math.abs(x - field.x) / (field.width / 2 + 85), Math.abs(z - field.z) / (field.length / 2 + 80));
    h = mix(h, field.y, 1 - smooth(.9, 1.55, d));
  }
  const town = Math.max(Math.abs(x - 50) / 530, Math.abs(z - 480) / 390);
  h = mix(h, 27 + .006 * x, (1 - smooth(.8, 1.4, town)) * .95);
  const harbour = (1 - smooth(240, 340, Math.abs(x - 25))) * smooth(905, 970, z);
  h = mix(h, Math.min(h, -8), harbour);
  for (const [ix, iz, radius, peak] of [[-3000, -980, 380, 145], [-2700, 1050, 220, 65], [3040, 590, 350, 125]]) {
    const radial = Math.hypot((x - ix) / radius, (z - iz) / (radius * .72));
    if (radial < 1.4) h = Math.max(h, (1 - radial) * peak + (fractal(x / 110, z / 110) - .5) * 25 - 8);
  }
  return Math.max(-75, h);
}
export function runwayAt(x, z) {
  return [AIRFIELD, MOUNTAIN_STRIP].find(f => Math.abs(x - f.x) < f.width * .62 && Math.abs(z - f.z) < f.length / 2);
}
