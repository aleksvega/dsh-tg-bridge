#!/usr/bin/env node
// say.mjs — one short line from the agent into the Telegram chat, mid-turn.
//
// The agent calls this right after it picks up a mid-turn addition, so the
// person sees "принял, делаю X, добавку поставлю после Y" while the turn is
// still running instead of silence until the end.
//
//   node say.mjs --steer <job-id> "text"
//   node say.mjs --chat <chat-id> [--thread <id>] "text"
//   node say.mjs --thought "short note" [--to <file>]
//   node say.mjs --note "short sentence" [--to <file>]
//
// `--to` is the note file the turn was given, and it is the only address that
// cannot be wrong: the file name carries the chat and the topic. Without it
// `--thought` falls back to the env the bridge exported, then to the marker of
// the turn running in this folder — and two turns in one folder make that a
// guess, which is how a line about a ship ends up in the iPhone topic.
//
// `--thought` is a note inside the progress message. `--note` is a real chat
// message: use it for what the person must know now (a release shipped, a cause
// found, a blocker), not for every step.
//
// `--thought` does not send a message: it appends to the turn's thought file,
// and the live progress message shows the last two notes as 💭 lines.
//
// With `--steer` the chat/thread come from the job file and an ack marker is
// written, which suppresses the bridge's fallback line.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';

const DSH_HOME = process.env.DSH_HOME || join(homedir(), '.dsh');
// A second bridge instance keeps its state in its own folder (`DSH_TG_HOME`,
// see core/paths.mjs). Without this the adviser's 💭 lines landed in the first
// bot's thoughts folder — a file nobody reads, so the card stayed empty.
const TG_DIR = (process.env.DSH_TG_HOME || '').trim() || join(DSH_HOME, 'tg-bridge');
const STEER = join(TG_DIR, 'steer');
const ACKS = join(STEER, 'acks');
const THOUGHTS = (process.env.DSH_TG_THOUGHTS || '').trim() || join(TG_DIR, 'thoughts');

function findToken() {
  const env = (process.env.DSH_TELEGRAM_BOT_TOKEN || '').trim();
  if (env) return env;
  try {
    const text = readFileSync(join(DSH_HOME, '.credentials.yaml'), 'utf8');
    const m = text.match(/^\s*(DSH_TELEGRAM_BOT_TOKEN[A-Z0-9_]*):\s*["']?([^"'\s]+)/m);
    if (m) return m[2];
  } catch {}
  return '';
}

function jobOf(id) {
  for (const path of [join(STEER, 'done', `${id}.json`), join(STEER, `${id}.json`)]) {
    try {
      if (existsSync(path)) return { path, job: JSON.parse(readFileSync(path, 'utf8')) };
    } catch {}
  }
  return null;
}

function usage() {
  console.error('usage: node say.mjs --steer <id> "text" | --chat <id> [--thread <id>] "text" | --thought "text" [--to <file>] | --note "text" [--to <file>]');
  process.exit(2);
}

function parse(argv) {
  const out = { chatId: 0, threadId: 0, steer: '', thought: false, to: '', text: '' };
  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--steer') out.steer = argv[++i] || '';
    else if (arg === '--chat') out.chatId = Number(argv[++i] || 0);
    else if (arg === '--thread') out.threadId = Number(argv[++i] || 0);
    else if (arg === '--to') out.to = argv[++i] || '';
    else if (arg === '--thought') out.thought = true;
    else if (arg === '--note') out.note = true;
    else rest.push(arg);
  }
  out.text = rest.join(' ').trim();
  return out;
}

/** Whether `file` sits inside `dir`: the only place a note may be written. */
function isInside(dir, file) {
  const root = resolve(dir);
  const target = resolve(file);
  return target === root || target.startsWith(root + sep);
}

function activeThoughtFile() {
  // The bridge hands every turn a file of its own (DSH_TG_THOUGHT) and exports
  // that path to the tools it runs. Guessing from the newest file sent one
  // turn's lines into another topic: two turns running at once each rewrite
  // their own file every few seconds, so "newest" is a coin toss and the loser
  // posts its notes into a stranger's chat. Only the explicit path is safe.
  const explicit = (process.env.DSH_TG_THOUGHT || '').trim();
  if (!explicit) return null;
  const base = explicit.replace(/\.jsonl$/, '').split(/[\\/]/).pop() || '';
  const cut = base.indexOf('_');
  if (cut <= 0) return null;
  const chatId = Number(base.slice(0, cut));
  if (!chatId) return null;
  return { chatId, threadId: Number(base.slice(cut + 1)) || 0 };
}

/**
 * The turn running in this very folder, from the marker the bridge writes.
 *
 * The second source after the environment, and still a fact rather than a guess:
 * markers are matched by the shell's own `cwd`, and two live turns in one folder
 * is an answer we do not give — the same rule that keeps a lost shell from
 * posting into a stranger's topic.
 */
function activeMarker() {
  try {
    const dir = join(TG_DIR, 'active');
    const want = process.cwd().toLowerCase();
    const hits = [];
    for (const name of readdirSync(dir)) {
      if (!name.endsWith('.json')) continue;
      try {
        const record = JSON.parse(readFileSync(join(dir, name), 'utf8'));
        // Swept on read, like the bridge does: this file runs after the turn and
        // after the process that wrote the marker may be gone. Two live markers
        // in one folder is a refusal, and a marker from yesterday is not live.
        if (stale(record)) {
          try {
            unlinkSync(join(dir, name));
          } catch {}
          continue;
        }
        if (!record?.chatId) continue;
        if (String(record.cwd || '').toLowerCase() !== want) continue;
        hits.push(record);
      } catch {}
    }
    const [only] = hits;
    if (hits.length !== 1 || !only) return null;
    return {
      chatId: Number(only.chatId),
      threadId: Number(only.threadId) || 0,
      thought: String(only.thought || ''),
    };
  } catch {
    return null;
  }
}

/** Is that pid still running? EPERM means it exists and belongs to someone else. */
function alive(pid) {
  const id = Number(pid);
  if (!Number.isInteger(id) || id <= 0) return false;
  try {
    process.kill(id, 0);
    return true;
  } catch (error) {
    return error?.code === 'EPERM';
  }
}

/**
 * Is this marker from a turn that is over?
 *
 * Same rule as `turn/active.mjs`, and it has to be here too: this file runs as
 * its own process and does not import the bridge's marker code. The age limit
 * exists for pid reuse — Windows hands the same number out again, and a marker
 * from yesterday then looks alive because a browser owns that pid.
 */
const MAX_TURN_MS = 12 * 60 * 60 * 1000;

function stale(record) {
  const at = Number(record?.at || 0);
  if (at > 0 && Date.now() - at > MAX_TURN_MS) return true;
  return !alive(record?.pid);
}

/**
 * Send one plain chat line and report the message id, or null.
 *
 * Used by the thought fallback: a 💭 line that cannot be written into the card
 * file still has to arrive somewhere, and a failed send must not look like a
 * successful one.
 */
async function sendLine(chatId, threadId, text) {
  const token = findToken();
  if (!token) return null;
  const body = { chat_id: chatId, text, disable_web_page_preview: true };
  if (threadId > 0) body.message_thread_id = threadId;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return data.ok ? data.result.message_id : null;
  } catch {
    return null;
  }
}

async function main() {
  const args = parse(process.argv.slice(2));
  if (!args.text) usage();

  // Without a target, the safest answer is silence: refusal with the reason is
  // better than a note in the wrong topic. Three sources, in the order of how
  // much they are facts: the flags, the env the bridge exported, and the marker
  // it wrote for whichever turn is running in this folder.
  const marker = activeMarker();
  if (!args.steer && !args.chatId && !args.to && !Number(process.env.DSH_TG_CHAT || 0) && !activeThoughtFile() && !marker) {
    console.error('no target: pass --steer/--chat/--to, or run inside a turn (env DSH_TG_THOUGHT, or the bridge\'s active marker for this folder)');
    process.exit(7);
  }

  let chatId = args.chatId || Number(process.env.DSH_TG_CHAT || 0);
  let threadId = args.threadId || Number(process.env.DSH_TG_THREAD || 0);
  // The turn knows exactly where its notes belong, so `--to` outranks every
  // guess below: a folder shared by forty topics is not an address, and two
  // turns in one folder are indistinguishable by working directory alone.
  const to = (args.to || '').trim();
  if (to) {
    if (!isInside(THOUGHTS, to)) {
      console.error(`--to must point inside ${THOUGHTS}`);
      process.exit(8);
    }
    const named = (to.split(/[\\/]/).pop() || '').match(/^(\d+)_(\d+)_/);
    if (named) {
      if (!chatId) chatId = Number(named[1]);
      if (!threadId) threadId = Number(named[2]);
    }
  }
  let jobPath = '';
  // Tool shells do not inherit the bridge's env, so fall back to the marker of
  // the turn running here, then to the file named by the thought env.
  if (!chatId && (args.thought || args.note)) {
    const active = marker || activeThoughtFile();
    if (active) {
      chatId = active.chatId;
      threadId = active.threadId;
    }
  }
  // `--chat` without `--thread` used to mean thread 0, and thread 0 is the
  // group's General topic: a note written from a session that only knew the
  // chat landed in "General" while it was talking about another topic's work.
  // The live marker for this folder knows both halves, so it wins over half a
  // flag — and says so, because a silent correction is its own mystery later.
  if (chatId && !threadId && !args.steer && marker && marker.chatId === chatId && marker.threadId) {
    threadId = marker.threadId;
    console.error(`--thread missing: using topic ${threadId} of the turn running in this folder`);
  }
  if (args.steer) {
    const found = jobOf(args.steer);
    if (!found) {
      console.error(`steer job ${args.steer} not found — the turn may have ended`);
      process.exit(3);
    }
    chatId = Number(found.job.chatId || 0);
    threadId = Number(found.job.threadId || 0);
    jobPath = found.path;
  }
  if (!chatId) usage();

  if (args.thought) {
    const explicit = to || (process.env.DSH_TG_THOUGHT || '').trim() || (marker?.thought || '');
    const own = explicit && explicit.split(/[\\/]/).pop()?.startsWith(`${chatId}_${threadId || 0}_`)
      ? explicit
      : '';
    const file = own || join(THOUGHTS, `${chatId}_${threadId || 0}.jsonl`);
    try {
      mkdirSync(THOUGHTS, { recursive: true });
      // The turn's own file when the bridge exported one: two turns in the same
      // topic then never mix, and the panel reads that file directly. The stable
      // per-topic name stays the fallback for a shell that lost the env, and the
      // panel reads both — so a note never lands in a file nobody reads, which
      // is exactly what made 💭 stay empty while the file on disk kept growing.
      appendFileSync(file, `${JSON.stringify({ at: Date.now(), text: args.text })}\n`, 'utf8');
      console.log(file);
      return;
    } catch (error) {
      // A workspace sandbox can forbid writes under ~/.dsh while the turn runs
      // in a project folder. The line must still reach the person: fall back to
      // a real 💭 message and say why, instead of losing the decision silently.
      const why = String(error?.message ?? error).replace(/\s+/g, ' ').slice(0, 120);
      const sent = await sendLine(chatId, threadId, `💭 ${args.text}`);
      if (!sent) {
        console.error(`${why}; and the fallback message did not go through`);
        process.exit(6);
      }
      console.error(`${why}; sent as a 💭 message instead of a card line`);
      return;
    }
  }

  const token = findToken();
  if (!token) {
    console.error('bot token not found (DSH_TELEGRAM_BOT_TOKEN or ~/.dsh/.credentials.yaml)');
    process.exit(5);
  }

  const body = { chat_id: chatId, text: args.text, disable_web_page_preview: true };
  if (threadId > 0) body.message_thread_id = threadId;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) {
    console.error(`telegram: ${data.description || res.status}`);
    process.exit(4);
  }  if (args.steer) {
    try {
      mkdirSync(ACKS, { recursive: true });
      writeFileSync(join(ACKS, `${args.steer}.json`), JSON.stringify({ at: Date.now(), messageId: data.result.message_id, job: jobPath }), 'utf8');
    } catch {}
  }
  console.log(`sent ${data.result.message_id}`);
}

main().catch((error) => {
  console.error(String(error?.message ?? error));
  process.exit(1);
});
