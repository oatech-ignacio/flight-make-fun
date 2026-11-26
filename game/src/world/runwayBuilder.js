import * as T from 'three';
import { AIRFIELD, MOUNTAIN_STRIP } from './terrainHeight.js';
import { box, cylinder, canvasTexture, groundDecal, lightDot, material } from './meshHelpers.js';

function runwayTexture(number) {
  return canvasTexture(256, 2048, (c, w, h) => {
    c.fillStyle = '#394349'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) { const n = (i * 7919 % 999) / 999; c.fillStyle = `rgba(210,220,210,${n * .055})`; c.fillRect(i * 71 % w, i * 107 % h, 2, 3); }
    c.strokeStyle = '#e7e5d3'; c.lineWidth = 3; c.strokeRect(8, 14, w - 16, h - 28);
    c.fillStyle = '#faf2d7';
    for (let z = 260; z < h - 220; z += 105) c.fillRect(w / 2 - 3, z, 6, 52);
    for (const end of [0, 1]) {
      c.save(); if (!end) { c.translate(w, h); c.rotate(Math.PI); }
      for (let x = 23; x < w - 20; x += 21) c.fillRect(x, h - 131, 12, 96);
      c.font = 'bold 79px monospace'; c.textAlign = 'center'; c.fillText(end ? number : '09', w / 2, h - 160);
      c.fillRect(38, h - 420, 37, 90); c.fillRect(w - 75, h - 420, 37, 90); c.restore();
    }
    c.fillStyle = '#252d30'; c.globalAlpha = .26;
    for (let x = 112; x < 147; x += 7) c.fillRect(x, h - 450, 3, 230);
  });
}
export function buildRunway(scene, field = AIRFIELD, mountain = false) {
  const { x, y, z, width, length } = field, group = new T.Group(); scene.add(group);
  box(group, [width + 38, .7, length + 40], [x, y + .15, z], '#8a8d6a');
  const runway = groundDecal(group, width, length, x, y + .55, z, runwayTexture('27')); runway.material.transparent = false;
  for (let p = -length / 2; p <= length / 2; p += 42) {
    lightDot(group, x - width / 2 - 2, y + 1.2, z + p, '#fff0bb', 1.15);
    lightDot(group, x + width / 2 + 2, y + 1.2, z + p, '#fff0bb', 1.15);
  }
  for (let d = 30; d < 370; d += 38) {
    for (const side of [-10, 0, 10]) lightDot(group, x + side, y + 1.3, z + length / 2 + d, '#ffc78d', .9);
  }
  for (let j = 0; j < 8; j++) lightDot(group, x - width / 2 + j * width / 7, y + 1, z + length / 2 - 3, '#75ffb7', 1.25);
  for (let j = 0; j < 4; j++) { box(group, [2.5, 1.8, 2], [x - width - 7 - j * 4, y + 1.2, z + length * .28], '#333c40'); lightDot(group, x - width - 7 - j * 4, y + 2.3, z + length * .28 + 1.1, j < 2 ? '#ff5144' : '#fff7dd', .95); }
  if (mountain) return group;
  box(group, [150, .4, 380], [x - 110, y + .3, z - 130], '#5a6260');
  const yellow = canvasTexture(128, 512, c => { c.strokeStyle = '#e1bd55'; c.lineWidth = 3; c.beginPath(); c.moveTo(64, 0); c.lineTo(64, 512); c.stroke(); });
  groundDecal(group, 20, 400, x - 65, y + .65, z - 100, yellow);
  for (let i = 0; i < 3; i++) {
    box(group, [62, 23, 53], [x - 148, y + 11.5, z - 240 + i * 95], '#d3c7a2');
    box(group, [54, 17, 1], [x - 148, y + 8.7, z - 213 + i * 95], '#4d6466');
    const roof = box(group, [68, 3, 59], [x - 148, y + 24, z - 240 + i * 95], '#536967'); roof.rotation.z = .04;
  }
  box(group, [17, 37, 17], [x - 126, y + 18, z + 172], '#d8cbb3');
  box(group, [24, 9, 24], [x - 126, y + 41, z + 172], material('#5d9ea4', { metalness: .4, roughness: .25 }));
  box(group, [27, 2, 27], [x - 126, y + 47, z + 172], '#3f5258');
  cylinder(group, .4, .5, 15, [x - 126, y + 55, z + 172], '#ddd8bb');
  lightDot(group, x - 126, y + 63, z + 172, '#ff6350');
  cylinder(group, .35, .55, 15, [x + 56, y + 7.5, z + 180], '#d9d4b9');
  const sock = cylinder(group, 1.6, .7, 9, [x + 60, y + 14, z + 180], '#ef824f'); sock.rotation.z = Math.PI / 2 - .15;
  for (let i = 0; i < 8; i++) lightDot(group, x - 60, y + .7, z - 280 + i * 50, '#6ccfff', .65);
  return group;
}
export function buildAirfields(scene) { buildRunway(scene); buildRunway(scene, MOUNTAIN_STRIP, true); }
