// حلقة اللعبة: الحساب بخطوة ثابتة، والرسم بقدر ما يستطيع الجهاز.
export interface Stats { fps: number; worst: number; steps: number; dropped: number }

export class FixedClock {
  private left = 0;
  dropped = 0;                                   // ثوانٍ أُسقطت لأن الجهاز لم يلحق
  constructor(readonly step: number, readonly maxSteps: number) {}

  /** ينفّذ الخطوات المستحقة، ويعيد موضع الإطار بين آخر خطوتين (0 إلى 1). */
  advance(dt: number, tick: (dt: number) => void): number {
    this.left += dt;
    let n = 0;
    while (this.left >= this.step - 1e-9) {
      if (n++ === this.maxSteps) { this.dropped += this.left; this.left = 0; break; }
      tick(this.step); this.left -= this.step;
    }
    return Math.min(1, Math.max(0, this.left / this.step));
  }
}

export function startLoop(frame: (dt: number) => void, stats: Stats) {
  const control = { cap: 0 };                    // حد الإطارات للاختبار، 0 بلا حد
  let last = performance.now(), since = last, frames = 0, worst = 0;
  const run = (now: number) => {
    requestAnimationFrame(run);
    if (control.cap && now - last < 1000 / control.cap - 4) return;
    const dt = Math.max(0, now - last); last = now;
    if (dt < 1000) { frames++; worst = Math.max(worst, dt); }
    if (now - since >= 500) { stats.fps = frames * 1000 / (now - since); stats.worst = worst; frames = 0; worst = 0; since = now; }
    frame(Math.min(0.25, dt / 1000));            // بعد غياب طويل لا تقفز اللعبة
  };
  requestAnimationFrame(run);
  return control;
}
