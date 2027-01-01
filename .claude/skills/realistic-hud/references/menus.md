# Menus and settings of a whole game

## Flow

Loading with real progress and a retry, start, level choice, how to play, settings, pause, result, credits. One screen at a
time, each with a visible way out. The live scene is the background of the start screen: panel on one side, world on the other.

- One strong button. With saved progress it is Continue and says where it leads. Without, Play.
- Something new shows a mark inside the choice it belongs to, not on the first screen.
- The result names what was reached, what was missing and the next step, from `outcome` of `game-progression`.
- Show the user three or more numbered layouts over a real capture before coding. They must differ in structure, not only in colour.

## Settings

Groups: Picture, Graphics, Camera, Sound, Controls, Game, Accessibility, Language, Credits. A small game joins them in five.
Copy [the settings module](../assets/settings.js) and [the controls module](../assets/controls.js) to `src/`.

```js
const settings = createSettings({
  graphics: { group: 'Graphics', label: 'Graphics', default: 'high', options: ['auto', 'low', 'medium', 'high'],
    effect: 'Sharpness, shadows and reflections', cost: 'The heaviest option' },
  cameraShake: { group: 'Camera', label: 'Camera shake', default: 1, min: 0, max: 1, effect: 'Movement of the camera on impacts' },
  music: { group: 'Sound', label: 'Music', default: 0.7, min: 0, max: 1, effect: 'Volume of the music' },
}, { storage: localStorage, key: 'my-game.settings' });
```

- Each row has a name, a value, one sentence about what changes, its cost, and its own way back to the default.
- An option must change the picture or the game. Write a test that proves it.
- Unavailable stays visible, disabled, with the reason. What only works after reopening says so and offers the button.
- While a slider moves, the panel lets the scene be seen.
- Changing the graphics level never changes brightness, colour, camera or accessibility. Levels are in `performance-mobile`.

## Controls

Keyboard, touch and gamepad end in the same `Input` of `src/sim`. The menus work with all three, with a visible focus. Changing a
key that is in use names the action that has it. Losing the gamepad during play opens the pause. Icons follow the last device used.

## Accessibility

| Option | What it does |
| --- | --- |
| Reduced motion | no shake, no bob, short fades. Starts on when `prefers-reduced-motion` asks |
| Flashes | lightning and explosions without rapid flashing |
| Text size | at least 100%, 125% and 150%, without cutting a word |
| Subtitles | speech and important sounds, with who or what makes them |
| Colour | team, danger and goal also differ in shape or icon |
| Hold or toggle | no essential action requires holding a button |

## Sizes

`npm run test:graphics` repeats the HUD checks at 320, 375, 768, 1024 and 1440 pixels wide and, for phones, at 393x659, 375x553,
360x640, 844x390 and 667x375. Phone sizes also require targets of 44 px. Give each screen an address parameter and check it with
`node .claude/skills/playtest-qa/scripts/smoke.mjs "screen=settings"`.
Check the longest language, not only the first one.
