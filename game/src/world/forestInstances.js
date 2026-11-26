import * as T from 'three';
import { seededRandom } from '../core/math.js';
import { terrainHeight, AIRFIELD, MOUNTAIN_STRIP, valleyCenter } from './terrainHeight.js';

export function plantForests(scene) {
  const random = seededRandom(80), placements = [];
  for (let i = 0; i < 16000; i++) {
    const x = (random() - .5) * 5700 + 300, z = (random() - .5) * 7000 - 800, y = terrainHeight(x, z);
    if (y < 34 || y > 810 || Math.abs(x - valleyCenter(z)) < 27) continue;
    if ([AIRFIELD, MOUNTAIN_STRIP].some(f => Math.abs(x - f.x) < 160 && Math.abs(z - f.z) < f.length / 2 + 160)) continue;
    if (Math.abs(x) < 510 && z > 90 && z < 950) continue;
    if (Math.abs(terrainHeight(x + 12, z) - y) > 21) continue;
    placements.push([x, y, z, 6 + random() * 10, random()]);
  }
  const needles = new T.InstancedMesh(new T.ConeGeometry(1, 1, 6), new T.MeshStandardMaterial({ color: '#37664d', roughness: 1, flatShading: true }), placements.length * 2);
  const trunks = new T.InstancedMesh(new T.CylinderGeometry(.55, .8, 1, 5), new T.MeshStandardMaterial({ color: '#6c6246' }), placements.length);
  const dummy = new T.Object3D(), tint = new T.Color();
  placements.forEach(([x, y, z, h, r], i) => {
    dummy.position.set(x, y + h * .34, z); dummy.scale.set(1, h * .68, 1); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    for (let tier = 0; tier < 2; tier++) {
      dummy.position.set(x, y + h * (.64 + tier * .31), z); dummy.scale.set(h * (.32 - tier * .07), h * .9, h * (.32 - tier * .07)); dummy.rotation.y = r * 6; dummy.updateMatrix(); needles.setMatrixAt(i * 2 + tier, dummy.matrix);
      tint.setHSL(.36 + r * .035, .23 + r * .13, .19 + r * .07); needles.setColorAt(i * 2 + tier, tint);
    }
  });
  scene.add(needles, trunks);
  return { trees: placements.length, needles, trunks };
}
