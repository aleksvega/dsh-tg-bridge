// `/file`: the answer the chat already showed, again as a document, because
// some answers are worth keeping, forwarding, or reading on a laptop.
//
// The chat stays the place an answer arrives — this is the same text, filed. The
// test exists because the first version of the command crashed on the main path:
// `scrubReply` returns `{ text, dropped }`, not a string, and only a real call
// with a real session could see that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';

import { writeSession } from './rewind-fixture.mjs';

const HOME = mkdtempSync(join(tmpdir(), 'file-cmd-'));
process.env.DSH_HOME = HOME;
process.env.DSH_TG_HOME = join(HOME, 'tg-bridge');

const { handleControl } = await import('../chat/control.mjs');

// One planning line in English, then the answer in the language of the chat: the
// file must be the text a person saw, not the model thinking out loud.
const ANSWER = [
  'I checked the profile and the flag.',
  '',
  'Флаг стоит в профиле: ответ приходит в чат частями, файла нет.',
  '',
  'Проверил на живой копии — текст уходит сообщением, границы держатся.',
].join('\n');

/** A real session file in the layout `sessionFile` looks for, holding `turns`. */
function sessionWith(turns) {
  const made = writeSession(turns);
  const id = 'session-file-check';
  const dir = join(HOME, 'sessions', '--project--', id);
  mkdirSync(dir, { recursive: true });
  cpSync(made.file, join(dir, 'session.v4.jsonl.zstd'));
  rmSync(made.dir, { recursive: true, force: true });
  return id;
}

async function runFile(id, lang = 'ru') {
  const said = [];
  let sent = null;
  const ctx = {
    command: '/file',
    arg: '',
    chatId: 42,
    threadId: 7,
    key: '42:7',
    state: { sessions: { '42:7': id }, profiles: {}, lang: {}, titles: {}, reminders: [] },
    config: { profile: 'test', cwd: process.cwd() },
    profile: 'test',
    lang,
    activeTurns: new Map(),
    saveState: () => {},
    log: () => {},
    send: async () => {},
    reply: (text) => { said.push(String(text)); return 1; },
    sendFile: async (path, caption) => { sent = { path, caption }; return true; },
    stopTurn: () => false,
    seedTopic: async () => {},
  };
  const claimed = await handleControl(ctx);
  return { claimed, sent, said };
}

test('the last answer lands as one markdown file, cleaned like the chat', async () => {
  const id = sessionWith([{ user: 'покажи флаг', answer: ANSWER }]);
  const { claimed, sent, said } = await runFile(id);
  assert.equal(claimed, true, 'the command did not claim the message');
  assert.ok(sent, `no document was sent; the bot said: ${said.join(' | ')}`);
  assert.ok(basename(sent.path).startsWith('answer-'), sent.path);
  assert.ok(basename(sent.path).endsWith('.md'), sent.path);
  const body = readFileSync(sent.path, 'utf8');
  assert.ok(body.includes('Флаг стоит в профиле'), 'the answer itself is missing');
  assert.ok(!body.includes('I checked'), 'the planning line travelled into the file');
  assert.ok(body.endsWith('\n'), 'a markdown file should end with a newline');
  // The caption says how much was filed, so the person knows what to expect.
  assert.match(sent.caption, /\d+/);
  rmSync(sent.path, { force: true });
});

test('only the last turn is filed, not the whole conversation', async () => {
  const id = sessionWith([
    { user: 'первый вопрос', answer: 'первый ответ целиком' },
    { user: 'второй вопрос', answer: ANSWER },
  ]);
  const { sent } = await runFile(id);
  assert.ok(sent, 'no document was sent');
  const body = readFileSync(sent.path, 'utf8');
  assert.ok(!body.includes('первый ответ целиком'), 'an older turn travelled into the file');
  assert.ok(body.includes('Флаг стоит в профиле'));
  rmSync(sent.path, { force: true });
});

test('a topic with no session says so instead of writing an empty file', async () => {
  const { claimed, sent, said } = await runFile('', 'ru');
  assert.equal(claimed, true);
  assert.equal(sent, null, 'a file was sent for a topic with no session');
  assert.match(said.join(' '), /ещё нет сессии/);
});

test.after(() => rmSync(HOME, { recursive: true, force: true }));
