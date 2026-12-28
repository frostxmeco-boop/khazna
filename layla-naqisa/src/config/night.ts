// ألوان الليلة عند ثلاث لحظات. 0 غروب، 0.5 منتصف الليل، 1 فجر.
// تغيير أولي للاختبار، والدورة الكاملة في المرحلة 4.
export interface Mood {
  at: number;
  top: string; mid: string; low: string; glow: string; ground: string;   // السماء
  fog: string; stars: number;
  cloudLit: string; cloudMid: string; cloudDark: string;
  sun: string; sunPower: number; skyFill: string; groundFill: string; fill: number; reflect: number;
  dust: string;
}
export const NIGHT = { minutes: 12, start: 0 };
export const MOODS: Mood[] = [
  { at: 0, top: '#1d2036', mid: '#6b4a62', low: '#c9826a', glow: '#ffb36b', ground: '#733c2f', fog: '#b0716a', stars: 0.75,
    cloudLit: '#ffb285', cloudMid: '#b0707c', cloudDark: '#40344e',
    sun: '#ffb27a', sunPower: 2.6, skyFill: '#a99ac4', groundFill: '#a8694f', fill: 1.9, reflect: 0.75, dust: '#e9b88e' },
  { at: 0.5, top: '#0a1022', mid: '#16233f', low: '#2b3d5c', glow: '#40587a', ground: '#141a28', fog: '#263650', stars: 1,
    cloudLit: '#6d86a8', cloudMid: '#33456a', cloudDark: '#121a30',
    sun: '#9fbbe6', sunPower: 1.25, skyFill: '#6f8cc0', groundFill: '#3d4058', fill: 1.15, reflect: 0.3, dust: '#8d9dba' },
  { at: 1, top: '#5a7390', mid: '#a3adb5', low: '#e2cfb8', glow: '#ffe3b8', ground: '#8a7463', fog: '#c6bbb0', stars: 0,
    cloudLit: '#fff0dc', cloudMid: '#d0c2bf', cloudDark: '#8e95a6',
    sun: '#ffe2bd', sunPower: 2.3, skyFill: '#c3d0e0', groundFill: '#b39680', fill: 2.1, reflect: 0.8, dust: '#e8d8c4' },
];
