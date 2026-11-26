import { formatTime, clamp } from '../core/math.js';
import { drawNavigationChart } from './navigationChart.js';
import { terrainHeight } from '../world/terrainHeight.js';

function panel(c, x, y, w, h) { c.fillStyle = 'rgba(8,29,36,.67)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(179,226,205,.25)'; c.lineWidth = 1; c.strokeRect(x, y, w, h); }
function text(c, label, x, y, size = 12, color = '#cce7ce', align = 'left') { c.fillStyle = color; c.font = `${size >= 25 ? '500 ' : ''}${size}px monospace`; c.textAlign = align; c.fillText(label, x, y); }
export function drawHeadingTape(c, heading, width) {
  const cx = width / 2; panel(c, cx - 190, 21, 380, 57);
  c.save(); c.beginPath(); c.rect(cx - 181, 22, 362, 56); c.clip();
  for (let i = -6; i <= 6; i++) {
    const base = Math.floor(heading / 10) * 10, x = cx + (base + i * 10 - heading) * 5;
    const h = ((base + i * 10) % 360 + 360) % 360;
    c.strokeStyle = '#b0d2b9'; c.beginPath(); c.moveTo(x, 59); c.lineTo(x, 66); c.stroke();
    text(c, h % 90 === 0 ? ['N', 'E', 'S', 'W'][h / 90] : h.toString().padStart(3, '0'), x, 46, 12, '#bfdcc3', 'center');
  }
  c.restore(); c.fillStyle = '#f3c87c'; c.beginPath(); c.moveTo(cx - 5, 70); c.lineTo(cx + 5, 70); c.lineTo(cx, 64); c.fill();
  panel(c, cx - 32, 77, 64, 25); text(c, `${Math.round(heading).toString().padStart(3, '0')}°`, cx, 95, 16, '#ffe0a1', 'center');
}
export function drawPitchLadder(c, state, w, h, cockpit) {
  c.save(); c.translate(w / 2, h * (cockpit ? .37 : .43)); c.rotate(-state.roll);
  c.strokeStyle = 'rgba(204,239,204,.7)'; c.lineWidth = 1.2;
  for (let degree = -20; degree <= 20; degree += 10) {
    const y = (state.pitch * 180 / Math.PI - degree) * 4.1;
    if (Math.abs(y) > 105) continue;
    const len = degree === 0 ? 95 : 47; c.beginPath(); c.moveTo(-len, y); c.lineTo(-18, y); c.moveTo(18, y); c.lineTo(len, y); c.stroke();
    if (degree) { text(c, `${degree}`, -len - 13, y + 4, 10, '#d2e8c5', 'right'); text(c, `${degree}`, len + 13, y + 4, 10, '#d2e8c5'); }
  }
  c.restore();
  const cy = h * (cockpit ? .37 : .43); c.strokeStyle = '#fce0a3'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(w / 2 - 37, cy); c.lineTo(w / 2 - 13, cy); c.lineTo(w / 2, cy + 7); c.lineTo(w / 2 + 13, cy); c.lineTo(w / 2 + 37, cy); c.stroke();
}
export function drawHud(canvas, run, cameraMode, input, hidden = false) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height; c.clearRect(0, 0, w, h); if (hidden) return;
  const s = run.state, cockpit = cameraMode === 'cockpit', speed = Math.round(s.speed * 1.944), alt = Math.round(s.pos.y * 3.281);
  drawHeadingTape(c, s.heading, w); drawPitchLadder(c, s, w, h, cockpit);
  const y = h * .38;
  panel(c, 29, y, 130, 134); text(c, 'IAS', 44, y + 25, 13, '#9ecbb7'); text(c, `${speed}`, 43, y + 72, 43, '#eff5d6'); text(c, 'KNOTS', 46, y + 95, 10, '#b3cbb7'); text(c, '50 ━  80 ━  110', 43, y + 120, 10, '#9bb99f');
  panel(c, w - 159, y, 130, 134); text(c, 'ALT', w - 144, y + 25, 13, '#9ecbb7'); text(c, alt.toLocaleString('en-US'), w - 144, y + 72, 36, '#eff5d6'); text(c, 'FEET MSL', w - 143, y + 95, 10, '#b3cbb7'); text(c, `AGL ${Math.round(Math.max(0, s.pos.y - Math.max(0, terrainHeight(s.pos.x, s.pos.z))) * 3.281)}`, w - 143, y + 120, 11, '#c2d8b8');
  const foot = h - 112;
  panel(c, 29, foot, 260, 74);
  for (const [label, value, by, color] of [['POWER', s.throttle * 100, foot + 24, '#e6ba73'], ['FUEL', s.fuel, foot + 54, s.fuel < 15 ? '#ff966f' : '#8fd8b3']]) {
    text(c, label, 43, by, 11, '#b8cbb5'); c.fillStyle = '#254449'; c.fillRect(95, by - 9, 120, 7); c.fillStyle = color; c.fillRect(95, by - 9, clamp(value, 0, 100) * 1.2, 7); text(c, `${Math.round(value)}%`, 272, by, 13, color, 'right');
  }
  const statsX = cockpit ? w - 460 : w / 2 - 212, statsY = cockpit ? 112 : h - 91;
  panel(c, statsX, statsY, 424, 53);
  const vs = Math.round(s.vel.y * 196.85 / 10) * 10;
  text(c, `VS ${vs >= 0 ? '+' : ''}${vs} FPM`, statsX + 17, statsY + 23, 13, '#c6e4c8');
  text(c, `${s.g.toFixed(1)} G`, statsX + 402, statsY + 23, 13, '#c6e4c8', 'right');
  text(c, `${s.gear ? '● GEAR DOWN' : '○ GEAR UP'}    FLAPS ${s.flaps * 15}°    HULL ${Math.round(100 - s.damage)}%`, statsX + 212, statsY + 43, 11, '#d7d9b2', 'center');
  if (!cockpit) {
    const mw = 166, mh = 153, mx = w - mw - 29, my = h - mh - 38; panel(c, mx - 3, my - 22, mw + 6, mh + 25); text(c, 'GOLDEN COAST / NAV', mx + 7, my - 7, 10, '#c6d4b5');
    c.save(); c.translate(mx, my); drawNavigationChart(c, mw, mh, run.mission, s, true); c.restore();
  }
  if (run.mission.route.length && run.mission.kind !== 'tour') {
    panel(c, 29, 181, 294, 65); text(c, `GATE ${Math.min(run.gate + 1, run.mission.route.length).toString().padStart(2, '0')} / ${run.mission.route.length.toString().padStart(2, '0')}`, 43, 207, 21, '#ffe0a0'); text(c, formatTime(run.elapsed), 307, 208, 22, '#e0f0d4', 'right'); text(c, `GOLD ${formatTime(run.mission.gold)}  /  SILVER ${formatTime(run.mission.silver)}`, 43, 232, 11, '#b5cfb3');
  } else { text(c, `${formatTime(run.elapsed)}  /  ${cameraMode.toUpperCase()}${input.mouseFlight ? ' / MOUSE FLIGHT' : ''}`, 42, 169, 11, '#c0d3b5'); }
  let warning = s.crashed ? 'AIRFRAME LOST' : s.stall ? 'STALL  ·  LOWER NOSE / ADD POWER' : s.speed > 76 ? 'OVERSPEED  ·  REDUCE POWER' : !s.fuel ? 'ENGINE OUT  ·  BEST GLIDE 65 KT' : s.fuel < 15 ? 'LOW FUEL  ·  PLAN YOUR LANDING' : s.pos.y - terrainHeight(s.pos.x, s.pos.z) < 45 && !s.gear ? 'TERRAIN  ·  GEAR UP' : '';
  if (warning) { panel(c, w / 2 - 213, 128, 426, 32); text(c, warning, w / 2, 150, 13, '#ffd08a', 'center'); }
}
