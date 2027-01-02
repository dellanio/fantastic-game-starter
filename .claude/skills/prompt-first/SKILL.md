---
name: prompt-first
description: Turn a loose request into a short technical prompt before any code is touched - files, root cause, exact PBR, physics or gameplay values and acceptance checks, one per item. Use first whenever someone asks to change, fix, improve or add anything in a game, even one line, or when an edit was refused with "Prompt first".
---

# Prompt first

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Two steps for every item, in this order. **Nothing in the game is edited from the words of the request.**

1. **Inspect.** Read the code that produces what the user sees, and open the reference picture.
2. **Write the brief.** One file, `docs/briefs/<item>.md`, precise enough for somebody who never saw the conversation. Then edit.

Where the lock is on (see the end), hooks enforce it in Claude Code and Codex: a game file that no open brief lists is refused, and the
turn does not end quietly when files changed through a script. Notes, `docs/`, `tests/`, `tools/` and `prototype/` are free.

## Split the request

"The street is dry, the gun is ugly and the jump is heavy" is three items and three briefs. One item is one cause or one visible
result. Inspect and brief one, build it, prove it, close it, then the next. If two items need the same file, say so in both.

## Write

```bash
node "${CLAUDE_SKILL_DIR}/scripts/brief.mjs" new wet-street "the street looks dry after the rain"
```

It names the skills of the subject: read them before filling the file. Headings stay in English, the content in the language of the user.

```markdown
# wet-street

Request: the street looks dry after the rain
Skills: water-wet-surfaces, threejs-materials
Reference: docs/referencias/street.jpg | dark asphalt, sharp lamp reflections only inside the puddles

## Files
- src/render/street.ts
- src/render/puddles.ts (new)

## Cause
Roughness is one constant for the whole street, so rain changes the colour and never the reflection.
- src/render/street.ts:42 `asphalt.roughness = 0.9;`

## Parameters
| What | Now | Change to |
| --- | --- | --- |
| roughness, damp asphalt | 0.9 | 0.45 |
| roughness, puddle | none | 0.05 |
| base colour when wet | x1 | x0.55 |

## Keep
- Sun direction, lane markings and the High graphics level

## Acceptance
- [ ] Lamps reflect only inside the puddles, in both backends | npm run captura -- street "camera=street", beside the reference
- [ ] The frame costs the same | npm run perf before and after, same camera

## Result
```

| Field | Good | Refused |
| --- | --- | --- |
| Reference | the picture and the difference seen against the game today | a path that does not exist, or a picture nobody described |
| Cause | the line of code, quoted, and why it gives this result | "the material is bad", or a quote that is not in the file |
| Parameters | a number, a name in code, or the exact text | "more realistic", "better" |
| Acceptance | a state somebody can see or measure, and the command | "looks good" |

- **Parameters by subject.** Surface: roughness, metalness, normal strength, texture size in metres, colour. Light: intensity, colour
  temperature, direction, exposure. Physics: mass, friction, gravity, speeds in metres per second, step. Gameplay: times in
  seconds, damage, distances, windows in steps. Interface: size, contrast, exact words.
- Values come from the code, the reference, a skill or a measurement. When one is a starting guess, write `0.45, to tune`.
- No picture and the item is visual: ask for one or make one with `object-modeling` when the look is undecided. Otherwise
  `none | reason`, with a capture of the game today as the "before".
- Something new has no cause: write where it connects and quote that line.

## Open, build, close

```bash
node "${CLAUDE_SKILL_DIR}/scripts/brief.mjs" open wet-street
node "${CLAUDE_SKILL_DIR}/scripts/brief.mjs" done wet-street
```

- Before `open`, show the user the short version: cause, main values, acceptance. Then go on. Stop only when a decision is theirs: money, a
  visible cut, or two readings of the request that lead to different work.
- `open` checks the file and says what is missing. Correct the brief, never the checker.
- A new message from the user closes the door again, so that the next loose request cannot use the last brief. For the same item run `open` again.
- Another file turned out to be needed: first write why under Cause, add it to Files, and `open` again.
- The cause was wrong: stop editing, correct Cause and Parameters, `open` again. Do not try values at random.
- Before `done`, run each acceptance check. Mark `[x]` for what was seen to pass and `[!]` for what failed or was not tested, and write
  the evidence under Result. Report every `[!]` to the user.
- Do not write through a shell, a script or another agent to get around a refusal. A helper agent receives the brief as its prompt.

## Where the lock is on

- **Project with its own copy of this skill** (the starter and games made from it): on by default in folders that look like a game: a design page,
  `docs/game`, `docs/briefs`, or `three` with a physics engine or the word game in its description. Only the user may turn it off, by creating an
  empty `.prompt-first-off` in the folder of the game.
- **Plugin:** off everywhere, except in a folder with the file `.prompt-first-on`. When the user asks for the lock in a game, run this from its folder.
  Never on your own initiative. Only the user removes the file.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/brief.mjs" on
```

Codex runs hooks only after the user approves them in `/hooks`, and again after each update. Without the lock the same two steps apply by hand.
