// وقت الليلة: يمزج ألوان اللحظات الثلاث ويطبقها على السماء والضوء.
import * as THREE from 'three';
import { MOODS, type Mood } from '../../config/night';

type Num = 'stars' | 'sunPower' | 'fill' | 'reflect';
type Hue = Exclude<keyof Mood, Num | 'at'>;
const NUMS: Num[] = ['stars', 'sunPower', 'fill', 'reflect'];
const HUES = Object.keys(MOODS[0]).filter(k => k !== 'at' && !NUMS.includes(k as Num)) as Hue[];

export type Blend = Record<Hue, THREE.Color> & Record<Num, number>;

export function makeNight() {
  const now = {} as Blend, b = new THREE.Color();
  for (const h of HUES) now[h] = new THREE.Color();
  function set(t: number) {
    let i = 0; while (i < MOODS.length - 2 && t > MOODS[i + 1].at) i++;
    const from = MOODS[i], to = MOODS[i + 1], k = THREE.MathUtils.smoothstep(t, from.at, to.at);
    for (const h of HUES) now[h].set(from[h]).lerp(b.set(to[h]), k);
    for (const n of NUMS) now[n] = from[n] + (to[n] - from[n]) * k;
    return now;
  }
  set(0);
  return { now, set };                           // الألوان كائنات ثابتة: من يحملها يرى التغيير مباشرة
}
