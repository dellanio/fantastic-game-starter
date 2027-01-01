// Pose of a weapon held in first person. No clock, no random: same inputs, same pose, whatever the frame rate.
import { MathUtils, Vector3 } from 'three/webgpu';

const SUB = 1 / 240; // springs advance in equal small steps, so 30 and 144 Hz agree

/**
 * Distances in metres, angles in radians, camera space (-Z is forward).
 * @param {object} [options]
 * @param {number[]} [options.hip]
 * @param {number[]} [options.aim]
 * @param {number} [options.stride] metres between two footfalls
 * @param {number} [options.aimTime] seconds to raise the sights
 * @param {number} [options.kick] push back of a shot, in metres
 * @param {number} [options.rise] turn up of a shot
 * @param {number} [options.stiffness] higher returns faster
 */
export function createViewmodel({ hip = [0.16, -0.17, -0.42], aim = [0, -0.075, -0.3], stride = 0.75, aimTime = 0.18, kick = 0.045, rise = 0.13, stiffness = 600 } = {}) {
  const damping = 2 * Math.sqrt(stiffness) * 0.72; // one small overshoot
  let recoil = 0, recoilSpeed = 0, swayX = 0, swayY = 0, raised = 0, walking = 0, rest = 0, wantX = 0, wantY = 0, target = 0, pace = 0;
  // Measured on this same spring, so `kick` and `rise` are the real maximum of one shot.
  let impulse = 1;
  { let x = 0, v = 1, top = 0; while (v > 0) { v += (-stiffness * x - damping * v) * SUB; x += v * SUB; top = Math.max(top, x); } impulse = 1 / top; }

  function advance() {
    recoilSpeed += (-stiffness * recoil - damping * recoilSpeed) * SUB;
    recoil += recoilSpeed * SUB;
    const follow = 1 - Math.exp(-14 * SUB);
    swayX += (wantX - swayX) * follow; swayY += (wantY - swayY) * follow;
    walking += (pace - walking) * (1 - Math.exp(-9 * SUB));
    raised = MathUtils.clamp(raised + Math.sign(target - raised) * Math.min(Math.abs(target - raised), SUB / aimTime), 0, 1);
  }

  return {
    /** Adds to what is left of the last shot, with a ceiling, so automatic fire climbs and does not explode. */
    fire(strength = 1) { recoilSpeed = Math.min(recoilSpeed + impulse * strength, impulse * 1.8); },
    /**
     * @param {{ dt: number, distance?: number, speed?: number, turn?: number[], aiming?: boolean, motion?: number }} input
     *   motion: 0 to 1, the option of the player. Recoil of the weapon stays readable at 0; the camera stays still.
     */
    update({ dt, distance = 0, speed = 0, turn = [0, 0], aiming = false, motion = 1 }) {
      target = aiming ? 1 : 0;
      pace = MathUtils.clamp(speed / 5, 0, 1);
      wantX = MathUtils.clamp(-turn[0] * 0.012, -0.035, 0.035);
      wantY = MathUtils.clamp(-turn[1] * 0.012, -0.03, 0.03);
      rest += Math.min(Math.max(dt, 0), 0.25);
      for (; rest >= SUB - 1e-9; rest -= SUB) advance();

      const ease = raised * raised * (3 - 2 * raised), calm = (1 - ease * 0.85) * motion * walking;
      const phase = (distance / stride) * Math.PI; // one footfall per half turn
      const side = Math.sin(phase) * 0.011 * calm, drop = Math.abs(Math.sin(phase)) * 0.009 * calm;
      // Roll arrives after the side movement: together they look like a boat.
      const roll = Math.sin(phase - 0.6) * 0.02 * calm;
      const sway = (1 - ease * 0.7) * motion, soft = 1 - ease * 0.35;
      return {
        position: [
          MathUtils.lerp(hip[0], aim[0], ease) + side + swayX * sway,
          MathUtils.lerp(hip[1], aim[1], ease) - drop + swayY * sway + recoil * kick * 0.25 * soft,
          MathUtils.lerp(hip[2], aim[2], ease) + recoil * kick,
        ],
        rotation: [recoil * rise * soft, swayX * sway * 1.5, roll],
        camera: [recoil * 0.012 * motion, 0, roll],
        aimed: ease,
        step: Math.floor(distance / stride),
      };
    },
  };
}

/**
 * Draws the weapon near the camera and small, so that it does not enter walls. Each point keeps its place on the screen.
 * `root` is a child of the camera without position or rotation; the arms go inside it.
 * @param {number} fov vertical field of view of the weapon, in degrees
 * @param {number} [depth] size against the real one; the nearest part must stay beyond camera.near
 */
export function fitWeapon(root, camera, fov, depth = 0.25) {
  const wide = widening(camera, fov);
  root.scale.set(wide * depth, wide * depth, depth);
}
const widening = (camera, fov) => Math.tan(MathUtils.degToRad(camera.getEffectiveFOV() / 2)) / Math.tan(MathUtils.degToRad(fov / 2));

/** Where the muzzle appears to be in the world at its full distance. `local` is its position inside `root`. */
export function muzzleWorld(local, camera, fov, target = new Vector3()) {
  const wide = widening(camera, fov);
  camera.updateWorldMatrix(true, false);
  return target.set(local.x * wide, local.y * wide, local.z).applyMatrix4(camera.matrixWorld);
}
