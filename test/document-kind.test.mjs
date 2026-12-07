// A document sent to the chat is only as useful as the sentence that tells the
// turn how to open it. These tests hold the two halves of that: the file is
// classified by what it really is, and each class names the tool that reads it.
import assert from "node:assert/strict";
import test from "node:test";
import { documentHint, documentKind } from "../chat/media-text.mjs";

test("a document is classified by mime first, then by extension", () => {
  assert.equal(documentKind("report.pdf", "application/pdf"), "office");
  assert.equal(documentKind("scan.PDF", "application/octet-stream"), "office", "the extension when the mime lies");
  assert.equal(documentKind("shot.png", ""), "image");
  assert.equal(documentKind("whatever.bin", "image/jpeg"), "image", "a photo sent as a file");
  assert.equal(documentKind("notes.md", "text/markdown"), "text");
  assert.equal(documentKind("big.log", ""), "text");
  assert.equal(documentKind("bundle.zip", ""), "archive");
  assert.equal(documentKind("app.exe", "application/octet-stream"), "other");
});

test("each class names the way to open it", () => {
  assert.match(documentHint("image", "ru"), /read_image/);
  assert.match(documentHint("office", "ru"), /convert-documents-to-markdown/);
  assert.match(documentHint("archive", "ru"), /распакуй/);
  assert.match(documentHint("text", "ru"), /read/);
  assert.match(documentHint("other", "ru"), /инструмент/);
});

test("the hint speaks the topic language and never leaks a key", () => {
  const ru = documentHint("office", "ru");
  const en = documentHint("office", "en");
  const zh = documentHint("office", "zh");
  assert.notEqual(ru, en);
  assert.notEqual(en, zh);
  for (const line of [ru, en, zh]) {
    assert.equal(line.startsWith("prompt."), false, "an unknown key would reach the prompt as its own name");
    assert.ok(line.length > 20, "a hint is a sentence, not a stub");
  }
});
