import * as T from 'three';
import { seededRandom } from '../core/math.js';

export function createFlightEffects(scene) {
  const random = seededRandom(981), root = new T.Group(); scene.add(root);
  const geometry = new T.IcosahedronGeometry(1, 1), particles = [];
  for (let i = 0; i < 45; i++) {
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: '#f4ad60', transparent: true, opacity: 0, depthWrite: false })); root.add(mesh);
    particles.push({ mesh, vx: (random() - .5) * 11, vz: (random() - .5) * 11, rise: 3 + random() * 8, offset: random() * 3 });
  }
  let crashTime = -1;
  return { reset() { crashTime = -1; root.visible = false; }, update(state, time) {
    if (!state.crashed) { root.visible = false; return; }
    if (crashTime < 0) crashTime = time;
    root.visible = true; root.position.copy(state.pos);
    const age = time - crashTime;
    for (const p of particles) { const t = (age + p.offset) % 5; p.mesh.position.set(p.vx * t * .4, p.rise * t, p.vz * t * .4); p.mesh.scale.setScalar(1.5 + t * 2.6); p.mesh.material.opacity = (1 - t / 5) * .45; p.mesh.material.color.set(t < .6 ? '#ffb257' : '#464b4b'); }
  } };
}
