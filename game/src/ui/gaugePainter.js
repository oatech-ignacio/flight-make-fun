import { clamp } from '../core/math.js';

export function drawGauge(c, x, y, radius, label, value, units, range, angle) {
  c.save(); c.translate(x, y); c.scale(1, 1.4);
  c.shadowColor = '#45d9c3'; c.shadowBlur = 9;
  c.fillStyle = '#0a171d'; c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0; c.strokeStyle = '#7a938d'; c.lineWidth = 5; c.stroke();
  c.strokeStyle = '#1a343b'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, radius - 7, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i <= 40; i++) {
    const a = (-220 + i * 7) * Math.PI / 180, outer = radius - 15, inner = outer - (i % 5 ? 6 : 13);
    c.strokeStyle = i > 33 ? '#d8a478' : '#aad7bc'; c.lineWidth = i % 5 ? 1.5 : 2.4; c.beginPath(); c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner); c.lineTo(Math.cos(a) * outer, Math.sin(a) * outer); c.stroke();
    if (i % 10 === 0) { c.fillStyle = '#b3cab1'; c.font = '11px monospace'; c.textAlign = 'center'; const n = range * i / 40; c.fillText(range >= 1000 ? (n / 1000).toFixed(n % 1000 ? 1 : 0) : Math.round(n), Math.cos(a) * (inner - 11), Math.sin(a) * (inner - 11) + 4); }
  }
  const a = angle ?? (-220 + clamp(value / range, 0, 1) * 280) * Math.PI / 180;
  c.strokeStyle = '#f0d9a0'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-Math.cos(a) * 12, -Math.sin(a) * 12); c.lineTo(Math.cos(a) * (radius - 23), Math.sin(a) * (radius - 23)); c.stroke();
  c.fillStyle = '#d7d9bb'; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill();
  c.textAlign = 'center'; c.font = 'bold 11px monospace'; c.fillStyle = '#8eafa5'; c.fillText(label, 0, -radius * .24);
  c.font = 'bold 17px monospace'; c.fillStyle = '#d6efc7'; c.fillText(`${Math.round(value)} ${units}`, 0, radius * .5);
  c.restore();
}
export function drawAttitudeGauge(c, x, y, r, state) {
  c.save(); c.translate(x, y); c.scale(1, 1.4); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip();
  c.fillStyle = '#1b424f'; c.fillRect(-r, -r, r * 2, r * 2); c.rotate(-state.roll); c.translate(0, state.pitch * r * 1.5);
  c.fillStyle = '#8b6947'; c.fillRect(-r * 2, 0, r * 4, r * 3); c.strokeStyle = '#eddbad'; c.lineWidth = 3; c.beginPath(); c.moveTo(-r * 2, 0); c.lineTo(r * 2, 0); c.stroke();
  c.lineWidth = 1; for (let j = -3; j <= 3; j++) if (j) { c.beginPath(); c.moveTo(-22, j * 19); c.lineTo(22, j * 19); c.stroke(); }
  c.restore(); c.save(); c.translate(x, y); c.scale(1, 1.4); c.strokeStyle = '#839a8b'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
  c.strokeStyle = '#ffcc73'; c.lineWidth = 4; c.beginPath(); c.moveTo(-45, 0); c.lineTo(-15, 0); c.lineTo(0, 8); c.lineTo(15, 0); c.lineTo(45, 0); c.stroke(); c.restore();
}
export function paintInstrumentPanel(c, state) {
  const w = c.canvas.width, h = c.canvas.height;
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#34434a'); bg.addColorStop(.5, '#15272f'); bg.addColorStop(1, '#0a171f'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = '#a4b8a5'; c.font = '18px monospace'; c.fillText('ASTER / SH-07', 32, 38); c.fillStyle = '#e4a85e'; c.fillText('SKYHAVEN AERO', 760, 38);
  const values = [[145, 164, 'AIRSPEED', state.speed * 1.944, 'KT', 160], [512, 164, 'ALTITUDE', state.pos.y * 3.281, 'FT', 6000], [695, 164, 'HEADING', state.heading, '°', 360], [877, 164, 'VERTICAL', state.vel.y * 196.85, 'FPM', 2000], [220, 366, 'ENGINE', state.throttle * 2400 + 450, 'RPM', 3000], [805, 366, 'FUEL', state.fuel, '%', 100]];
  for (const [x, y, label, v, unit, range] of values) drawGauge(c, x, y, 77, label, v, unit, range);
  drawAttitudeGauge(c, 329, 164, 77, state);
  c.fillStyle = '#08181e'; c.fillRect(361, 286, 302, 126); c.strokeStyle = '#5a7773'; c.strokeRect(361, 286, 302, 126);
  c.fillStyle = '#89e5c4'; c.font = '22px monospace'; c.fillText('COM  118.750', 382, 319); c.fillText('NAV  110.30', 382, 351); c.fillStyle = '#e8bc6f'; c.fillText(`GEAR ${state.gear ? 'DOWN' : ' UP '}  F${state.flaps}`, 382, 389);
  for (let i = 0; i < 8; i++) { c.fillStyle = i < 3 && state.gear ? '#9df3aa' : '#5d7268'; c.fillRect(390 + i * 33, 443, 20, 9); }
  for (const [x, y] of [[18, 18], [1004, 18], [18, 490], [1004, 490]]) { c.fillStyle = '#81928a'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.strokeStyle = '#162329'; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y); c.stroke(); }
}
