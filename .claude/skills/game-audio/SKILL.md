---
name: game-audio
description: Adds music, ambience and sound effects to a realistic Three.js browser game with the Web Audio API, AudioListener and PositionalAudio from three/webgpu, first-gesture unlock, and volume or mute. Use when a game is silent, a sound does not play until a click, a 3D source is glued to the camera, volume or mute is missing, or CC0 audio must be found and credited. Not for paid generators, oscillator beeps as the finished mix, or HUD layout.
---

# Game audio

A realistic picture with a silent world reads as a prototype. Music, place and effects come from files, not from a
beep. The simulation never plays a sound: `src/sim` may raise a flag or an event id; `src/render` or a small audio
module beside it plays the file.

## Where the files come from

Use `sound-sources` to find, audition or create effects and sync video cues. Search before you make a sound. On this machine:

```bash
sh tools/arte.sh search "footstep stone" --kind sound
```

On a PC with the plugin, the `asset_*` tools of game-assets do the same search. Only CC0 enters. Copy the file to
`public/audio`. game-assets writes `ASSET_CREDITS.md`. Add the full project-relative path, source, author and CC0 licence to the `CREDITS.md` table. Check the original source yourself. Run `npm run assets -- --first-scene` at M1 and `npm run assets` at M3. Both modes check all shipped audio credits.

A paid generator, including ElevenLabs, needs the price and an explicit yes first. Oscillator beeps are a wiring test,
never the finished mix.

## Unlock, listener, buses

Browsers start `AudioContext` suspended. Resume it on the first pointer, key or touch, then start ambience.

```js
import { Audio, AudioListener, AudioLoader, PositionalAudio } from 'three/webgpu';

const listener = new AudioListener();
camera.add(listener);
const loader = new AudioLoader();

async function unlock() {
  if (listener.context.state === 'suspended') await listener.context.resume();
}
addEventListener('pointerdown', unlock, { once: true });
addEventListener('keydown', unlock, { once: true });
```

- One `AudioListener` on the camera.
- Music and ambience: `Audio` (not positional), looping, quieter than effects.
- A thing in the world: `PositionalAudio` parented to that object, with `setRefDistance` in metres.
- UI: `Audio`, no position.

`listener.setMasterVolume(0..1)` is the master. Keep music, ambience and effects on their own gain if the settings
screen needs three sliders. Mute sets master to 0 and remembers the last volume.

## Mix

| Bus | Level against a footstep | Note |
| --- | --- | --- |
| Effects | 1 | the hit, the step, the UI click |
| Ambience | about 0.4 | the place, looping, no melody that fights music |
| Music | about 0.35 | starts after unlock; ducks a little on a loud hit |

A sound that plays on every frame becomes a drone. Trigger from a change in the state the picture just read.

## Check before moving on

- First load is silent until a gesture; after the gesture, ambience is heard.
- Walk toward a positional source: it grows and moves with the camera.
- Volume and mute work on the settings screen of `realistic-hud`.
- Pause silences or ducks the world; resume restores it.
- Every file in `public/audio` has a line in `CREDITS.md`.
- Open with `?webgl`: same sounds, no error.

## Do not

- Import audio from a second copy of `three`. Use `three/webgpu`.
- Call `play()` before unlock and treat the thrown error as "audio is done".
- Leave a paid or non-CC0 file in `public/audio`.
- Drive playback from inside `src/sim`.
