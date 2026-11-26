import * as T from 'three';
import { box, cylinder, material } from '../world/meshHelpers.js';
import { paintInstrumentPanel } from '../ui/gaugePainter.js';

export function buildCockpit(aircraft) {
  const group = new T.Group(); aircraft.root.add(group); group.visible = false;
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
  const context = canvas.getContext('2d'), texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
  const dark = material('#1b3039', { roughness: .7 });
  box(group, [3.12, 1.2, .3], [0, .0, -1.65], dark);
  const panel = new T.Mesh(new T.PlaneGeometry(2.94, 1.08), new T.MeshBasicMaterial({ map: texture, toneMapped: false })); panel.position.set(0, .05, -1.48); group.add(panel);
  box(group, [3.25, .18, .65], [0, .69, -1.64], dark);
  for (const side of [-1, 1]) {
    const frame = cylinder(group, .035, .045, 2.35, [side * 1.32, 1.55, -1.64], '#5b6b68', 6); frame.rotation.z = side * .19; frame.rotation.x = -.18;
    box(group, [.15, .4, 2.7], [side * 1.43, .0, -.2], dark);
  }
  const yoke = new T.Mesh(new T.TorusGeometry(.23, .032, 7, 24, Math.PI * 1.6), dark); yoke.position.set(-.48, -.35, -.88); group.add(yoke);
  cylinder(group, .045, .05, .55, [-.48, -.53, -.88], '#72847c', 8);
  return { group, update(state) { if (group.visible) { paintInstrumentPanel(context, state); texture.needsUpdate = true; yoke.rotation.z = -state.controls.roll * .35; yoke.position.z = -.88 + state.controls.pitch * .07; } } };
}
