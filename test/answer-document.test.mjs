// A long answer arrives as one document instead of four chat messages.
//
// Telegram cuts a message at 4096 characters, so the bridge has always split a
// long reply into parts — and on a phone that is a wall the person reassembles by
// scrolling. The rule here is the person's: a message big enough to be split
// becomes a file, and one that fits a bubble stays a bubble.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { ANSWER_FILE_OVER, deliverAnswer } from "../chat/reply-guard.mjs";

const base = {
  chatId: 1,
  threadId: 2,
  state: {},
  key: "311217285:336703",
  config: {},
  lang: "ru",
  log: () => {},
  say: () => {},
};

test("a long answer is one document, not a wall of messages", async () => {
  const sent = [];
  const docs = [];
  const text = "м".repeat(ANSWER_FILE_OVER + 1);
  await deliverAnswer({
    ...base,
    text,
    empty: "",
    send: async (...args) => sent.push(args),
    sendDoc: async (chatId, threadId, path, caption) => {
      // The file still exists while it is being "uploaded": that is what proves
      // the answer travelled whole, not as the first part of a split.
      docs.push({ chatId, threadId, path, caption, body: readFileSync(path, "utf8") });
    },
  });
  assert.equal(sent.length, 0, "no message parts when a document carries the answer");
  assert.equal(docs.length, 1, "exactly one document");
  assert.equal(docs[0].threadId, 2, "the file lands in the topic, not in General");
  assert.equal(docs[0].body.length, text.length, "the file holds the whole answer");
  assert.match(docs[0].caption, new RegExp(String(text.length)), "the caption names the size");
  assert.equal(existsSync(docs[0].path), false, "the temp copy is gone after the upload");
});

test("an answer that fits a bubble stays a message", async () => {
  const sent = [];
  const docs = [];
  const text = "м".repeat(ANSWER_FILE_OVER);
  await deliverAnswer({
    ...base,
    text,
    empty: "",
    send: async (...args) => sent.push(args),
    sendDoc: async (...args) => docs.push(args),
  });
  assert.equal(docs.length, 0, "a file for text that fits is an insult");
  assert.equal(sent.length, 1);
  assert.equal(sent[0][1], text);
});

test("an empty turn keeps its honest sentence as a message", async () => {
  const sent = [];
  const docs = [];
  await deliverAnswer({
    ...base,
    text: "",
    empty: "ход закончился без ответа",
    send: async (...args) => sent.push(args),
    sendDoc: async (...args) => docs.push(args),
  });
  assert.equal(docs.length, 0);
  assert.equal(sent[0][1], "ход закончился без ответа");
});
