import assert from 'node:assert/strict';
import test from 'node:test';
import { AnimationMixer, LoopOnce } from 'three';
import { readAjian } from '../.claude/skills/character-movements/assets/motion.js';
import { selectTask } from '../.claude/skills/game-director/scripts/plan.mjs';

test('body motion routes separately from character appearance', () => {
  for (const task of ['movimentos de corpos', 'movimentos corporais', 'gestos', 'walk cycle', 'animação de personagens'])
    assert.ok(selectTask(task).includes('character-movements'),task);
  assert.ok(!selectTask('material da pele').includes('character-movements'));
});
const frame = (x, sign) => [x, 0.91, 1, ...Array(51).fill([0,0,0,sign]).flat()];
const data = {duration: 1, poses: [frame(0,1),frame(2,-1)], props:{box:{}}};
test('Ajian tracks animate the source skeleton in metres and retain original trajectory', () => {
  const {root,bones,clip,props} = readAjian(data);
  assert.equal(bones.length,51);
  assert.equal(root.getObjectByName('leftFoot').parent.name,'leftLowerLeg');
  assert.equal(clip.tracks.length,52);
  assert.equal(clip.tracks[1].values[7],1);
  assert.equal(props,data.props);
  const mixer = new AnimationMixer(root);
  mixer.clipAction(clip).setLoop(LoopOnce,1).play();
  mixer.update(0.5);
  assert.equal(root.position.x,1);
  const fixed = readAjian(data,{inPlace:true});
  assert.equal(fixed.clip.tracks[0].values[3],0);
  assert.ok(fixed.clip.tracks[0].values[4]>0.9);
  assert.equal(fixed.trajectory.translation[3],2);
});
test('Ajian rejects sparse, non-finite, malformed and unnormalized motion', () => {
  assert.throws(()=>readAjian({...data,grid:[0,40]}));
  for(const pose of [[],frame(NaN,1),frame(0,0),frame(0,2)])
    assert.throws(()=>readAjian({...data,poses:[pose,frame(0,1)]}));
});
