import assert from "node:assert/strict";
import { test } from "node:test";
import { createChatAnswerCacheKey } from "../src/utils/chatAnswerCache.js";

const makeKey = (overrides = {}) =>
  createChatAnswerCacheKey({
    currentSessionId: "session-a",
    selectedIds: ["doc-a"],
    question: "What is the key idea?",
    ...overrides,
  });

test("same question and documents in different sessions do not share cached answers", () => {
  const cache = new Map([[makeKey(), "answer from session A"]]);

  assert.equal(
    cache.get(makeKey({ currentSessionId: "session-b" })),
    undefined
  );
});

test("same question and documents in the same session reuse the cached answer", () => {
  const cache = new Map([[makeKey(), "cached answer"]]);

  assert.equal(
    cache.get(
      makeKey({
        selectedIds: ["doc-a"],
        question: "  WHAT IS THE KEY IDEA? ",
      })
    ),
    "cached answer"
  );
});

test("changing selected documents prevents cached answer reuse", () => {
  const cache = new Map([[makeKey(), "answer for doc A"]]);

  assert.equal(cache.get(makeKey({ selectedIds: ["doc-b"] })), undefined);
});
