import * as T from 'three';
import { seededRandom } from '../core/math.js';
import { terrainHeight } from './terrainHeight.js';
import { box, cylinder, material, lightDot, canvasTexture } from './meshHelpers.js';

export const LIGHTHOUSE = { x: -1410, z: -160, y: terrainHeight(-1410, -160) };
export function buildHarbour(scene) {
  const group = new T.Group(), random = seededRandom(15); scene.add(group);
  const walls = ['#e8ccab', '#d8c8aa', '#e0b997', '#c1c6b2', '#f2d5ad'];
  const windowMap = canvasTexture(128, 256, c => {
    c.fillStyle = '#d6c6a5'; c.fillRect(0, 0, 128, 256);
    for (let y = 24; y < 245; y += 49) for (let x = 14; x < 120; x += 34) { c.fillStyle = '#577078'; c.fillRect(x, y, 18, 25); c.fillStyle = '#efcc87'; c.fillRect(x + 2, y + 3, 6, 18); }
  });
  const windowMat = material('#fff3d6', { map: windowMap });
  for (let row = 0; row < 7; row++) for (let col = 0; col < 10; col++) {
    const x = -350 + col * 69 + random() * 13, z = 210 + row * 68, y = terrainHeight(x, z), h = 12 + random() * 34;
    box(group, [29 + random() * 15, h, 31], [x, y + h / 2, z], [material(walls[(row + col) % walls.length]), windowMat, windowMat, windowMat, windowMat, windowMat]);
    const roof = new T.Mesh(new T.ConeGeometry(31, 13, 4), material(row % 2 ? '#a86c50' : '#6c7976')); roof.rotation.y = Math.PI / 4; roof.scale.z = .82; roof.position.set(x, y + h + 5.5, z); group.add(roof);
  }
  for (let row = 0; row < 8; row++) box(group, [735, .35, 11], [-20, 28.8, 178 + row * 68], '#818778');
  for (let col = 0; col < 11; col++) box(group, [11, .35, 505], [-384 + col * 69, 28.8, 432], '#818778');
  // A coastal quay and breakwater anchor the settlement to the sea.
  box(group, [560, 24, 28], [20, 13, 930], '#b7ad93');
  for (let i = 0; i < 5; i++) {
    box(group, [13, 5, 125], [-190 + i * 99, 3, 1000], '#9f957b');
    for (let j = 0; j < 3; j++) {
      const x = -170 + i * 99, z = 965 + j * 33;
      const hull = cylinder(group, 9, 6, 30, [x, 3, z], '#e4d8b7', 6); hull.rotation.x = Math.PI / 2; hull.scale.z = .48;
      box(group, [7, 6, 12], [x, 8, z], '#f4e8ca'); cylinder(group, .25, .3, 17, [x, 17, z], '#d9c49c');
    }
  }
  box(group, [28, 8, 280], [335, 3, 990], '#a9aa94');
  const { x, y, z } = LIGHTHOUSE;
  cylinder(group, 10, 17, 66, [x, y + 33, z], '#eee2ba', 16);
  cylinder(group, 11, 12.5, 14, [x, y + 39, z], '#b56548', 16);
  cylinder(group, 14, 14, 3, [x, y + 67, z], '#4d6162', 16);
  cylinder(group, 9, 9, 13, [x, y + 75, z], material('#f8d39b', { emissive: '#e9a846', emissiveIntensity: .7 }), 12);
  cylinder(group, 0, 15, 12, [x, y + 87, z], '#496365', 12);
  lightDot(group, x, y + 76, z, '#fff1bd', 5);
  box(group, [29, 12, 24], [x + 28, y + 6, z], '#e2c8a1');
  return group;
}
