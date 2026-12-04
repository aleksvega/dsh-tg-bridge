// Reading the 💭 notes a turn writes with `say.mjs --thought`.
//
// Two files exist for one topic and both are written in practice:
//
//   <chat>_<thread>_<turn>.jsonl  the turn's own file, named by the bridge and
//                                 exported as DSH_TG_THOUGHT — unique per turn,
//                                 so two turns in one topic never mix;
//   <chat>_<thread>.jsonl         the stable per-topic file, used whenever the
//                                 tool shell lost the environment (it usually
//                                 does) or the agent passed explicit ids.
//
// The progress card used to read only the first, so a note written through the
// second was invisible: the 💭 block stayed empty while the file on disk kept
// growing. This module reads both and keeps only the lines that belong to the
// turn being displayed — an older line from the previous turn in the same topic
// is not this turn's progress.
import { readFileSync } from 'node:fs';

/**
 * The longest a single note may be when it reaches the chat.
 *
 * Telegram allows 4096, so this is a readability budget, not an API limit — and
 * a budget applied with `slice` alone is what made the decision trail look
 * broken: the card showed "…при провале — от" and the chat showed "…откатывается
 * на по" in the middle of a word, with nothing saying a cut had happened. A note
 * that is too long is now cut at a word boundary and marked with an ellipsis, so
 * the reader sees a shortened thought rather than a truncated one.
 */
export const NOTE_MAX = 300;

/** Cut `text` at a word boundary at or under `max`, with an honest ellipsis. */
export function clipNote(text, max = NOTE_MAX) {
  const value = String(text || '').trim();
  if (value.length <= max) return value;
  const head = value.slice(0, max - 1);
  const space = head.search(/\s\S*$/);
  // No space at all (one long token, or a script that does not break on spaces):
  // a hard cut is the only option left, and the ellipsis still says it happened.
  const cut = space > max * 0.5 ? head.slice(0, space) : head;
  return `${cut.trimEnd()}…`;
}

/** Every note in one file, as `{ at, text }`, oldest first. Missing file = []. */
export function readNotes(file) {
  try {
    return readFileSync(file, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        try {
          const row = JSON.parse(line);
          const text = String(row.text || '').trim();
          return text ? { at: Number(row.at) || 0, text: clipNote(text) } : null;
        } catch { return null; }
      })
      .filter(Boolean);
  } catch { return []; }
}

/**
 * Every note of this turn across `files`, oldest first, de-duplicated.
 *
 * The chat forwarder needs the whole list, not the last two the card shows: a
 * step that only ever reached a card the person was not looking at is a step
 * they never learned about.
 */
export function thoughtRows(files, since = 0) {
  const seen = new Set();
  return files
    .filter(Boolean)
    .flatMap(readNotes)
    .filter((row) => row.at > 0 && row.at >= since && row.text)
    // The same note can sit in both files when `say.mjs` wrote to each; a
    // duplicated 💭 line reads as two decisions instead of one.
    .filter((row) => (seen.has(`${row.at}:${row.text}`) ? false : seen.add(`${row.at}:${row.text}`)))
    .sort((a, b) => a.at - b.at);
}

/**
 * How much of the decision trail this topic wants: `off`, `card` or `chat`.
 *
 * Three ends, one switch — the trail is one job, and a second command for "send
 * them to the chat" would be the lookalike name this surface spent a release
 * removing. `card` is the default: the last two lines inside the progress
 * message. `chat` also sends each line as its own message, for a turn a person
 * wants to read while it runs instead of afterwards.
 *
 * An old `true`/`false` in `state.json` is still a mode: `card`/`off`. It is
 * what the previous release stored, and a settings file must not need editing
 * by hand after an update.
 */
export function reasoningMode(state, config, key = '') {
  const raw = state?.reasoning?.[key];
  const fromTopic = raw === 'chat' || raw === 'card' || raw === 'off' ? raw : raw === true ? 'card' : raw === false ? 'off' : '';
  if (fromTopic) return fromTopic;
  const fallback = config?.reasoning;
  if (fallback === 'chat' || fallback === 'card' || fallback === 'off') return fallback;
  if (fallback === false) return 'off';
  return 'card';
}

/**
 * Is this note written in a language other than the topic's?
 *
 * A note is forwarded to the chat as its own message, and a model that thinks
 * in English writes its note in English too: the person reading Russian then
 * gets a line of English between two Russian ones and cannot tell whether it
 * was meant for them. The check is deliberately crude — it counts letters, not
 * words — because its only job is to catch a wholly foreign line: a mixed line
 * like "0.100.0: сборщик в своём слое lib/build" is this topic's language with
 * code inside it, and must pass. Short lines are not judged at all: "ok" has no
 * language, and dropping it would lose a real step.
 */
export function foreignNote(text, lang = 'en') {
  if (lang !== 'ru' && lang !== 'zh') return false;
  const value = String(text || '');
  const letters = value.match(/\p{L}/gu) || [];
  if (letters.length < 12) return false;
  const mine = (value.match(lang === 'ru' ? /[\u0400-\u04FF]/g : /[\u3400-\u9FFF]/g) || []).length;
  return mine / letters.length < 0.35;
}

/**
 * The last `limit` note texts across `files`, written at or after `since`.
 *
 * `since` is the turn's start time: it is what separates "this turn said X" from
 * "a previous turn in this topic said X". Notes without a timestamp are dropped
 * rather than shown at the wrong moment.
 */
export function recentThoughts(files, since = 0, limit = 2) {
  return thoughtRows(files, since).slice(-limit).map((row) => row.text);
}
