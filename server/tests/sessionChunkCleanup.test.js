import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import DocumentChunk from "../models/DocumentChunk.js";
import Session from "../models/Session.js";
import { deleteSession } from "../controllers/sessionController.js";
import { enforceSessionLimit } from "../utils/sessionHelpers.js";

const originalChunkDeleteMany = DocumentChunk.deleteMany;
const originalSessionDeleteMany = Session.deleteMany;
const originalSessionFind = Session.find;
const originalSessionCountDocuments = Session.countDocuments;
const originalSessionFindOneAndDelete = Session.findOneAndDelete;

afterEach(() => {
  DocumentChunk.deleteMany = originalChunkDeleteMany;
  Session.deleteMany = originalSessionDeleteMany;
  Session.find = originalSessionFind;
  Session.countDocuments = originalSessionCountDocuments;
  Session.findOneAndDelete = originalSessionFindOneAndDelete;
});

const mockChunkStore = (chunks, failuresRemaining = 0) => {
  let remaining = chunks.map((chunk) => ({ ...chunk }));
  const filters = [];

  DocumentChunk.deleteMany = async (filter) => {
    filters.push(filter);
    if (failuresRemaining > 0) {
      failuresRemaining -= 1;
      throw new Error("mock chunk deletion failure");
    }

    const sessionIds = new Set(filter.sessionId.$in.map(String));
    const beforeCount = remaining.length;
    remaining = remaining.filter(
      (chunk) =>
        !(
          sessionIds.has(String(chunk.sessionId)) &&
          chunk.ownerId === filter.ownerId &&
          chunk.permanent === filter.permanent
        )
    );
    return { deletedCount: beforeCount - remaining.length };
  };

  return {
    filters,
    remaining: () => remaining,
  };
};

const createResponse = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const mockSessionDeletion = (sessionId, userId, session) => {
  Session.findOneAndDelete = async (filter) => {
    assert.deepEqual(filter, { _id: sessionId, userId });
    return session;
  };
};

test("deleting a session removes its associated permanent chunks", async () => {
  const sessionId = "session-a";
  const userId = "user-a";
  const chunkStore = mockChunkStore([
    { sessionId, ownerId: "user:user-a", permanent: true },
  ]);
  mockSessionDeletion(sessionId, userId, { _id: sessionId });
  const response = createResponse();

  await deleteSession({ userId, params: { id: sessionId } }, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(chunkStore.remaining(), []);
  assert.deepEqual(chunkStore.filters, [
    {
      sessionId: { $in: [sessionId] },
      ownerId: "user:user-a",
      permanent: true,
    },
  ]);
});

test("chunk deletion failure leaves a session available for successful retry", async () => {
  const sessionId = "session-a";
  const userId = "user-a";
  const chunk = { sessionId, ownerId: "user:user-a", permanent: true };
  const chunkStore = mockChunkStore([chunk], 1);
  let sessionExists = true;
  Session.findOneAndDelete = async (filter) => {
    assert.deepEqual(filter, { _id: sessionId, userId });
    if (!sessionExists) return null;
    sessionExists = false;
    return { _id: sessionId };
  };
  const firstResponse = createResponse();
  const retryResponse = createResponse();

  await deleteSession({ userId, params: { id: sessionId } }, firstResponse);

  assert.equal(firstResponse.statusCode, 500);
  assert.equal(sessionExists, true);
  assert.deepEqual(chunkStore.remaining(), [chunk]);

  await deleteSession({ userId, params: { id: sessionId } }, retryResponse);

  assert.equal(retryResponse.statusCode, 200);
  assert.equal(sessionExists, false);
  assert.deepEqual(chunkStore.remaining(), []);
  assert.equal(chunkStore.filters.length, 2);
});

test("pruning sessions removes their associated permanent chunks", async () => {
  const userId = "user-a";
  const oldSessionIds = ["old-session-a", "old-session-b"];
  const chunkStore = mockChunkStore([
    { sessionId: oldSessionIds[0], ownerId: "user:user-a", permanent: true },
    { sessionId: oldSessionIds[1], ownerId: "user:user-a", permanent: true },
  ]);

  Session.countDocuments = async (filter) => {
    assert.deepEqual(filter, { userId });
    return 22;
  };
  Session.find = (filter) => {
    assert.deepEqual(filter, { userId });
    return {
      sort(sort) {
        assert.deepEqual(sort, { createdAt: 1 });
        return this;
      },
      limit(limit) {
        assert.equal(limit, 2);
        return this;
      },
      select(selection) {
        assert.equal(selection, "_id");
        return Promise.resolve(oldSessionIds.map((_id) => ({ _id })));
      },
    };
  };
  Session.deleteMany = async (filter) => {
    assert.deepEqual(filter, {
      _id: { $in: oldSessionIds },
      userId,
    });
    return { deletedCount: oldSessionIds.length };
  };

  await enforceSessionLimit(userId);

  assert.deepEqual(chunkStore.remaining(), []);
  assert.deepEqual(chunkStore.filters, [
    {
      sessionId: { $in: oldSessionIds },
      ownerId: "user:user-a",
      permanent: true,
    },
  ]);
});

test("pruning retries chunk cleanup before deleting sessions", async () => {
  const userId = "user-a";
  const oldSessionIds = ["old-session-a"];
  const chunk = {
    sessionId: oldSessionIds[0],
    ownerId: "user:user-a",
    permanent: true,
  };
  const chunkStore = mockChunkStore([chunk], 1);
  let sessionDeleteCalls = 0;

  Session.countDocuments = async () => 21;
  Session.find = () => ({
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    select() {
      return Promise.resolve(oldSessionIds.map((_id) => ({ _id })));
    },
  });
  Session.deleteMany = async (filter) => {
    assert.deepEqual(filter, {
      _id: { $in: oldSessionIds },
      userId,
    });
    sessionDeleteCalls += 1;
    return { deletedCount: 1 };
  };

  await assert.rejects(enforceSessionLimit(userId), /mock chunk deletion failure/);
  assert.equal(sessionDeleteCalls, 0);
  assert.deepEqual(chunkStore.remaining(), [chunk]);

  await enforceSessionLimit(userId);

  assert.equal(sessionDeleteCalls, 1);
  assert.deepEqual(chunkStore.remaining(), []);
});

test("deleting a session leaves another user's chunks untouched", async () => {
  const sessionId = "session-a";
  const userId = "user-a";
  const otherUserChunk = {
    sessionId,
    ownerId: "user:user-b",
    permanent: true,
  };
  const chunkStore = mockChunkStore([
    { sessionId, ownerId: "user:user-a", permanent: true },
    otherUserChunk,
  ]);
  mockSessionDeletion(sessionId, userId, { _id: sessionId });
  const response = createResponse();

  await deleteSession({ userId, params: { id: sessionId } }, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(chunkStore.remaining(), [otherUserChunk]);
});

test("deleting a session leaves chunks for other active sessions untouched", async () => {
  const sessionId = "session-a";
  const activeSessionChunk = {
    sessionId: "active-session",
    ownerId: "user:user-a",
    permanent: true,
  };
  const chunkStore = mockChunkStore([
    { sessionId, ownerId: "user:user-a", permanent: true },
    activeSessionChunk,
  ]);
  mockSessionDeletion(sessionId, "user-a", { _id: sessionId });
  const response = createResponse();

  await deleteSession(
    { userId: "user-a", params: { id: sessionId } },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.deepEqual(chunkStore.remaining(), [activeSessionChunk]);
});

test("repeated session deletion safely returns not found", async () => {
  const sessionId = "session-a";
  const userId = "user-a";
  const chunkStore = mockChunkStore([
    { sessionId, ownerId: "user:user-a", permanent: true },
  ]);
  let exists = true;
  Session.findOneAndDelete = async (filter) => {
    assert.deepEqual(filter, { _id: sessionId, userId });
    if (!exists) return null;
    exists = false;
    return { _id: sessionId };
  };
  const firstResponse = createResponse();
  const secondResponse = createResponse();

  await deleteSession({ userId, params: { id: sessionId } }, firstResponse);
  await deleteSession({ userId, params: { id: sessionId } }, secondResponse);

  assert.equal(firstResponse.statusCode, 200);
  assert.equal(secondResponse.statusCode, 404);
  assert.deepEqual(chunkStore.remaining(), []);
  assert.equal(chunkStore.filters.length, 2);
});
