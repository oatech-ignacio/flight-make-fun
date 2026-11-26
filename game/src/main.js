import { createRenderer } from './core/rendererSetup.js';
import { createPilotInput } from './core/pilotInput.js';
import { loadProgress, saveProgress, recordMedal } from './core/progressStore.js';
import { buildIslandWorld } from './world/islandWorld.js';
import { createFlightEffects } from './world/flightEffects.js';
import { buildAircraft } from './aircraft/asterAirframe.js';
import { buildCockpit } from './aircraft/cockpitPanel.js';
import { animateAircraft } from './aircraft/aircraftAnimator.js';
import { stepFlight } from './flight/flightDynamics.js';
import { MISSIONS } from './missions/missionCatalog.js';
import { startMission, advanceMission } from './missions/missionProgress.js';
import { createTargetRings } from './missions/targetRings.js';
import { createFlightCameras } from './camera/flightCameras.js';
import { createFlightAudio } from './audio/flightAudio.js';
import { drawHud } from './ui/hudRenderer.js';
import { createMissionMenu } from './ui/missionMenu.js';
import { showPause, showDebrief } from './ui/flightDialogs.js';
import { stageDeterministicScene } from './shots/deterministicScenes.js';

const $ = id => document.getElementById(id);
const { renderer, scene, camera, resize } = createRenderer($('view'));
const world = buildIslandWorld(scene), plane = buildAircraft(scene), cockpit = buildCockpit(plane);
const rings = createTargetRings(scene), effects = createFlightEffects(scene), cameras = createFlightCameras(camera), audio = createFlightAudio();
const progress = loadProgress(), shot = new URLSearchParams(location.search).get('shot');
let run = startMission(MISSIONS[2]), screen = 'menu', currentIndex = 0, shownResult = false, touchdownCount = 0;
let toastUntil = 0, accumulator = 0, last = performance.now(), frames = 0, renderTime = 0;
const input = createPilotInput($('view'), handleAction);
const menu = createMissionMenu($('menu'), progress, launch, resume);

function setFlightChrome(visible) { for (const id of ['brand', 'mission', 'help']) $(id).classList.toggle('hidden', !visible); }
function toast(message) { $('toast').textContent = message; $('toast').style.opacity = 1; toastUntil = performance.now() + 2300; }
function launch(index, aircraft = 'aster') {
  currentIndex = index; run = startMission(MISSIONS[index], aircraft); rings.setRoute(run.mission.route); cameras.setMode('chase');
  effects.reset(); shownResult = false; touchdownCount = 0; accumulator = 0; screen = 'flight';
  menu.hide(); $('pause').classList.add('hidden'); $('debrief').classList.add('hidden'); setFlightChrome(true);
  $('objective').textContent = run.mission.objective; $('brief').textContent = index === 0 ? 'F: FLAPS 15° · ROTATE 50 KT · THEN GEAR UP, FLAPS 0° · TURN LEFT TO SEA' : run.mission.kind === 'landing' ? 'RWY 27 · 1120 M · TARGET 60 KT · FLAPS 15° · GEAR DOWN' : run.mission.description;
  audio.start(); audio.setMuted(!progress.settings.audio);
  if (!shot) toast(index === 0 ? 'Welcome, pilot. W increases power. ↓ gently raises the nose.' : 'Your aircraft is trimmed. The coast is yours.');
}
function resume() { if (run.done) return launch(currentIndex, run.state.aircraft); screen = 'flight'; menu.hide(); $('pause').classList.add('hidden'); setFlightChrome(true); last = performance.now(); audio.start(); }
function showChart() { screen = 'menu'; $('pause').classList.add('hidden'); $('debrief').classList.add('hidden'); setFlightChrome(false); menu.show(currentIndex); }
function pause() {
  if (screen === 'pause') return resume();
  if (screen !== 'flight') return;
  screen = 'pause';
  showPause($('pause'), progress.settings, resume, () => { saveProgress(progress); audio.setMuted(!progress.settings.audio); }, showChart);
}
function handleAction(action) {
  if (action === 'pause') return pause();
  if (action === 'map') return screen === 'menu' ? resume() : showChart();
  if (screen !== 'flight') return;
  if (action === 'flaps') { run.state.flaps = (run.state.flaps + 1) % 3; toast(`FLAPS ${run.state.flaps * 15}°`); }
  if (action === 'gear') { run.state.gear = !run.state.gear; audio.event('gear'); toast(`LANDING GEAR ${run.state.gear ? 'DOWN' : 'UP'}`); }
  if (action === 'camera') toast(`${cameras.cycle().toUpperCase()} CAMERA`);
  if (action === 'restart') launch(currentIndex, run.state.aircraft);
  if (action === 'mouse') toast(`MOUSE FLIGHT ${input.mouseFlight ? 'ON' : 'OFF'}`);
}
function simulate(dt) {
  if (screen !== 'flight' || run.done) return;
  stepFlight(run.state, input.sample(progress.settings.sensitivity), dt, run.mission.weather, progress.settings.assist);
  advanceMission(run, dt);
  if (run.state.touchdownCount > touchdownCount) { audio.event('touchdown'); touchdownCount = run.state.touchdownCount; }
  for (const event of run.events.splice(0)) { audio.event(event); if (event === 'gate') toast(`GATE CLEAR · ${run.gate} / ${run.mission.route.length}`); }
  if (run.done && !shownResult) { shownResult = true; recordMedal(progress, run.mission.id, run.result); screen = 'debrief'; showDebrief($('debrief'), run, () => launch(currentIndex, run.state.aircraft), showChart); }
}
function fit() { resize(); $('hud').width = innerWidth; $('hud').height = innerHeight; }
window.addEventListener('resize', fit); fit();

if (shot) {
  const staged = stageDeterministicScene(shot); launch(MISSIONS.indexOf(staged.run.mission)); run = staged.run;
  rings.setRoute(run.mission.route); cameras.setMode(staged.camera); $('toast').style.opacity = 0;
  if (staged.menu) { screen = 'menu'; menu.setProgress({ ...progress, medals: { solo: 'gold', valley: 'silver', harbour: 'gold', cargo: 'bronze' }, scores: { solo: 96, valley: 82, harbour: 94, cargo: 64 } }); setFlightChrome(false); menu.show(1, true); }
} else { const staged = stageDeterministicScene('approach'); run = staged.run; rings.setRoute([]); setFlightChrome(false); menu.show(0); }

function frame(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  if (!shot) { accumulator += dt; while (accumulator >= 1 / 120) { simulate(1 / 120); accumulator -= 1 / 120; } if (screen === 'flight' || run.state.crashed) renderTime += dt; }
  else renderTime = 42;
  cameras.update(run.state, input.orbit, dt, !!shot);
  animateAircraft(plane, cockpit, run.state, cameras.mode, renderTime, !!shot);
  world.update(run.state, renderTime, run.mission.weather); rings.update(run, renderTime); effects.update(run.state, renderTime);
  renderer.render(scene, camera); drawHud($('hud'), run, cameras.mode, input, screen === 'menu');
  audio.update(run.state, screen !== 'flight');
  if (performance.now() > toastUntil) $('toast').style.opacity = 0;
  if (++frames > 5) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small inspection surface used by the local CDP smoke tests; flight uses the same fixed-step loop.
window.__game = {
  get state() { return run.state; }, get run() { return run; }, get screen() { return screen; }, launch, handleAction,
  step(seconds) { for (let i = 0; i < seconds * 120; i++) simulate(1 / 120); },
  snapshot() { const s = run.state; return { screen, mission: run.mission.id, pos: s.pos.toArray(), speed: s.speed, pitch: s.pitch, roll: s.roll, throttle: s.throttle, fuel: s.fuel, grounded: s.grounded, crashed: s.crashed, gate: run.gate, result: run.result }; },
};
