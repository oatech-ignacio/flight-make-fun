import * as T from 'three';
import { box, cylinder, material, lightDot, canvasTexture } from '../world/meshHelpers.js';

function buildFuselage(mat) {
  const rings = [[-3.8, .35, .43, -.12], [-3, .67, .72, 0], [-1.8, .76, .79, 0], [0, .68, .69, 0], [1.5, .42, .43, .1], [3.4, .14, .2, .28], [4.3, .07, .1, .3]];
  const p = [], idx = [], sides = 12;
  for (const [z, rx, ry, y] of rings) for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2; p.push(Math.sin(a) * rx, Math.cos(a) * ry + y, z); }
  for (let r = 0; r < rings.length - 1; r++) for (let j = 0; j < sides; j++) { const a = r * sides + j, b = r * sides + (j + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return new T.Mesh(g, mat);
}
function wing(parent, side, paint, trim) {
  const shape = new T.Shape(); shape.moveTo(.5 * side, -1.7); shape.lineTo(6 * side, -.95); shape.lineTo(6.15 * side, .2); shape.lineTo(.5 * side, .6); shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, { depth: .12, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: .08, bevelThickness: .05 });
  geo.rotateX(Math.PI / 2); const mesh = new T.Mesh(geo, paint); mesh.position.y = -.05; parent.add(mesh);
  box(parent, [1.1, .08, 1.55], [side * 5.45, .1, -.35], trim);
  for (let i = 1; i <= 9; i++) box(parent, [.018, .02, 1.18], [side * (.6 + i * .53), .14, -.39], '#d5cbaf');
  const aileron = new T.Group(); aileron.position.set(side * 4.45, -.04, .48); box(aileron, [2.7, .09, .36], [0, 0, .12], paint); parent.add(aileron);
  const flap = new T.Group(); flap.position.set(side * 1.8, -.03, .53); box(flap, [2.3, .09, .36], [0, 0, .13], paint); parent.add(flap);
  const strut = cylinder(parent, .035, .035, 4.1, [side * 2.5, -.73, -.3], '#6a7878', 6); strut.rotation.z = side * 1.27;
  lightDot(parent, side * 6.12, .14, -.55, side < 0 ? '#ff4c3c' : '#65ffd1', .11);
  lightDot(parent, side * 6.1, .12, .08, '#fff6ce', .07);
  return { aileron, flap };
}
export function buildAircraft(scene) {
  const root = new T.Group(), exterior = new T.Group(); root.add(exterior); scene.add(root);
  const paint = material('#efe6cc', { metalness: .24, roughness: .38 }), trim = material('#d7743e', { metalness: .25, roughness: .38 }), dark = material('#263e46', { metalness: .25, roughness: .3 });
  const body = buildFuselage(paint); exterior.add(body);
  // The underbelly and cowling carry a continuous copper livery.
  const cowling = cylinder(exterior, .54, .57, 1.05, [0, -.08, -3.24], trim, 16); cowling.rotation.x = Math.PI / 2;
  for (let side of [-1, 1]) {
    box(exterior, [.02, .19, 4.9], [side * .55, -.24, -.25], trim);
    for (let i = 0; i < 5; i++) box(exterior, [.024, .12, .055], [side * .64, .03, -2.1 + i * .16], dark);
  }
  const canopy = new T.Mesh(new T.SphereGeometry(1, 18, 12), material('#6fadb7', { metalness: .52, roughness: .16, transparent: true, opacity: .64 }));
  canopy.position.set(0, .61, -.85); canopy.scale.set(.67, .73, 1.22); exterior.add(canopy);
  for (let z of [-1.6, -.55]) { const hoop = new T.Mesh(new T.TorusGeometry(.65, .032, 5, 24, Math.PI), dark); hoop.position.set(0, .56, z); exterior.add(hoop); }
  box(exterior, [.055, .055, 2.2], [0, 1.21, -.91], paint);
  const left = wing(exterior, -1, paint, trim), right = wing(exterior, 1, paint, trim);
  box(exterior, [3.6, .11, 1.0], [0, .31, 3.3], paint);
  const elevator = new T.Group(); elevator.position.set(0, .31, 3.75); box(elevator, [3.5, .1, .4], [0, 0, .15], trim); exterior.add(elevator);
  const finShape = new T.Shape(); finShape.moveTo(0, 0); finShape.lineTo(1.48, .12); finShape.lineTo(1.15, 1.9); finShape.lineTo(.5, 2.15); finShape.closePath();
  const fin = new T.Mesh(new T.ExtrudeGeometry(finShape, { depth: .1, bevelEnabled: false }), trim); fin.rotation.y = -Math.PI / 2; fin.position.set(.05, .35, 2.7); exterior.add(fin);
  const rudder = new T.Group(); rudder.position.set(0, 1.1, 4.1); box(rudder, [.11, 1.55, .34], [0, 0, 0], paint); exterior.add(rudder);
  const gear = new T.Group(); exterior.add(gear);
  const rubber = material('#202a2b', { roughness: .95 });
  for (const [x, z] of [[-1.14, .15], [1.14, .15], [0, -2.45]]) {
    const leg = cylinder(gear, .045, .07, 1.0, [x * .85, -1, z], '#727f7b', 8); leg.rotation.z = -x * .2;
    const wheel = new T.Mesh(new T.CylinderGeometry(.28, .28, .19, 16), rubber); wheel.rotation.z = Math.PI / 2; wheel.position.set(x, -1.54, z); gear.add(wheel);
    const hub = cylinder(gear, .12, .12, .21, [x, -1.54, z], '#c3c6b8'); hub.rotation.z = Math.PI / 2;
  }
  const prop = new T.Group(); prop.position.set(0, -.06, -3.83); exterior.add(prop);
  box(prop, [.16, 2.55, .07], [0, 0, 0], dark); box(prop, [2.55, .16, .07], [0, 0, 0], dark);
  const disc = new T.Mesh(new T.CircleGeometry(1.36, 40), new T.MeshBasicMaterial({ color: '#b1c4b5', side: T.DoubleSide, transparent: true, opacity: .17, depthWrite: false })); prop.add(disc);
  const spinner = cylinder(exterior, .01, .25, .48, [0, -.06, -4.02], paint); spinner.rotation.x = -Math.PI / 2;
  const registration = canvasTexture(512, 128, c => { c.clearRect(0, 0, 512, 128); c.fillStyle = '#274952'; c.font = 'bold 71px monospace'; c.fillText('SH · 07', 12, 87); });
  const label = new T.Mesh(new T.PlaneGeometry(2.2, .55), new T.MeshBasicMaterial({ map: registration, transparent: true, side: T.DoubleSide })); label.rotation.x = -Math.PI / 2; label.position.set(-3.7, .18, -.43); exterior.add(label);
  lightDot(exterior, 0, 2.6, 3.4, '#ff6441', .08);
  return { root, exterior, paint, trim, left, right, elevator, rudder, gear, prop, disc };
}
