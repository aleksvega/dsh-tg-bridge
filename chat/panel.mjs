// The live turn panel: the single message the bridge edits while a turn runs.
//
// Kept out of bridge.mjs so it can be imported and tested without starting the
// bot (importing the bridge claims the pid file and exits when another instance
// is alive).
import { t } from '../core/i18n.mjs';

/** Escape the four characters Telegram's HTML parser treats as markup. */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Unit of the elapsed clock in each language. */
function secondsUnit(lang) {
  return lang === 'en' ? 's' : lang === 'zh' ? '秒' : 'с';
}

/** How much of the reasoning stream a block keeps; the tail is the useful end. */
const THINKING_MAX = 2000;
/** Telegram rejects a message over 4096 characters; the rest needs room too. */
const PANEL_MAX = 3900;
/** Steps stay short lines, so a long turn can show all of them. */
const STEPS_MAX = 1600;

/** Collapse `text` to its tail, saying so when something was dropped. */
function tailOf(text, room) {
  if (text.length <= room) return { text, cut: false };
  return { text: text.slice(-room), cut: true };
}

/**
 * Remove the model's own thinking markers from a reply.
 *
 * Some routes stream reasoning into the text channel, and the marker survives
 * into the answer: a reply begins with a literal `<thinking` and continues with
 * the model's notes (`<thinkingAll done. Now the final answer.`). Two shapes are
 * handled — a closed `<thinking>…</thinking>` block, and the unclosed marker the
 * routes actually emit, where only the marker itself can be removed because the
 * end of the notes is not knowable from the text alone. The comparison against
 * the panel's reasoning decides what remains.
 */
export function stripThinkingBlocks(text) {
  return String(text ?? '')
    .replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, ' ')
    .replace(/<\/?think(?:ing)?>/gi, ' ')
    .replace(/^\s*<think(?:ing)?/i, ' ')
    .trim();
}

/**
 * Is this "answer" the reasoning the panel already holds?
 *
 * The headless CLI's `final` event is supposed to carry the turn's answer, but a
 * turn that ends without one reports the last assistant text it has — the
 * reasoning. Forwarding that sends a page of thinking as the reply, and the
 * person reads it as "the bot answers with its own notes". Matching is on
 * whitespace-normalised text, and the answer must be long enough that a one-word
 * reply cannot be swallowed by coincidence.
 *
 * The marker is stripped first: a leaked `<thinking…` prefix made the answer a
 * string the reasoning does not contain, so the guard missed exactly the case it
 * exists for.
 */
export function looksLikeReasoning(answer, thinking) {
  const norm = (value) => String(value ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  const raw = norm(answer);
  const said = norm(stripThinkingBlocks(answer));
  const thought = norm(thinking);
  if (!thought || raw.length < 120) return false;
  // A reply that is nothing but a thinking marker carries no answer.
  if (!said) return /<think(?:ing)?/i.test(raw);
  if (said.length < 120) return false;
  return thought.includes(said) || (said.includes(thought) && thought.length > said.length * 0.6);
}

/**
 * What to ask a model that answered with its notes instead of a reply.
 *
 * Sent as one more message in the same session: the work it did is still in
 * context, so the second attempt is cheap and usually lands. It is a prompt, not
 * chat copy, so it lives here and not in the locale tables.
 */
export const REPLY_NUDGE = [
  'You sent your reasoning instead of the answer. The person is waiting.',
  'Answer now: the result of the work you just did, in the language of the',
  'conversation, as a finished reply. Do not narrate the plan, do not think out',
  'loud, and do not repeat the reasoning.',
].join(' ');

/**
 * What to ask a model whose finished reply came back in the wrong language.
 *
 * The conversation has one language and the person chose it; a reply in another
 * one is unreadable to them even when the work behind it was right. Asked once,
 * in the same session, where the work is still in context.
 */
export const LANG_NUDGE = (lang) => [
  `Your reply must be written in ${lang === 'ru' ? 'Russian' : lang === 'zh' ? 'Chinese' : 'English'}.`,
  'The conversation is in that language and the person reads only that.',
  'Write the same answer again in it — the findings, not the plan — and keep code,',
  'commands, paths and identifiers exactly as they are.',
].join(' ');

/**
 * One line for a tool call in the panel.
 *
 * The harness runs every call in a fresh shell, so most commands start with
 * `cd <dir>`; that prefix says nothing about the work. Strip it (and the shell
 * wrapper) and keep the statement that does something, with its arguments — a
 * list of bare verbs (`pwsh: cd`, `pwsh: node`) is what made the panel read as
 * noise. A call that only changed directory returns '' and is not shown.
 */
export function stepLine(event) {
  const tool = event.tool || 'tool';
  const input = event.input ?? {};
  const pick = input.command ?? input.description ?? input.file_path ?? input.path
    ?? input.pattern ?? input.query ?? input.url ?? '';
  let text = String(pick).replace(/\r?\n/g, ' ; ').replace(/\s+/g, ' ').trim();
  if (input.command) {
    text = text.replace(/^(pwsh|powershell|cmd|bash)(\.exe)?\s+(-\S+\s+)*/i, '');
    text = text.replace(/^(cd\s+("[^"]*"|'[^']*'|\S+)\s*(?:&&|;)\s*)+/i, '');
    text = text.replace(/^cd\s+("[^"]*"|'[^']*'|\S+)\s*$/i, '').trim();
    text = text.replace(/\s*(?:&&|;|\|\|)\s*[\s\S]*$/, '').trim();
    if (!text) return '';
  }
  return `${tool}: ${text.slice(0, 64)}`;
}

/** Is this tool call a subagent, i.e. a whole turn running on the side? */
export function isSubagentTool(tool) {
  return /^subagent/i.test(String(tool || ''));
}

/**
 * A subagent as one step line, with how long it took when that is known.
 *
 * The headless stream has no event type for subagents — no who, no tokens, no
 * live progress — so a subagent reaches the bridge as an ordinary tool call and
 * result. That is still enough to say the honest part: which task ran, and how
 * long it took between its call and its result. The duration is measured, not
 * reported, and a line without it means the result never came.
 */
export function subagentStep(event, ms = null) {
  const input = event?.input ?? {};
  const label = String(input.description ?? input.prompt ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 52);
  const head = label ? `${event?.tool || 'subagent'}: ${label}` : `${event?.tool || 'subagent'}`;
  if (!Number.isFinite(ms) || ms < 0) return head;
  return `${head} · ${Math.max(1, Math.round(ms / 1000))}s`;
}

/**
 * Does this chunk of the answer deserve a step line?
 *
 * A streamed answer arrives in pieces, and the pieces between tool calls are
 * sometimes a lone `"`, a run of spaces, or a bracket the model was about to
 * finish. A step reading `текст: "` says nothing, and worse, it pushes the
 * steps that do matter out of the live card, which only keeps the last three.
 * A chunk earns a line when it carries a letter or a digit.
 */
export function readableStep(text) {
  return /[\p{L}\p{N}]/u.test(String(text ?? ''));
}

/** Push a step, folding a repeat into the line above it: `×3`, not three rows. */
export function addStep(steps, line) {
  if (!line) return steps;
  const at = steps.length - 1;
  const prev = at >= 0 ? /^(.*) ×(\d+)$/.exec(steps[at]) : null;
  if (at >= 0 && steps[at] === line) {
    steps[at] = `${line} ×2`;
    return steps;
  }
  if (prev && prev[1] === line) {
    steps[at] = `${line} ×${Number(prev[2]) + 1}`;
    return steps;
  }
  steps.push(line);
  return steps;
}

/**
 * One status message per turn, rewritten in place.
 *
 * Long content lives in Telegram's native `<blockquote expandable>`: collapsed it
 * is one line, tapped it shows the whole trail, and it never floods the chat. Two
 * blocks at most — the model's reasoning and, when a turn makes more than three
 * tool calls, the full step list. They appear only in the final edit (`final`):
 * Telegram re-collapses an expanded block on every edit of its message, so a live
 * edit that carried blocks would yank the chat away from whoever is reading one.
 * `plain` is the same content without markup, for the fallback path when
 * the parser refuses a message and for `plainText` installs.
 */
export function progressPanel({
  lang = 'ru', seconds = 0, final = false, steps = [], thoughts = [], thinking = '', cache = '',
  // `counter` keeps the reasoning out of the chat: a number in the panel, the
  // log itself in the file that `/thoughts file` sends.
  reasoning = 'block',
  // The person's own request, echoed back in the head. The panel is the first
  // thing sent after a message arrives, so this is what makes that first
  // message say "принял: …" instead of a generic spinner.
  task = '',
  // Which settings this topic actually overrides, e.g. "Reviewer · glm-5.3/high".
  // It rides in the head, so the panel budget above counts it automatically.
  chip = '',
  // The forum topic this card belongs to, already translated by the caller. A
  // group can run two topics at once and the cards look identical; the head is
  // the only part that survives the card being quoted or forwarded.
  topic = '',
  // Average generation speed of this turn in tokens per second, 0 when unknown.
  // It rides in the head next to the clock: the clock alone cannot tell a slow
  // provider from a turn that spends its minutes in tools.
  speed = 0,
  // How full the context is, already rendered by `context-meter.mjs`. A string
  // and not the numbers: the decision to show it at all is the meter's policy
  // (live cards only carry it once it matters), and a renderer that re-decides
  // would drift from the command that reports the same figure.
  context = '',
  // What this turn cost in money, already rendered; '' when the price cache has
  // no rate for this model. Only ever on the final card: a running turn has no
  // final bill, and a figure that climbs is read as a meter, not as a receipt.
  money = '',
  // Which blocks this topic keeps, as a Set of ids from `turn/card.mjs`.
  // `null` means "no choice recorded", and the card keeps every block — the
  // shape it had before `/card` existed, so an old topic does not shrink.
  blocks = null,
  // Files this turn wrote, already rendered as rows by `turn/files.mjs`, plus a
  // notice when there were more than the card carries. They are buttons, not
  // lines: the whole point is one tap from "готово" to the document in hand.
  files = [],
  moreFiles = '',
} = {}) {
  const on = (id) => !blocks || blocks.has(id);
  const snippet = String(task).replace(/\s+/g, ' ').trim().slice(0, 48);
  const mark = String(chip).trim() ? ` · ${String(chip).trim()}` : '';
  const where = String(topic || '').trim() ? `\n${String(topic).trim()}` : '';
  // The speed sits right after the clock so the two read as one measurement.
  const rate = Number(speed) > 0 && on('speed') ? ` · ${Math.round(Number(speed))} ${t(lang, 'status.speed')}` : '';
  const head = final
    ? `✅ ${t(lang, 'status.done')} · ${seconds} ${secondsUnit(lang)}${rate}${mark}${where}`
    : snippet
      ? `⏳ ${t(lang, 'status.accepted')}: «${snippet}${String(task).trim().length > 48 ? '…' : ''}» · ${seconds} ${secondsUnit(lang)}${rate}${mark}${where}`
      : `⏳ ${t(lang, 'status.working')}… ${seconds} ${secondsUnit(lang)}${rate}${mark}${where}`;
  // Every block below is a row `/card` can switch off for this topic. The head
  // always stays: a card with no duration is not a summary of a turn.
  const mind = on('thoughts') ? thoughts.map((line) => `💭 ${line}`) : [];
  const ctx = on('context') ? String(context || '').trim() : '';
  const paid = on('cost') ? String(money || '').trim() : '';
  const cacheLine = on('cache') ? cache : '';
  // One line, not a list: the files themselves are the buttons underneath, and a
  // row of names above them would say the same thing twice.
  const attached = final && files.length
    ? `📎 ${t(lang, 'card.files.line', { n: files.length })}${moreFiles ? ` · ${moreFiles}` : ''}`
    : '';
  const base = [head, ...mind, ctx, paid, cacheLine, attached].filter(Boolean).join('\n').length;

  // While the turn runs this message is rewritten every few seconds, and
  // Telegram drops an expanded block on every edit — which is what yanks the
  // chat away from someone mid-sentence. So a live edit stays short: the last
  // steps inline, a counter instead of the reasoning, no collapsible content at
  // all. The two blocks arrive once, in the final edit, which nothing touches
  // again, so a block can be opened and read in peace.
  const many = steps.length > 3;
  const showSteps = on('steps');
  const inline = !showSteps
    ? []
    : many
      ? (final ? [] : steps.slice(-3).map((line) => `• ${line}`))
      : steps.map((line) => `• ${line}`);
  const more = showSteps && !final && many ? t(lang, 'status.more', { n: steps.length - 3 }) : '';
  const text = on('reasoning') ? String(thinking || '').trim() : '';
  const live = (reasoning === 'counter' && final)
    ? (text ? `🧠 ${t(lang, 'status.thinkTitle')} · ${text.length} · /thoughts file` : '')
    : (!final && text ? `🧠 ${t(lang, 'status.thinkTitle')} · ${text.length}` : '');
  const stepsRoom = Math.max(0, Math.min(STEPS_MAX, PANEL_MAX - base - 1200));
  const all = showSteps && many && final
    ? tailOf(steps.map((line) => `• ${line}`).join('\n'), stepsRoom)
    : { text: '', cut: false };
  const stepsLabel = `🛠 ${t(lang, 'status.stepsTitle')} · ${steps.length}`
    + `${all.cut ? ` · ${t(lang, 'status.thinkCut')}` : ''}`;

  // The block's own label can carry the cut suffix, so it has to be budgeted too.
  const labelRoom = `🧠 ${t(lang, 'status.thinkTitle')} · ${t(lang, 'status.thinkCut')} · /thoughts file\n`.length;
  const fixed = base + inline.join('\n').length + all.text.length + more.length + live.length + labelRoom + 120;
  const room = Math.max(400, Math.min(THINKING_MAX, PANEL_MAX - fixed));
  const body = final && reasoning === 'block' ? tailOf(text, room) : { text: '', cut: false };
  // A cut block starts mid-sentence; say so and point at the one command that
  // still has the whole text, otherwise the reasoning reads as broken.
  const thinkLabel = `🧠 ${t(lang, 'status.thinkTitle')}`
    + `${body.cut ? ` · ${t(lang, 'status.thinkCut')} · /thoughts file` : ''}`;

  const html = [
    head,
    ...mind.map((line) => escapeHtml(line)),
    escapeHtml(live),
    body.text ? `<blockquote expandable>${escapeHtml(thinkLabel)}\n${escapeHtml(body.text)}</blockquote>` : '',
    ...inline.map((line) => escapeHtml(line)),
    escapeHtml(more),
    escapeHtml(ctx),
    escapeHtml(paid),
    all.text ? `<blockquote expandable>${escapeHtml(stepsLabel)}\n${escapeHtml(all.text)}</blockquote>` : '',
    escapeHtml(cacheLine),
    escapeHtml(attached),
  ].filter(Boolean).join('\n');
  const plain = [
    head,
    ...mind,
    live,
    body.text ? `${thinkLabel}\n${body.text}` : '',
    ...inline,
    more,
    ctx,
    paid,
    all.text ? `${stepsLabel}\n${all.text}` : '',
    cacheLine,
    attached,
  ].filter(Boolean).join('\n');
  return { html, plain };
}
