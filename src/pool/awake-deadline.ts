// A deadline that counts only the time the machine is awake.
//
// A plain setTimeout counts the time a laptop sleeps, so a page that was
// running when the lid closed failed on wake with "no page after 300 s"
// (bench/RESULTS.md, "All 461 ParseBench pages, both renders").

/** Interval between two checks of the clock. */
const TICK_MS = 1_000;
/**
 * A gap between two checks longer than this means the machine was asleep:
 * the pool's own process only waits on its workers, so its event loop is not
 * blocked this long while awake. Such a gap counts as one tick.
 */
const SLEEP_GAP_MS = 30_000;

export class AwakeDeadline {
  private awakeMs = 0;
  private last: number;
  private readonly timer: ReturnType<typeof setInterval>;

  /** `now` and `tickMs` are Date.now and TICK_MS except in this class's tests. */
  constructor(limitMs: number, onExpire: () => void, now: () => number = Date.now, tickMs = TICK_MS) {
    this.last = now();
    this.timer = setInterval(() => {
      const t = now();
      const gap = t - this.last;
      this.last = t;
      this.awakeMs += gap > Math.max(SLEEP_GAP_MS, tickMs * 3) ? tickMs : gap;
      if (this.awakeMs >= limitMs) {
        this.stop();
        onExpire();
      }
    }, tickMs);
  }

  stop(): void {
    clearInterval(this.timer);
  }
}
