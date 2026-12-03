import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  addTask, applyGoalJob, clearGoal, doneTask, drainGoalJobs, finishGoal,
  goalOf, MAX_TASKS, progressOf, removeTask, renderPromptBlock, setGoal,
} from '../work/goals.mjs';

const KEY = '42:7';

test('set, add, done and progress', () => {
  const state = {};
  setGoal(state, KEY, 'ship 1.5.0');
  addTask(state, KEY, 'write tests');
  addTask(state, KEY, 'update README');
  assert.equal(progressOf(goalOf(state, KEY)).total, 2);
  assert.equal(doneTask(state, KEY, 1), true);
  assert.deepEqual(progressOf(goalOf(state, KEY)), { done: 1, total: 2 });
  assert.equal(doneTask(state, KEY, 9), false);
  assert.equal(removeTask(state, KEY, 2), true);
  assert.equal(goalOf(state, KEY).tasks.length, 1);
});

test('setting a new goal keeps the task list', () => {
  const state = {};
  setGoal(state, KEY, 'old');
  addTask(state, KEY, 'task');
  setGoal(state, KEY, 'new');
  assert.equal(goalOf(state, KEY).text, 'new');
  assert.equal(goalOf(state, KEY).tasks.length, 1);
});

test('finish marks every task done and clear removes the goal', () => {
  const state = {};
  setGoal(state, KEY, 'goal');
  addTask(state, KEY, 'a');
  finishGoal(state, KEY);
  assert.equal(goalOf(state, KEY).done, true);
  assert.equal(progressOf(goalOf(state, KEY)).done, 1);
  assert.equal(clearGoal(state, KEY), true);
  assert.equal(goalOf(state, KEY), null);
});

test('tasks need a goal unless the job creates one', () => {
  const state = {};
  assert.equal(addTask(state, KEY, 'orphan'), null);
  assert.equal(applyGoalJob(state, { key: KEY, op: 'add', text: 'first' }), 'task added');
  assert.equal(goalOf(state, KEY).text, 'Tasks');
});

test('prompt block carries the goal, tasks and the update command', () => {
  const state = {};
  setGoal(state, KEY, 'ship it');
  addTask(state, KEY, 'tests');
  doneTask(state, KEY, 1);
  const block = renderPromptBlock(goalOf(state, KEY), KEY, 'C:\\x\\goal.mjs');
  assert.match(block, /ship it/);
  assert.match(block, /1\. \[x\] tests/);
  assert.match(block, /goal\.mjs" --key "42:7" done <number>/);
  assert.equal(renderPromptBlock(null, KEY, 'x'), '');
});

test('drain applies jobs and moves every file out of the inbox', () => {
  const root = mkdtempSync(join(tmpdir(), 'goals-'));
  const dir = join(root, 'inbox');
  mkdirSync(dir);
  writeFileSync(join(dir, 'a.json'), JSON.stringify({ key: KEY, op: 'set', text: 'goal' }));
  writeFileSync(join(dir, 'b.json'), JSON.stringify({ key: KEY, op: 'add', text: 'task' }));
  writeFileSync(join(dir, 'c.json'), JSON.stringify({ key: KEY, op: 'done', index: 1 }));
  writeFileSync(join(dir, 'bad.json'), '{not json');
  const state = {};
  assert.equal(drainGoalJobs(state, dir, join(root, 'done')), 3);
  assert.equal(readdirSync(dir).length, 0);
  assert.equal(progressOf(goalOf(state, KEY)).done, 1);
});

test('a full list of finished tasks still takes new work', () => {
  // The cap is on open work. Counting finished tasks froze the list at 30 the
  // moment a goal ran long: `add` was rejected in silence and the checklist
  // stopped matching what was being done.
  const state = {};
  setGoal(state, KEY, 'long goal');
  for (let i = 0; i < MAX_TASKS; i += 1) {
    addTask(state, KEY, `task ${i + 1}`);
    doneTask(state, KEY, i + 1);
  }
  assert.equal(goalOf(state, KEY).tasks.length, MAX_TASKS);
  assert.equal(addTask(state, KEY, 'the next one'), MAX_TASKS + 1);
  assert.equal(goalOf(state, KEY).tasks.at(-1).text, 'the next one');
});

test('the cap still refuses when every task is open', () => {
  const state = {};
  setGoal(state, KEY, 'goal');
  for (let i = 0; i < MAX_TASKS; i += 1) addTask(state, KEY, `open ${i + 1}`);
  assert.equal(addTask(state, KEY, 'one too many'), null);
  assert.match(applyGoalJob(state, { key: KEY, op: 'add', text: 'one too many' }), /rejected/);
});

test('ticked history survives past sixty lines, where it used to be cut', () => {
  // The trim is a safety valve for a list that never ends, not a rule for a long
  // project: at sixty it deleted the oldest finished work, and the person saw
  // their completed plan shrink with no message. Seventy lines must keep all
  // seventy, ticked ones first among them.
  const state = {};
  setGoal(state, KEY, 'long project');
  // One at a time, ticked as it goes: the cap counts open work, so a list of
  // seventy is only reachable when most of it is finished.
  for (let i = 0; i < 70; i += 1) {
    addTask(state, KEY, `step ${i + 1}`);
    if (i < 69) doneTask(state, KEY, i + 1);
  }
  assert.equal(goalOf(state, KEY).tasks.length, 70);
  assert.equal(goalOf(state, KEY).tasks[0].text, 'step 1', 'the first ticked task is still there');
  assert.equal(addTask(state, KEY, 'step 71'), 71, 'and the list still grows');
});

test('fifty open steps fit, the fifty-first does not', () => {
  // Pinned because the person asked for fifty by name: thirty was reached in a
  // real goal, and every further task was refused with one log line nobody reads.
  assert.equal(MAX_TASKS, 50);
  const state = {};
  setGoal(state, KEY, 'wide goal');
  for (let i = 0; i < 50; i += 1) assert.equal(addTask(state, KEY, `open ${i + 1}`), i + 1);
  assert.equal(addTask(state, KEY, 'the fifty-first'), null);
});