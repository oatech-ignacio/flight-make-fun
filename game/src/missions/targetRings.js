import * as T from 'three';
import { lightDot } from '../world/meshHelpers.js';

export function createTargetRings(scene) {
  const root = new T.Group(); scene.add(root); let rings = [];
  function clear() { root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); root.clear(); rings = []; }
  return { setRoute(route) {
    clear();
    route.forEach((gate, i) => {
      const group = new T.Group(); group.position.set(gate.x, gate.y, gate.z);
      const next = route[i + 1]; if (next) group.rotation.y = Math.atan2(next.x - gate.x, next.z - gate.z);
      const core = new T.Mesh(new T.TorusGeometry(gate.radius, 1.05, 7, 64), new T.MeshBasicMaterial({ color: '#ffd88b', toneMapped: false })); group.add(core);
      const halo = new T.Mesh(new T.TorusGeometry(gate.radius, 3.6, 7, 64), new T.MeshBasicMaterial({ color: '#ffc36c', transparent: true, opacity: .12, depthWrite: false, toneMapped: false })); group.add(halo);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; lightDot(group, Math.cos(a) * gate.radius, Math.sin(a) * gate.radius, 0, '#fff0b9', 1.4); }
      const arrow = new T.Mesh(new T.ConeGeometry(4, 11, 3), new T.MeshBasicMaterial({ color: '#ffdb9d', toneMapped: false })); arrow.rotation.z = Math.PI; arrow.position.y = gate.radius + 17; group.add(arrow);
      root.add(group); rings.push({ group, core, halo, arrow, index: i });
    });
  }, update(run, time) {
    for (const r of rings) { const passed = r.index < run.gate; r.group.visible = r.index >= run.gate - 1; r.core.material.color.set(passed ? '#82e0b6' : r.index === run.gate ? '#ffe0a2' : '#a7e9d1'); r.halo.material.opacity = .1 + Math.sin(time * 2) * .025; r.arrow.position.y = run.mission.route[r.index].radius + 17 + Math.sin(time * 2 + r.index) * 2; }
  }, root };
}
