import assert from "node:assert/strict";
import test from "node:test";

import { MAX_PHRASES, MAX_TEXT_LENGTH, applyAction, cleanText, compareByUsage, normalizeState, sortedPhrases } from "../src/store.js";

const clock = { id: "p_test_1", now: "2026-11-19T03:00:00.000Z" };
const empty = { version: 1, phrases: [] };

function withPhrases(...texts) {
  return {
    version: 1,
    phrases: texts.map((text, index) => ({ id: `p_${index + 1}`, text, createdAt: "2026-11-19T00:00:00.000Z" })),
  };
}

test("an added phrase is trimmed and stamped", () => {
  const result = applyAction(empty, { action: "add", text: "  收到，我马上看  " }, clock);
  assert.equal(result.error, undefined);
  assert.deepEqual(result.state.phrases, [
    { id: "p_test_1", text: "收到，我马上看", createdAt: "2026-11-19T03:00:00.000Z" },
  ]);
});

test("empty, oversized and duplicate phrases are refused", () => {
  assert.equal(applyAction(empty, { action: "add", text: "   " }).error, "empty");
  assert.equal(applyAction(empty, { action: "add", text: "x".repeat(MAX_TEXT_LENGTH + 1) }).error, "too_long");
  const existing = withPhrases("好的");
  assert.equal(applyAction(existing, { action: "add", text: "好的" }).error, "duplicate");
});

test("the list is capped", () => {
  const full = withPhrases(...Array.from({ length: MAX_PHRASES }, (_, i) => `第 ${i + 1} 句`));
  assert.equal(applyAction(full, { action: "add", text: "多一句" }).error, "too_many");
});

test("update rewrites one phrase and preserves its identity", () => {
  const result = applyAction(withPhrases("旧文案", "另一句"), { action: "update", id: "p_1", text: "新文案" });
  assert.equal(result.error, undefined);
  assert.deepEqual(result.state.phrases.map((row) => [row.id, row.text]), [
    ["p_1", "新文案"],
    ["p_2", "另一句"],
  ]);
});

test("update refuses an unknown id, an empty body and a duplicate", () => {
  const state = withPhrases("A", "B");
  assert.equal(applyAction(state, { action: "update", id: "nope", text: "C" }).error, "not_found");
  assert.equal(applyAction(state, { action: "update", id: "p_1", text: "  " }).error, "empty");
  assert.equal(applyAction(state, { action: "update", id: "p_1", text: "B" }).error, "duplicate");
});

test("delete removes one phrase and refuses an unknown id", () => {
  const result = applyAction(withPhrases("A", "B"), { action: "delete", id: "p_1" });
  assert.deepEqual(result.state.phrases.map((row) => row.text), ["B"]);
  assert.equal(applyAction(withPhrases("A"), { action: "delete", id: "nope" }).error, "not_found");
});

test("an unknown action is an error, not a silent no-op", () => {
  assert.equal(applyAction(empty, { action: "explode" }).error, "unknown_action");
  assert.equal(applyAction(empty, {}).error, "unknown_action");
});

test("normalizeState drops junk, duplicates and over-cap rows", () => {
  const state = normalizeState({
    version: 1,
    phrases: [
      { id: "a", text: "  第一句  ", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "b", text: "   " },
      { id: "c", text: "第一句" },
      { id: "d", text: "x".repeat(MAX_TEXT_LENGTH + 1) },
      { id: "e", text: "第二句" },
      null,
      "junk",
    ],
  });
  assert.deepEqual(state.phrases.map((row) => row.text), ["第一句", "第二句"]);
});

test("cleanText normalizes CRLF but keeps an intentional line break", () => {
  assert.equal(cleanText("第一行\r\n第二行"), "第一行\n第二行");
  assert.equal(cleanText("  \n  好的  "), "好的");
});

test("use counts one insertion and stamps the moment", () => {
  const first = applyAction(withPhrases("A", "B"), { action: "use", id: "p_2" }, clock);
  assert.equal(first.error, undefined);
  assert.deepEqual(first.state.phrases[1], {
    id: "p_2",
    text: "B",
    createdAt: "2026-11-19T00:00:00.000Z",
    useCount: 1,
    lastUsedAt: "2026-11-19T03:00:00.000Z",
  });
  assert.equal(first.state.phrases[0].useCount, undefined, "the untouched row gains no usage keys");

  const second = applyAction(first.state, { action: "use", id: "p_2" }, { now: "2026-11-19T04:00:00.000Z" });
  assert.equal(second.state.phrases[1].useCount, 2);
  assert.equal(second.state.phrases[1].lastUsedAt, "2026-11-19T04:00:00.000Z");
  assert.equal(second.state.phrases[1].text, "B", "usage never rewrites the text");
});

test("use refuses an unknown or missing id", () => {
  assert.equal(applyAction(withPhrases("A"), { action: "use", id: "nope" }).error, "not_found");
  assert.equal(applyAction(withPhrases("A"), { action: "use" }).error, "not_found");
});

test("the display order is usage first, then recency, then age", () => {
  const rows = [
    { id: "old-favourite", text: "A", createdAt: "2026-01-01T00:00:00.000Z", useCount: 9, lastUsedAt: "2026-01-02T00:00:00.000Z" },
    { id: "fresh-3", text: "B", createdAt: "2026-01-02T00:00:00.000Z", useCount: 3, lastUsedAt: "2026-02-02T00:00:00.000Z" },
    { id: "fresh-3-later", text: "C", createdAt: "2026-01-03T00:00:00.000Z", useCount: 3, lastUsedAt: "2026-03-02T00:00:00.000Z" },
    { id: "never-new", text: "D", createdAt: "2026-01-05T00:00:00.000Z" },
    { id: "never-old", text: "E", createdAt: "2026-01-04T00:00:00.000Z" },
  ];
  assert.deepEqual(sortedPhrases(rows).map((row) => row.id), [
    "old-favourite",
    "fresh-3-later",
    "fresh-3",
    "never-old",
    "never-new",
  ]);
  // Sorting is a view: the input keeps its order.
  assert.deepEqual(rows.map((row) => row.id), [
    "old-favourite",
    "fresh-3",
    "fresh-3-later",
    "never-new",
    "never-old",
  ]);
});

test("usage fields survive a reload but junk is dropped", () => {
  const state = normalizeState({
    phrases: [
      { id: "p_1", text: "A", createdAt: "2026-01-01T00:00:00.000Z", useCount: 7, lastUsedAt: "2026-02-01T00:00:00.000Z" },
      { id: "p_2", text: "B", createdAt: "2026-01-01T00:00:00.000Z", useCount: -3 },
      { id: "p_3", text: "C", createdAt: "2026-01-01T00:00:00.000Z", useCount: 2.5 },
      { id: "p_4", text: "D", createdAt: "2026-01-01T00:00:00.000Z", lastUsedAt: "not a date" },
    ],
  });
  assert.deepEqual(state.phrases[0], {
    id: "p_1",
    text: "A",
    createdAt: "2026-01-01T00:00:00.000Z",
    useCount: 7,
    lastUsedAt: "2026-02-01T00:00:00.000Z",
  });
  assert.equal(state.phrases[1].useCount, undefined);
  assert.equal(state.phrases[2].useCount, undefined);
  assert.equal(state.phrases[3].lastUsedAt, undefined);
});

test("compareByUsage is a total order on equal rows", () => {
  const row = { id: "p_1", text: "A", createdAt: "2026-01-01T00:00:00.000Z" };
  assert.equal(compareByUsage(row, { ...row }), 0);
});
