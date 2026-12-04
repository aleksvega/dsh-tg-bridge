// `/app restart` must name the desktop app and nothing else.
//
// Every turn the bridge runs is the same executable with `--profile headless`,
// so an image-name match listed running turns as "the app" and would have
// killed them. These are the two halves of that distinction: which command
// line is a turn, and how the table from the CIM query is read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appPidsFrom, isAppProcess } from '../control/plugins.mjs';

const APP = '"C:\\Program Files\\DeepSeek Harness\\DeepSeek Harness.exe"';
const TURN = `${APP} --expose-internals "...\\dsh-desktop-host\\lib\\cli.js" --profile headless --json --session-id session-2f0c`;

test('a headless turn is not the app, in both spellings of the flag', () => {
  assert.equal(isAppProcess(TURN), false);
  assert.equal(isAppProcess(`${APP} --profile=headless --json`), false);
  assert.equal(isAppProcess(APP), true);
  assert.equal(isAppProcess(`${APP} --no-sandbox`), true);
  // An unreadable command line (elevated app) keeps the process counted.
  assert.equal(isAppProcess(''), true);
});

test('the CIM table keeps the app rows and drops the turn rows', () => {
  const table = [`10472\t${APP}`, `16412\t${TURN}`, `6192\t${APP} --type=renderer`, '', 'garbage'].join('\r\n');
  assert.deepEqual(appPidsFrom(table), [10472, 6192]);
  assert.deepEqual(appPidsFrom(''), []);
});

test('a pid with an unreadable command line is still the app', () => {
  // PowerShell prints "pid\t" and the trailing tab does not survive trim; an
  // elevated app denies the command line, and that is precisely the case the
  // restart has to handle — dropping it would start a second copy.
  assert.deepEqual(appPidsFrom('19264\t'), [19264]);
  assert.deepEqual(appPidsFrom('19264'), [19264]);
});
