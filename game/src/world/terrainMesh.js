import * as T from 'three';
import { terrainHeight } from './terrainHeight.js';
import { noise, smooth } from '../core/math.js';

export function buildTerrain(scene) {
  const geometry = new T.PlaneGeometry(11200, 11200, 260, 260);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.attributes.position, colors = [], color = new T.Color();
  const sand = new T.Color('#d6c18a'), grass = new T.Color('#6f884c'), forest = new T.Color('#365b43');
  const rock = new T.Color('#8e9290'), snow = new T.Color('#eef6ec');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = terrainHeight(x, z);
    p.setY(i, h);
    const slope = Math.hypot(terrainHeight(x + 20, z) - terrainHeight(x - 20, z), terrainHeight(x, z + 20) - terrainHeight(x, z - 20)) / 40;
    color.copy(sand).lerp(grass, smooth(3, 36, h));
    color.lerp(forest, smooth(70, 300, h) * .55 + noise(x / 170, z / 170) * .17);
    color.lerp(rock, smooth(.55, 1.15, slope) * .82 + smooth(550, 1000, h) * .45);
    color.lerp(snow, smooth(855 + noise(x / 160, z / 160) * 145, 1110, h));
    color.multiplyScalar(.89 + noise(x / 45, z / 45) * .19);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, flatShading: true }));
  mesh.receiveShadow = true; scene.add(mesh);
  return mesh;
}
