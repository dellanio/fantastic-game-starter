---
name: one-page-gdd
description: Writes a one-page game design document of at most 60 lines for a 3D browser game, covering fantasy, core loop, pressure, defeat, ending and what is out of scope. Use when someone has a game idea to write down, asks for a GDD, design doc or one-pager, or wants to scope a Three.js or web 3D game before building it. Not for level layouts, story bibles or non-game documents.
---

# One-page GDD

Adapted from [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache-2.0): the question-first brief and the keep and kill signals.

One page, 60 lines at most, blank lines included. The limit is the method: a game that does not fit is not decided yet.

## Before writing

Take everything you can from what the user already said. Ask only when the answer would change the game, at most
three questions in one message. Otherwise decide, mark the line with `(assumed)` and go on.

## The six parts

Write to `docs/game/01-gdd.md`, starting from [references/template.md](references/template.md).

1. **Fantasy.** One sentence: who the player is and what it feels like. No features in it.
2. **Core loop.** Three to five verbs that repeat, with how long one turn lasts in seconds. If the player can win by
   doing nothing, or by one verb alone, it is not a loop.
3. **Pressure.** What gets worse if the player waits, as a number: a clock, a fuel level, a crowd closing in.
4. **Defeat.** The exact condition, what the player sees at that moment, and how many seconds until they can try again.
5. **Ending.** The exact condition for winning or finishing, and how long a full session takes.
6. **Out of scope.** At least five things a reasonable person would expect and will not get. This part protects the
   rest. "Nothing too complex" is not an exclusion; "no second level" is.

## Two lines that decide the project

- **The question.** The one thing the throwaway prototype has to answer, as a yes or no.
- **Keep if / kill if.** What a new player does, unprompted, that means keep; what means stop. Observable, not felt.

## Realism, stated early

Add one line with the place, the hour and the weather, because they decide light, ground and people. Then one line
with the most demanding moment on screen, such as "64 people on wet stone at sunset". That line is what the
scene is built around.

## Check before handing over

- 60 lines or fewer: `node -e "console.log(require('fs').readFileSync('docs/game/01-gdd.md','utf8').trimEnd().split('\n').length)"`
- All six parts there, and every number is a number.
- At least five concrete exclusions.
- Someone who reads only this page could say what the first ten seconds of play look like.

End the file with `Status: draft`. It becomes `Status: approved` when the user says so. In the unattended mode of
the `game-director` skill it becomes `Status: self-approved`, with a `## Self-review` section inside the 60 lines.

## Common failures

| Looks like | Do instead |
| --- | --- |
| A list of features | Cut to what serves the loop, move the rest to out of scope |
| "The player explores the world" | Name what the hands do and what is lost by standing still |
| Pressure that is only mood | Give it a number that moves |
| An ending left for later | Decide it now; it sets the size of everything |
