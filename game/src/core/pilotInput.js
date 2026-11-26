import { clamp } from './math.js';

export function createPilotInput(canvas, onAction) {
  const held = new Set(), pointer = { x: 0, y: 0 }, orbit = { yaw: .35, pitch: .2, distance: 28 };
  let mouseFlight = false, dragging = false;
  const actions = { KeyF: 'flaps', KeyG: 'gear', KeyC: 'camera', KeyP: 'pause', Escape: 'pause', KeyM: 'map', KeyR: 'restart', KeyX: 'mouse' };
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    held.add(e.code);
    if (!e.repeat && actions[e.code]) { if (e.code === 'KeyX') mouseFlight = !mouseFlight; onAction(actions[e.code]); }
  });
  window.addEventListener('keyup', e => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); dragging = false; });
  canvas.addEventListener('pointerdown', e => { dragging = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => dragging = false);
  canvas.addEventListener('pointermove', e => {
    pointer.x = (e.clientX / innerWidth - .5) * 2; pointer.y = (e.clientY / innerHeight - .5) * 2;
    if (dragging) { orbit.yaw -= e.movementX * .006; orbit.pitch = clamp(orbit.pitch + e.movementY * .005, -.18, 1.1); }
  });
  canvas.addEventListener('wheel', e => { orbit.distance = clamp(orbit.distance + e.deltaY * .015, 13, 65); }, { passive: true });
  const key = (...codes) => codes.some(k => held.has(k)) ? 1 : 0;
  return { orbit, held, get mouseFlight() { return mouseFlight; }, sample(sensitivity = 1) {
    return { pitch: clamp(((key('ArrowDown') - key('ArrowUp')) + (mouseFlight ? pointer.y : 0)) * sensitivity, -1, 1),
      roll: clamp(((key('ArrowLeft') - key('ArrowRight')) - (mouseFlight ? pointer.x : 0)) * sensitivity, -1, 1),
      rudder: key('KeyA', 'KeyQ') - key('KeyD', 'KeyE'), power: key('KeyW', 'ShiftLeft', 'ShiftRight') - key('KeyS', 'ControlLeft', 'ControlRight'), brake: !!key('KeyB', 'Space') };
  } };
}
