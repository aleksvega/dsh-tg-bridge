// How fast a turn is generating, measured over the time it spent generating.
//
// The number used to divide output tokens by the whole turn: tools, thinking and
// the minutes a provider went silent were all counted as if the model were busy
// in them. On a measured session that read 19 tok/s against 40 real and 121 on
// clean turns, and it sent a hunt for a slow provider that was never slow.
//
// A step is the unit that actually maps to a request: it opens at `step_start`
// and closes when the step's usage arrives. Everything between two steps is the
// turn's own work, and this clock stays stopped for it.
//
// Kept out of `progress.mjs` because that module renders and is at the 500-line
// ceiling; the arithmetic is testable on its own, so it should be.

/**
 * Average generation speed in tokens per second, or 0 when the window is too
 * short to mean anything: one token in one second is not a measurement.
 */
export function speedOf(outputTokens, ms) {
  if (!Number.isFinite(outputTokens) || outputTokens <= 0) return 0;
  if (!Number.isFinite(ms) || ms < 3000) return 0;
  return Math.round(outputTokens / (ms / 1000));
}

/**
 * Sums the time a turn spends waiting on tokens. `now` is injectable so the
 * arithmetic can be tested without waiting three seconds of real time.
 */
export function createGenerationClock(now = Date.now) {
  // -1 rather than 0 marks "no step running": a clock can legitimately be given
  // 0 as the current time, and `if (!opened)` would then drop that whole window.
  let opened = -1;
  let closed = 0;
  // A step that never reports usage must not erase its own window: starting the
  // next step closes the previous one first, so the total stays honest even when
  // the provider drops a status event mid-turn.
  const close = () => {
    if (opened < 0) return;
    closed += now() - opened;
    opened = -1;
  };
  return {
    /** A step asked the provider: from here the clock runs. */
    stepStart() {
      close();
      opened = now();
    },
    /** The step's tokens arrived; the rest of the turn is tools, not generation. */
    stepDone() {
      close();
    },
    /** Milliseconds spent generating so far, with the running step included. */
    ms() {
      return closed + (opened >= 0 ? now() - opened : 0);
    },
  };
}
