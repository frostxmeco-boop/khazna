// جسم يونس في محرك الفيزياء: كبسولة تتحرك وتصعد الدرج وتنزلق بمحاذاة الجدران، وأسئلة عن المكان حولها.
import type RAPIER_NS from '@dimforge/rapier3d-compat';
import { BODY } from '../../config/player';

type V = { x: number; y: number; z: number };
export interface Hit { distance: number; nx: number; ny: number; nz: number }
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

export function makeCharacter(R: typeof RAPIER_NS, world: RAPIER_NS.World) {
  const half = (h: number) => (h - BODY.skin) / 2 - BODY.radius, middle = (h: number) => BODY.skin + (h - BODY.skin) / 2;
  let height = BODY.stand;
  const me = world.createCollider(R.ColliderDesc.capsule(half(height), BODY.radius));
  const control = world.createCharacterController(BODY.skin);
  control.enableAutostep(BODY.step, BODY.stepDepth, false);
  control.enableSnapToGround(BODY.snap);
  control.setMaxSlopeClimbAngle(BODY.slope * Math.PI / 180);
  control.setMinSlopeSlideAngle(BODY.slope * Math.PI / 180);

  const FIXED = R.QueryFilterFlags.ONLY_FIXED, down = { x: 0, y: -1, z: 0 };
  // للفحص أصغر قليلاً من الجسم، فلا يُحسب التلامس اصطداماً
  const tests = new Map([BODY.stand, BODY.low].map(h => [h, new R.Capsule(half(h) - 0.02, BODY.radius - 0.03)]));
  const ball = new R.Ball(1), moved = { x: 0, y: 0, z: 0, grounded: false };

  function ray(from: V, dir: V, max: number): Hit | null {
    const h = world.castRayAndGetNormal(new R.Ray(from, dir), max, true, FIXED, undefined, me);
    return h && { distance: h.timeOfImpact, nx: h.normal.x, ny: h.normal.y, nz: h.normal.z };
  }
  return {
    get height() { return height; },
    setHeight(h: number) { height = h; me.setHalfHeight(half(h)); },
    /** ينقل الجسم من موضع القدمين at بمقدار الإزاحة، ويعيد ما تحركه فعلاً */
    move(at: V, x: number, y: number, z: number) {
      me.setTranslation({ x: at.x, y: at.y + middle(height), z: at.z });
      control.computeColliderMovement(me, { x, y, z });
      const m = control.computedMovement();
      moved.x = m.x; moved.y = m.y; moved.z = m.z; moved.grounded = control.computedGrounded();
      me.setTranslation({ x: at.x + m.x, y: at.y + m.y + middle(height), z: at.z + m.z });
      return moved;
    },
    /** هل يتسع المكان لجسم بهذا الطول؟ */
    fits: (x: number, y: number, z: number, h: number) =>
      !world.intersectionWithShape({ x, y: y + middle(h) + 0.03, z }, UPRIGHT, tests.get(h)!, undefined, undefined, me),
    ray,
    /** ارتفاع السطح تحت نقطة، أو null إن لم يوجد ضمن المدى. إن بدأ الفحص داخل جسم صلب يعيد null */
    floor(x: number, y: number, z: number, above: number, below: number) {
      const h = ray({ x, y: y + above, z }, down, above + below);
      return h && h.distance > 0 ? y + above - h.distance : null;
    },
    /** كم تقطع كرة على هذا الخط قبل أن تصطدم؟ */
    sweep(from: V, dir: V, max: number, radius: number) {
      ball.radius = radius;
      const h = world.castShape(from, UPRIGHT, dir, ball, 0, max, true, FIXED, undefined, me);
      return h ? h.time_of_impact : max;
    },
  };
}
export type Character = ReturnType<typeof makeCharacter>;
