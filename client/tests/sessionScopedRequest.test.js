import assert from "node:assert/strict";
import { test } from "node:test";
import { runSessionScopedRequest } from "../src/utils/sessionScopedRequest.js";

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

test("success arriving after a session switch does not update the new session", async () => {
  let activeSessionId = "session-a";
  const response = deferred();
  const updates = [];
  const request = runSessionScopedRequest({
    sessionId: activeSessionId,
    getActiveSessionId: () => activeSessionId,
    request: () => response.promise,
    onSuccess: (result) => updates.push(["success", result]),
    onFailure: (error) => updates.push(["failure", error]),
    onSettled: () => updates.push(["settled"]),
  });

  activeSessionId = "session-b";
  response.resolve({ answer: "session A answer", sources: ["session A source"] });
  await request;

  assert.deepEqual(updates, [["settled"]]);
});

test("failure arriving after a session switch does not update the new session", async () => {
  let activeSessionId = "session-a";
  const response = deferred();
  const updates = [];
  const request = runSessionScopedRequest({
    sessionId: activeSessionId,
    getActiveSessionId: () => activeSessionId,
    request: () => response.promise,
    onSuccess: (result) => updates.push(["success", result]),
    onFailure: (error) => updates.push(["failure", error]),
    onSettled: () => updates.push(["settled"]),
  });

  activeSessionId = "session-b";
  response.reject(new Error("request failed"));
  await request;

  assert.deepEqual(updates, [["settled"]]);
});

test("success in the same session still updates and settles normally", async () => {
  const updates = [];
  await runSessionScopedRequest({
    sessionId: "session-a",
    getActiveSessionId: () => "session-a",
    request: async () => ({ answer: "current answer" }),
    onSuccess: (result) => updates.push(["success", result]),
    onFailure: (error) => updates.push(["failure", error]),
    onSettled: () => updates.push(["settled"]),
  });

  assert.deepEqual(updates, [
    ["success", { answer: "current answer" }],
    ["settled"],
  ]);
});

test("failure in the same session still reports the error and settles normally", async () => {
  const updates = [];
  const error = new Error("request failed");
  await runSessionScopedRequest({
    sessionId: "session-a",
    getActiveSessionId: () => "session-a",
    request: async () => {
      throw error;
    },
    onSuccess: (result) => updates.push(["success", result]),
    onFailure: (requestError) => updates.push(["failure", requestError]),
    onSettled: () => updates.push(["settled"]),
  });

  assert.deepEqual(updates, [
    ["failure", error],
    ["settled"],
  ]);
});
