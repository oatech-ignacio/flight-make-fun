import { terrainHeight, AIRFIELD, MOUNTAIN_STRIP } from '../world/terrainHeight.js';

const BOUNDS = { left: -2800, right: 3300, top: -4350, bottom: 2050 };
let base;
export function chartPoint(x, z, w, h) { return [(x - BOUNDS.left) / (BOUNDS.right - BOUNDS.left) * w, (z - BOUNDS.top) / (BOUNDS.bottom - BOUNDS.top) * h]; }
function buildChartBase() {
  const canvas = document.createElement('canvas'); canvas.width = 430; canvas.height = 460;
  const c = canvas.getContext('2d'), image = c.createImageData(canvas.width, canvas.height);
  for (let j = 0; j < canvas.height; j++) for (let i = 0; i < canvas.width; i++) {
    const x = BOUNDS.left + i / canvas.width * (BOUNDS.right - BOUNDS.left), z = BOUNDS.top + j / canvas.height * (BOUNDS.bottom - BOUNDS.top);
    const h = terrainHeight(x, z), slope = (terrainHeight(x - 25, z - 25) - terrainHeight(x + 25, z + 25)) / 70;
    const shade = Math.max(.55, Math.min(1.3, .94 + slope * .25));
    let color = h < 0 ? [24, 67, 79] : h < 13 ? [190, 176, 129] : h < 150 ? [94, 126, 99] : h < 520 ? [72, 105, 89] : h < 870 ? [122, 135, 121] : [207, 216, 194];
    if (h > 20 && h % 80 < 9) color = color.map(v => v * .78);
    const k = (j * canvas.width + i) * 4; image.data[k] = color[0] * shade; image.data[k + 1] = color[1] * shade; image.data[k + 2] = color[2] * shade; image.data[k + 3] = 255;
  }
  c.putImageData(image, 0, 0); base = canvas;
}
export function drawNavigationChart(c, w, h, mission, state = null, mini = false) {
  if (!base) buildChartBase();
  c.clearRect(0, 0, w, h); c.drawImage(base, 0, 0, w, h);
  c.strokeStyle = 'rgba(183,212,190,.12)'; c.lineWidth = 1;
  for (let n = 1; n < 8; n++) { c.beginPath(); c.moveTo(w * n / 8, 0); c.lineTo(w * n / 8, h); c.moveTo(0, h * n / 8); c.lineTo(w, h * n / 8); c.stroke(); }
  if (mission?.route.length) {
    c.strokeStyle = '#f0bd72'; c.lineWidth = mini ? 1.2 : 2.4; c.setLineDash([6, 5]); c.beginPath();
    mission.route.forEach((p, i) => { const [x, y] = chartPoint(p.x, p.z, w, h); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.setLineDash([]);
    mission.route.forEach((p, i) => { const [x, y] = chartPoint(p.x, p.z, w, h); c.beginPath(); c.arc(x, y, mini ? 2 : 5, 0, 7); c.fillStyle = '#ffdda4'; c.fill(); if (!mini) { c.fillStyle = '#fff0c7'; c.font = '10px monospace'; c.fillText(i + 1, x + 8, y + 4); } });
  }
  for (const field of [AIRFIELD, MOUNTAIN_STRIP]) {
    const [x, y] = chartPoint(field.x, field.z, w, h); c.strokeStyle = '#fff1cc'; c.lineWidth = mini ? 2 : 4; c.beginPath(); c.moveTo(x, y - field.length / 6400 * h / 2); c.lineTo(x, y + field.length / 6400 * h / 2); c.stroke();
  }
  if (!mini) {
    c.font = 'bold 12px monospace'; c.fillStyle = '#f2e3bd';
    for (const [text, x, z] of [['GOLDEN COAST / 27', -620, 1140], ['SUMMIT STRIP / 27', MOUNTAIN_STRIP.x + 100, MOUNTAIN_STRIP.z + 150], ['COPPER LIGHT', -1770, -40], ['CROWN RIDGE', -1100, -2930], ['EMERALD RIVER', 200, -1060], ['PORT HAVEN', 40, 715]]) { const p = chartPoint(x, z, w, h); c.fillText(text, p[0], p[1]); }
    c.fillStyle = 'rgba(191,216,208,.55)'; c.font = 'italic 17px Georgia'; c.fillText('T H E   G O L D E N   S E A', 22, h * .85);
    c.font = '11px monospace'; c.fillStyle = '#b5c7b4'; c.fillText('N →', w - 45, 28); c.fillText('0 ━━━━━ 2 km', 22, h - 22);
  }
  if (state) {
    const [x, y] = chartPoint(state.pos.x, state.pos.z, w, h); c.save(); c.translate(x, y); c.rotate(-state.yaw); c.fillStyle = '#fff3b6'; c.shadowColor = '#ffc66f'; c.shadowBlur = 9; c.beginPath(); c.moveTo(0, -8); c.lineTo(5, 6); c.lineTo(0, 3); c.lineTo(-5, 6); c.closePath(); c.fill(); c.restore();
  }
}
