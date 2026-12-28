// الحفظ: الآن يحفظ الموضع عند تحديث الصفحة فقط. الحفظ الحقيقي في المرحلة 11.
export interface Snapshot { x: number; z: number; facing: number; yaw: number; time: number }
interface Hot { data?: unknown; ready?(f: (d: unknown) => void): void; snapshot?(f: () => Snapshot): void }
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;

const valid = (d: unknown): d is Snapshot =>
  !!d && ['x', 'z', 'facing', 'yaw', 'time'].every(k => Number.isFinite((d as Record<string, unknown>)[k]));

export function restore(start: (saved: Snapshot | null) => void) {
  const go = (d: unknown) => start(valid(d) ? d : null);
  if (hot?.ready) hot.ready(go); else go(hot?.data);
}
export const keep = (take: () => Snapshot) => hot?.snapshot?.(take);
