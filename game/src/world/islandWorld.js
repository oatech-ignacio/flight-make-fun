import { buildTerrain } from './terrainMesh.js';
import { buildSky } from './skyWeather.js';
import { buildWater } from './waterSurface.js';
import { plantForests } from './forestInstances.js';
import { buildHarbour } from './harbourTown.js';
import { buildAirfields } from './runwayBuilder.js';

export function buildIslandWorld(scene) {
  const sky = buildSky(scene), terrain = buildTerrain(scene), water = buildWater(scene, sky.sun);
  const forests = plantForests(scene), harbour = buildHarbour(scene); buildAirfields(scene);
  return { terrain, forests, harbour, update(state, time, weather) { sky.update(state.pos, weather?.storm); water.update(time); } };
}
