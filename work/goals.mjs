// Goal + task list for one Telegram topic.
//
// State lives in the bridge's state.json (keyed by `chat:thread`), so it
// survives restarts and is visible to every turn. This module is pure: it
// mutates a plain object and returns data, never sends messages. The bridge
// injects the rendered block into the prompt; the agent updates it through
// `goal.mjs`, which drops a job file the bridge applies.
import { mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Open work only; ticked entries are history and are bounded by MAX_LINES
// instead. It was 30, and a live goal kept hitting it: a checklist of a hundred
// steps then had nowhere to put the next discovery, so `add` was refused and the
// work went unwritten. Fifty open steps is more than one turn can hold in mind
// and more than a week of a long goal needs, so it stops the list sprawling
// without stopping it.
export const MAX_TASKS = 50;
// Total lines kept, ticked ones included. This was 60, and it dropped the two
// oldest ticked tasks the moment a month-long goal took one more: finished work
// vanished from a list the person had been reading daily, and nothing said so.
// The cap stays — the block is re-read every turn — but it sits where a goal of
// this size never reaches it.
export const MAX_LINES = 120;
export const MAX_GOAL_CHARS = 500;

export function goalsOf(state) {
  if (!state.goals || typeof state.goals !== 'object') state.goals = {};
  return state.goals;
}

export function goalOf(state, key) {
  return goalsOf(state)[key] || null;
}

/** Set or replace the goal text; keeps the existing task list. */
export function setGoal(state, key, text) {
  const clean = String(text || '').trim().slice(0, MAX_GOAL_CHARS);
  if (!clean) return null;
  const goals = goalsOf(state);
  const now = new Date().toISOString();
  goals[key] = {
    text: clean,
    tasks: goals[key]?.tasks || [],
    // Re-wording a closed goal does not reopen it: the person said "done", and a
    // typo fix is not a new commitment. `/goal reopen` is the explicit way back.
    done: goals[key]?.done || false,
    createdAt: goals[key]?.createdAt || now,
    updatedAt: now,
  };
  return goals[key];
}

export function clearGoal(state, key) {
  const goals = goalsOf(state);
  if (!goals[key]) return false;
  delete goals[key];
  return true;
}

/** Undo the "done" mark, for a goal that turned out not to be finished. */
export function reopenGoal(state, key) {
  const goal = goalOf(state, key);
  if (!goal || !goal.done) return null;
  goal.done = false;
  goal.updatedAt = new Date().toISOString();
  return goal;
}

export function finishGoal(state, key) {
  const goal = goalOf(state, key);
  if (!goal) return null;
  goal.done = true;
  goal.updatedAt = new Date().toISOString();
  goal.tasks = goal.tasks.map((t) => ({ ...t, done: true }));
  return goal;
}

export function addTask(state, key, text) {
  const clean = String(text || '').trim().slice(0, MAX_GOAL_CHARS);
  if (!clean) return null;
  const goal = goalOf(state, key);
  if (!goal) return null;
  // The cap is on WORK, not on history: a ticked task is a record of what was
  // done, and counting it against the limit froze the list the moment a goal ran
  // long — every new task was rejected in silence, so the checklist stopped
  // matching the work. Ticked entries stay (their numbers stay valid); only the
  // open ones are capped.
  if (goal.tasks.filter((task) => !task.done).length >= MAX_TASKS) return null;
  goal.tasks.push({ text: clean, done: false });
  // Bound the history without touching the work: past MAX_LINES the oldest ticked
  // entries go, so a goal that runs for years does not carry every closed task in
  // every prompt. A trim renumbers the rest — the block is re-read each turn, so
  // the numbers in front of the agent are always the current ones.
  if (goal.tasks.length > MAX_LINES) {
    let excess = goal.tasks.length - MAX_LINES;
    goal.tasks = goal.tasks.filter((task) => {
      if (excess > 0 && task.done) { excess -= 1; return false; }
      return true;
    });
  }
  goal.updatedAt = new Date().toISOString();
  return goal.tasks.length;
}

export function doneTask(state, key, index) {
  const goal = goalOf(state, key);
  const i = Number(index) - 1;
  if (!goal || !Number.isInteger(i) || i < 0 || i >= goal.tasks.length) return false;
  goal.tasks[i].done = true;
  goal.updatedAt = new Date().toISOString();
  return true;
}

/**
 * Mark one task done, or undo it with the same call — what a tap on the task
 * card sends. A closed goal is never reopened by a tap, and the result carries
 * the goal only when something actually changed, so a double tap is harmless.
 */
export function toggleTask(state, key, index) {
  const goal = goalOf(state, key);
  const i = Number(index) - 1;
  if (!goal || goal.done || !Number.isInteger(i) || i < 0 || i >= goal.tasks.length) return null;
  goal.tasks[i].done = !goal.tasks[i].done;
  goal.updatedAt = new Date().toISOString();
  return goal;
}

export function removeTask(state, key, index) {
  const goal = goalOf(state, key);
  const i = Number(index) - 1;
  if (!goal || !Number.isInteger(i) || i < 0 || i >= goal.tasks.length) return false;
  goal.tasks.splice(i, 1);
  goal.updatedAt = new Date().toISOString();
  return true;
}

/**
 * Rewrite one task in place. The number is what the chat has been quoting, so an
 * edit must not move it; only the words change, and the tone of the checklist
 * with them (a done line stays done).
 */
export function editTask(state, key, index, text) {
  const goal = goalOf(state, key);
  const i = Number(index) - 1;
  const clean = String(text || '').trim().slice(0, MAX_GOAL_CHARS);
  if (!goal || !clean || !Number.isInteger(i) || i < 0 || i >= goal.tasks.length) return false;
  goal.tasks[i].text = clean;
  goal.updatedAt = new Date().toISOString();
  return true;
}

export function progressOf(goal) {
  const total = goal?.tasks.length || 0;
  const done = goal?.tasks.filter((t) => t.done).length || 0;
  return { total, done };
}

/** Compact block prepended to the turn prompt. Empty string when no goal. */
export function renderPromptBlock(goal, key, goalCmd) {
  if (!goal) return '';
  const lines = ['[Topic goal — set by the person in Telegram]', goal.done ? `${goal.text} (closed)` : goal.text];
  if (goal.tasks.length > 0) {
    lines.push('[Tasks]');
    goal.tasks.forEach((task, i) => lines.push(`${i + 1}. [${task.done ? 'x' : ' '}] ${task.text}`));
  }
  lines.push(
    '[How to update]',
    'If this turn adds, finishes or discovers a task, update the list before you',
    'answer, so the person watches the plan move instead of reading a summary:',
    `  node "${goalCmd}" --key "${key}" add "<task>"`,
    `  node "${goalCmd}" --key "${key}" done <number>`,
    'A goal the turn cannot find is not a licence to invent one: only the person',
    'sets goals in the chat, the agent keeps the task list true.',
    'Do not repeat this block in your answer; report progress in one or two lines.',
  );
  return lines.join('\n');
}

/** Apply one job written by goal.mjs. Returns a short status string. */
export function applyGoalJob(state, job) {
  if (!job || typeof job.key !== 'string' || !job.key) return 'bad job: no key';
  switch (job.op) {
    case 'set':
      return setGoal(state, job.key, job.text) ? 'goal set' : 'empty goal';
    case 'clear':
      return clearGoal(state, job.key) ? 'goal cleared' : 'no goal';
    case 'finish': {
      const goal = finishGoal(state, job.key);
      return goal ? 'goal closed' : 'no goal';
    }
    case 'add':
      if (!goalOf(state, job.key)) setGoal(state, job.key, 'Tasks');
      return addTask(state, job.key, job.text) ? 'task added' : `task rejected: ${MAX_TASKS} open`;
    case 'done':
      return doneTask(state, job.key, job.index) ? 'task done' : 'bad task number';
    case 'remove':
      return removeTask(state, job.key, job.index) ? 'task removed' : 'bad task number';
    default:
      return 'unknown op';
  }
}

/**
 * Drain `dir`: apply every *.json job, move it to done/ or failed/.
 * Returns the number of applied jobs.
 */
export function drainGoalJobs(state, dir, doneDir) {
  let files;
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.json'));
  } catch {
    return 0;
  }
  if (files.length === 0) return 0;
  mkdirSync(doneDir, { recursive: true });
  let applied = 0;
  for (const file of files) {
    const full = join(dir, file);
    let job;
    try {
      job = JSON.parse(readFileSync(full, 'utf8'));
    } catch {
      // Unparseable: move it out of the inbox instead of retrying forever.
      try {
        renameSync(full, join(doneDir, `failed-${file}`));
      } catch {}
      continue;
    }
    const status = applyGoalJob(state, job);
    const ok = !status.startsWith('bad') && status !== 'no goal' && status !== 'empty goal' && !status.startsWith('task rejected');
    if (ok) applied += 1;
    try {
      renameSync(full, join(doneDir, `${ok ? '' : 'failed-'}${file}`));
    } catch {
      try {
        unlinkSync(full);
      } catch {}
    }
  }
  return applied;
}
