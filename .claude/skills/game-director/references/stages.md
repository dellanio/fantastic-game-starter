# What each stage leaves

Use the English headings and field labels in the templates. Write the actual observations in the project language. Every file ends with `Status: draft`, `approved` or, only unattended, `self-approved`. Keep a single Status line. Short is better: decisions and numbers, not reasoning.

## 1. `01-gdd.md`
The page of `one-page-gdd`. At most 60 lines; `stage.mjs` counts them.

## 2. `02-art-direction.md`
The reference image, saved in `docs/game/`, and the table element, technique, cost. Propose alternatives for missing techniques and obtain approval. Include one row per technique from the visual-gate realism guide, for example `| softShadows | required | The pier casts long shadows at dusk | `. Use required or na with a specific reason of at least 15 characters. Each exclusion needs a different explanation.

## 3. `03-scenes.md`
List the characters, vehicles, props and effects visible in each scene. Generate `docs/game/skills-plan.json` with `npm run skills:plan`. Suggestions come from the design, scene list and twelve decisions. Review all entries.

- Set use for optional specialists. A required skill cannot be disabled. Read the selected local SKILL.md. Set reason for every entry, including a distinct scene or camera reason per exclusion.
- For each selected skill by its numbered stage, fill artifact (existing nonempty file relative to project root) and test (what was checked and the actual observed result). Both reason and test need at least 15 characters. When reusing an artifact, give distinct observations for each skill. Example for one-page-gdd: artifact `docs/game/01-gdd.md`, test "Checked five exclusions and the timed defeat rule against the brief". Record stages 1 to 3 before starting stage 4.
- Keep source, version, required and stage as generated. Rerun after a skill changes and repeat its checks. For design changes archive the previous plan, regenerate it and reassess each decision. Never copy stale evidence. The version identifies the local SKILL.md.
- Run `npm run stage -- start N` for every transition. Use `npm run stage -- check N` to verify a draft before requesting approval. Earlier stages still require approval. A PASS verifies evidence structure. Review the actual work before approval.

## 4. `04-prototype.md`
- The question, copied from the design page.
- Use the exact line `Answer: yes` or `Answer: no` and a separate `Evidence: ...` line with the observed action (15 characters minimum). A no returns to design.
- Numbers worth keeping: speeds, distances, times.
- Where the prototype is, and that it will not be reused.

## 5. `05-assets.md`
An object without a ready model follows `object-modeling`: approved picture, model, comparison.
One row per `.glb`, in the columns already in the file. `npm run assets -- --plan` checks metadata. At stage 6 use `npm run assets -- --first-scene` and at stage 8 run `npm run assets` for all files. Match public model and audio paths and credits in CREDITS.md. Files without
a clear licence are not in the table and not in the game. Sound files follow `game-audio`: CC0, `public/audio`, credits written.

## 6. `06-vertical-slice.md`
How to run it, what one minute contains, what is still a stand-in. Real assets, real light, real people, sound.
Use the local `threejs-aaa-graphics-builder` for the scene and `threejs-aaa-vfx-builder` for effects. Prefer the local `threejs-materials`, `threejs-lighting`, `threejs-shaders` and `threejs-postprocessing` guides for WebGPU and TSL.
The loop and the feel numbers follow `gameplay-feel`. The HUD and the pause flow follow `realistic-hud`. Music, ambience
and effects follow `game-audio`.

## 7. `07-visual-gate.md`
Written by the script of `visual-gate`. An independent reviewer must examine the captures. Record the report path and result for visual-gate, get user approval and run `npm run stage -- start 8` before production.

## 8. `08-production.md`
What was built against the design page, item by item; what was cut and why;
errors in the console (none). Levels, medals and saved progress follow `game-progression`: `npm run bots` passes.
Graphics levels and frame time follow `performance-mobile`. Run the smoke of `playtest-qa` before calling the stage done. Feel, HUD and audio stay
under `gameplay-feel`, `realistic-hud` and `game-audio`.

## 9. `09-playtest.md`
The report of `playtest-qa`. For each person: machine, browser, where they stopped, what they did not understand, whether they tried again. Do not help while they
play. Then what was changed. An agent that plays the game finds errors, not fun: it does not count as a person.
Smoke, `npm run sim` and `npm run captura` run first. Quote a frame time only from `npm run perf` on a graphics card.

## 10. `10-release.md`
- `npm run build`, and the build opened from a server, not from the development one.
- Opened without cache on each permitted backend and verified the live context. Record selectors and fallback behavior per device.
- Smoke of `playtest-qa` on that build.
- Credits: every author of `05-assets.md` and of `public/audio`, visible in the game or on its page.
- Title, description and image for sharing.
- The address, and how to go back to the version before.

Publishing needs an explicit yes from the user, also in the unattended mode.
