// "Почему так долго" needs a number, and the number has to be the right one.
//
// It used to be output tokens over the whole turn. Measuring a real session
// (134 turns, 3.57M output tokens, 52 hours of turn time of which 25 were
// generation) showed the card saying 19 tok/s while the provider streamed at 40
// averaged and 121 on clean turns: the tools and the minutes a provider went
// silent were being counted as if the model were thinking in them.
//
// The clock below counts only the windows a step spends producing tokens, so the
// arithmetic is tested with a fake clock instead of a three-second wait.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progressPanel } from '../chat/panel.mjs';
import { t } from '../core/i18n.mjs';
import { createGenerationClock, speedOf } from '../turn/speed.mjs';

test('the speed is shown next to the clock, in the topic language', () => {
  const ru = progressPanel({ lang: 'ru', seconds: 42, final: false, speed: 37 });
  assert.match(ru.plain, /42 с · 37 т\/с/);
  const en = progressPanel({ lang: 'en', seconds: 42, final: true, speed: 37 });
  assert.match(en.plain, /42 s · 37 tok\/s/);
});

test('no measurement means no number, not a zero', () => {
  const bare = progressPanel({ lang: 'ru', seconds: 5, final: false, speed: 0 });
  assert.doesNotMatch(bare.plain, /т\/с/);
  assert.doesNotMatch(progressPanel({ lang: 'ru', seconds: 5 }).plain, /т\/с/);
});

test('tokens over seconds, and nothing for a window too short to mean anything', () => {
  assert.equal(speedOf(1200, 12000), 100);
  assert.equal(speedOf(600, 3000), 200);
  assert.equal(speedOf(600, 2999), 0, 'one token in one second is not a measurement');
  assert.equal(speedOf(0, 10000), 0);
  assert.equal(speedOf(NaN, 10000), 0);
});

test('the clock counts generating time and stops for the tools', () => {
  let now = 0;
  const clock = createGenerationClock(() => now);
  // A step generates for four seconds, then a tool runs for a minute.
  clock.stepStart();
  now = 4000;
  clock.stepDone();
  now = 64000;
  assert.equal(clock.ms(), 4000, 'the minute in the tool is not generation');
  // The next step is still running: its time counts while it runs.
  clock.stepStart();
  now = 66000;
  assert.equal(clock.ms(), 6000);
  now = 70000;
  clock.stepDone();
  assert.equal(clock.ms(), 10000);
  assert.equal(speedOf(1000, clock.ms()), 100);
});

test('a turn that spends its minutes in tools reports the model, not the turn', () => {
  let now = 0;
  const clock = createGenerationClock(() => now);
  let tokens = 0;
  // Twelve steps of one second each, 100 tokens per step, with ten seconds of
  // tool work between them; the turn as a whole runs for about two minutes.
  for (let i = 0; i < 12; i++) {
    clock.stepStart();
    now += 1000;
    tokens += 100;
    clock.stepDone();
    now += 10000;
  }
  const wall = now / 1000;
  assert.equal(wall, 132);
  assert.equal(speedOf(tokens, clock.ms()), 100, 'the provider was streaming at 100');
  assert.equal(speedOf(tokens, wall * 1000), 9, 'dividing by the turn is what used to read as nine');
});

test('a step that never reports usage still counts its own window', () => {
  let now = 0;
  const clock = createGenerationClock(() => now);
  clock.stepStart();
  now = 2000;
  // No stepDone: the provider dropped the status event and the next step starts.
  clock.stepStart();
  now = 5000;
  clock.stepDone();
  assert.equal(clock.ms(), 5000, 'two windows of two and three seconds, none lost');
});

test('the unit exists in every language', () => {
  for (const lang of ['en', 'ru', 'zh']) {
    assert.ok(t(lang, 'status.speed'), `${lang} needs status.speed`);
  }
});
