import * as T from 'three';

export function material(color, extras = {}) { return new T.MeshStandardMaterial({ color, roughness: .75, ...extras }); }
export function box(parent, size, position, mat, rotation = 0) {
  const mesh = new T.Mesh(new T.BoxGeometry(...size), typeof mat === 'string' ? material(mat) : mat);
  mesh.position.set(...position); mesh.rotation.y = rotation; parent.add(mesh); return mesh;
}
export function cylinder(parent, top, bottom, height, position, mat, sides = 12) {
  const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, height, sides), typeof mat === 'string' ? material(mat) : mat);
  mesh.position.set(...position); parent.add(mesh); return mesh;
}
export function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4; return texture;
}
export function groundDecal(parent, width, length, x, y, z, texture) {
  const mesh = new T.Mesh(new T.PlaneGeometry(width, length), new T.MeshStandardMaterial({ map: texture, transparent: true, roughness: .95, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}
export function lightDot(parent, x, y, z, color, radius = .65) {
  const dot = new T.Mesh(new T.SphereGeometry(radius, 6, 5), new T.MeshBasicMaterial({ color, toneMapped: false })); dot.position.set(x, y, z); parent.add(dot); return dot;
}
