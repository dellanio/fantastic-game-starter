# What each stage leaves

Every file ends with `Status: draft`, `approved` or, only unattended, `self-approved`. Short is better: decisions and numbers, not reasoning.

## 1. `01-gdd.md`
The page of `one-page-gdd`. At most 60 lines; `stage.mjs` counts them.

## 2. `02-art-direction.md`
The reference image, saved in `docs/game/`, and the table element, technique, cost. What has no technique left the game.

## 3. `03-scenes.md`
What enters each scene: characters, vehicles, props and effects. No speed targets.

## 4. `04-prototype.md`
- The question, copied from the design page.
- `Answer: yes` or `Answer: no`, and what a player did that shows it.
- Numbers worth keeping: speeds, distances, times.
- Where the prototype is, and that it will not be reused.

## 5. `05-assets.md`
One row per `.glb`, in the columns already in the file. `npm run assets` checks it and prints the real size of each. Files without
a clear licence are not in the table and not in the game.

## 6. `06-vertical-slice.md`
How to run it, what one minute contains, what is still a stand-in. Real assets, real light, real people, sound.

## 7. `07-visual-gate.md`
Written by the script of `visual-gate`. The user approves it after looking at the captures.

## 8. `08-production.md`
What was built against the design page, item by item; what was cut and why;
errors in the console (none).

## 9. `09-playtest.md`
For each person: machine, browser, where they stopped, what they did not understand, whether they tried again. Do not help while they
play. Then what was changed. An agent that plays the game finds errors, not fun: it does not count as a person.

## 10. `10-release.md`
- `npm run build`, and the build opened from a server, not from the development one.
- Opened in a browser without cache, once with `?webgl`.
- Credits: every author of `05-assets.md`, visible in the game or on its page.
- Title, description and image for sharing.
- The address, and how to go back to the version before.

Publishing needs an explicit yes from the user, also in the unattended mode.
