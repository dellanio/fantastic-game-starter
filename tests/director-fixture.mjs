import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';

export function saveDesign(save) {
  save('01-gdd', `## Fantasy
Sail on open water
## Core loop
Steer, dodge, reach the pier
## Pressure
Only 60 seconds
## Defeat
Sink on collision
## Ending
Reach the pier
## Out of scope
- Humanoit
- Footsteps
- Fog effects
- Multiplayer
- Dialogue
## Prototype
- Question: Can players steer?
- Keep if: They reach the pier
- Kill if: They cannot turn`);
}

export function saveAssetList(save) {
  save('05-assets', '| Arquivo | Uso | Origem | Autor | Licença | Custo | OK | Primeira cena |\n' +
    '| --- | --- | --- | --- | --- | --- | --- | --- |\n| pier.glb | pier | Studio | Artist | CC0 | 0 | | sim |');
}

export function completePlan(folder) {
  const path = join(folder, 'skills-plan.json');
  const plan = JSON.parse(readFileSync(path, 'utf8'));
  for (const [name, entry] of Object.entries(plan.skills)) {
    entry.reason = 'Decision for the pier scene involving ' + name;
    entry.artifact = 'docs/game/03-scenes.md';
    entry.test = 'Observed pier scene test for ' + name;
  }
  writeFileSync(path, JSON.stringify(plan));
  return plan;
}
