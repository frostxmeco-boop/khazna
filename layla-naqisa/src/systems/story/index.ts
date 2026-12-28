// القصة: جملة قصيرة عند كل معلم، مرة واحدة. نظام الأحداث الكامل في المرحلة 9.
import { TEXT } from '../../config/texts';
import { WALL_Z } from '../../config/world';
import type { Player } from '../player';

const PLACES = [
  { x: -14, z: 62, r: 13, text: TEXT.horseman },
  { x: 35, z: -28, r: 11, text: TEXT.graves },
  { x: -52, z: -8, r: 17, text: TEXT.jinn },
  { x: 0, z: WALL_Z, r: 16, wall: true, text: TEXT.wall },
];

export function makeStory(player: Player, caption: (text: string | null) => void) {
  const seen = new Set<object>(); let hideAt = 0, edgeAt = -99;
  const say = (text: string, t: number) => { caption(text); hideAt = t + 6; };
  return {
    update(t: number) {
      for (const p of PLACES) {
        const d = p.wall ? player.pos.z - WALL_Z : Math.hypot(player.pos.x - p.x, player.pos.z - p.z);
        if (d < p.r && !seen.has(p)) { seen.add(p); say(p.text, t); }
      }
      if (player.edge && t - edgeAt > 12) { edgeAt = t; say(TEXT.edge, t); }
      if (hideAt && t > hideAt) { hideAt = 0; caption(null); }
    },
  };
}
