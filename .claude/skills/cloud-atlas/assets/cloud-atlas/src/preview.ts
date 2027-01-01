// Standalone WebGL2 preview adapted from Cloud Atlas App.tsx. See LICENSE.
import { CloudEngine } from './scene/CloudEngine';
import type { RenderParams } from './types';
import { DEFAULT_SKY_RECIPE, type SkyRecipe } from './sky/SkyRecipe';

export function previewSky(canvas: HTMLCanvasElement, overrides: Partial<SkyRecipe> = {}) {
  const recipe = {...DEFAULT_SKY_RECIPE, ...overrides};
  const params: RenderParams = {
    viewMode: 'skyscape',
    seed: recipe.seed,
    preset: 'midday',
    weatherRegime: recipe.regime,
    timeOfDay: recipe.timeOfDay,
    manualSun: recipe.manualSun,
    sunDragMode: false,
    autoFly: false,
    coverage: recipe.coverage,
    breaks: recipe.breaks,
    cloudType: recipe.cloudType,
    windSpeed: recipe.windSpeed,
    timelapsePlaying: false,
    timelapseProgress: 0.32,
    timelapseSpeed: 1,
    timelapseSyncSun: true,
    sunElevation: recipe.sunElevation,
    sunAzimuth: recipe.sunAzimuth,
    density: recipe.density,
    detail: recipe.detail,
    detailFreq: 1.0,
    wispyShear: 0.0,
    quality: 'medium',
    autoAdapt: true,
    resolutionScale: 1.0,
    cameraMode: 'orbit',
    turntable: false,
  };

  const engine = new CloudEngine(canvas, params, undefined, undefined, undefined, undefined, 'procedural');
  engine.applySkyRecipe(recipe);
  return engine;
}
