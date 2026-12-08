// Every answer arrives in the conversation, however long it is.
//
// A document was tried for answers past 3800 characters and removed: on a phone a
// `.md` attachment reads as "the bot refused to answer and handed me a file". The
// person asked for the text, so `send` gets the whole answer once and splits it
// into readable messages itself.
import assert from "node:assert/strict";
import test from "node:test";
import { deliverAnswer } from "../chat/reply-guard.mjs";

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

test("a long answer is one message call with the whole text", async () => {
  const sent = [];
  const text = "м".repeat(20000);
  await deliverAnswer({
    ...base,
    text,
    empty: "",
    send: async (...args) => sent.push(args),
  });
  assert.equal(sent.length, 1, "the answer is handed to send once");
  assert.equal(sent[0][0], 1, "chat");
  assert.equal(sent[0][2], 2, "the topic, not General");
  assert.equal(sent[0][1], text, "send receives the answer whole and splits it");
});

test("an answer that fits a bubble stays one message", async () => {
  const sent = [];
  const text = "м".repeat(3800);
  await deliverAnswer({ ...base, text, empty: "", send: async (...args) => sent.push(args) });
  assert.equal(sent.length, 1);
  assert.equal(sent[0][1], text);
});

test("an empty turn keeps its honest sentence as a message", async () => {
  const sent = [];
  await deliverAnswer({
    ...base,
    text: "",
    empty: "ход закончился без ответа",
    send: async (...args) => sent.push(args),
  });
  assert.equal(sent[0][1], "ход закончился без ответа");
});

test("sound is asked for after the words, with the same text", async () => {
  const sent = [];
  const said = [];
  await deliverAnswer({
    ...base,
    text: "ответ",
    empty: "",
    send: async (...args) => sent.push(args),
    say: (input) => said.push(input),
  });
  assert.equal(said.length, 1);
  assert.equal(said[0].text, "ответ");
});
