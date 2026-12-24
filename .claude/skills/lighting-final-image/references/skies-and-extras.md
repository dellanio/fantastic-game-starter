# Skies and extras

Contents: choosing a sky, late afternoon, fog, ambient occlusion, antialiasing, indoor scenes.

## Choosing a sky

- [Poly Haven](https://polyhaven.com/hdris) skies are CC0. 2K weighs about 6 MB and is enough for light and reflections; a sharp
  background needs 4K, about 20 MB. Use 4K where the sky is seen clearly: there is no megabyte limit, only report the size.
- "Unclipped" skies keep the real power of the sun. `sunDirectionFromSky` needs the sun or its glow inside the picture.
- Turn the sky with `scene.backgroundRotation.y` and `scene.environmentRotation.y`, both with the same value, and turn the sun's `direction` with
  it. Then check that shadows still point away from the bright part of the sky.

## Late afternoon

Sun 8° to 25° above the horizon, colour near `0xffc890`, shadows two to seven times the height of things. Light the player from the
side or from behind; a sun behind the camera flattens everything.

## Fog

`scene.fogNode = fog(color, rangeFogFactor(near, far))` from `three/tsl`, in the colour of the sky near the horizon. Subtle: at 100 m the
building must still be readable. It separates planes better than any other effect at almost no cost.

## Ambient occlusion

`ao()` in `three/addons/tsl/display/GTAONode.js` runs on both backends. Not part of `createFinalImage`: without temporal
filtering it is grainy, and it takes GPU time that shadows use better. Bake occlusion into `aoMap` first. Add it only with time to spare.

## Antialiasing

`antialias: true` on the renderer gives four samples, also inside the final image. Thin wires still flicker: make them thicker far away.
FXAA (`three/addons/tsl/display/FXAANode.js`) is the cheap alternative, applied after the tone curve.

## Indoor scenes

The sky lights nothing through walls it does not know. Use one main light at the window or the lamp, baked light maps or an environment
taken inside the room, and at most two more lights without shadows.
