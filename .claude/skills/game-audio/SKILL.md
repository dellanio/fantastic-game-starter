---
name: game-audio
description: Make sound work in the game - silence, sound only after a click, volume, mute, 3D position, loops with a click, mixing and levelling files. Use when the game is mute, a sound is too loud or comes from the wrong place. To find or create the sound file use sound-sources.
---

# Game audio

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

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

## Prepare the files

Cut, level and measure with one table instead of by hand. It needs `ffmpeg`. Sources stay in `source/audio`.

```json
{ "out": "../../public/audio", "items": [
  { "id": "sea", "from": "sea.wav", "start": 12, "length": 40, "kind": "bed" },
  { "id": "engine-1", "from": "engine.wav", "start": 3, "length": 4, "kind": "loop" },
  { "id": "step-1", "from": "step.wav", "start": 0.8, "length": 0.4, "kind": "shot" } ] }
```

```bash
npm run sons -- source/audio/sounds.json
```

| Kind | For | Leaves | Target |
| --- | --- | --- | --- |
| bed | sea, rain, city | stereo `.m4a` | -23 LUFS |
| loop | engine, wind, generator | mono `.flac`, joined end | -18 LUFS |
| shot | step, hit, click | mono `.m4a` | peak -3 dBFS |

Gain is fixed, without a compressor. It warns about a clipped source, a probable click at the loop and a source that ends early, and then exits
with 1. AAC adds a short silence at the ends: play two copies of a bed, the second starting 1 s before the first ends.

It measures and does not hear. Give the user a page with one button per final sound and let a person choose.

- A sound that repeats often needs 4 to 8 takes, never the same twice in a row, with about 3% of pitch variation.
- An engine is three or four loops at different speeds, mixed by speed. One loop played faster sounds like a mosquito.
- Rain heard from inside a car is another recording, not a quieter one.
- Limit voices, about 32 on a computer and 16 on a phone, and drop the quietest. Decode everything before play.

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
- `npm run sons` ends with 0, and a person listened to the result.
- Every file in `public/audio` has a line in `CREDITS.md`.
- Open with `?webgl`: same sounds, no error.

## Do not

- Import audio from a second copy of `three`. Use `three/webgpu`.
- Call `play()` before unlock and treat the thrown error as "audio is done".
- Leave a paid or non-CC0 file in `public/audio`.
- Drive playback from inside `src/sim`.

## Sources

Adapted from [roqueribeiro/criar-jogos](https://github.com/roqueribeiro/criar-jogos) (MIT): kinds, loudness targets and the loop joining of `prepare.mjs`.
