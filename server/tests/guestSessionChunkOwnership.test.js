import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, test } from "node:test";
import DocumentChunk from "../models/DocumentChunk.js";
import PendingGuestSession from "../models/PendingGuestSession.js";
import Session from "../models/Session.js";
import { convertGuestSession } from "../controllers/guestSessionController.js";
import { deleteSessionChunks } from "../utils/sessionHelpers.js";
import knowledgeStore from "../utils/knowledgeStore.js";

const originalChunkUpdateMany = DocumentChunk.updateMany;
const originalChunkDeleteMany = DocumentChunk.deleteMany;
const originalPendingFindOne = PendingGuestSession.findOne;
const originalPendingDeleteOne = PendingGuestSession.deleteOne;
const originalSessionCreate = Session.create;
const originalSessionCountDocuments = Session.countDocuments;

afterEach(() => {
  DocumentChunk.updateMany = originalChunkUpdateMany;
  DocumentChunk.deleteMany = originalChunkDeleteMany;
  PendingGuestSession.findOne = originalPendingFindOne;
  PendingGuestSession.deleteOne = originalPendingDeleteOne;
  Session.create = originalSessionCreate;
  Session.countDocuments = originalSessionCountDocuments;
});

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

const createConversion = () => {
  const deviceId = `device-${randomUUID()}`;
  const userId = `user-${randomUUID()}`;
  const guestOwnerId = `device:${deviceId}`;
  const authenticatedOwnerId = `user:${userId}`;
  const batchId = `batch-${randomUUID()}`;
  const sessionId = `session-${randomUUID()}`;
  const document = {
    id: `document-${randomUUID()}`,
    fileName: "guest-notes.txt",
    displayName: "Guest notes",
    mimetype: "text/plain",
    extractedText: "Validated guest document content.",
    chunks: ["Validated guest document content."],
    chunkCount: 1,
  };
  const pending = {
    documents: [{ id: document.id }],
    batchId,
    chatHistory: [],
    cachedResults: [],
  };
  const records = [
    {
      batchId,
      documentId: document.id,
      ownerId: guestOwnerId,
      permanent: false,
      sessionId: null,
    },
  ];
  const updateOperations = [];
  const deleteOperations = [];

  knowledgeStore.addBatch(batchId, [document], guestOwnerId);

  PendingGuestSession.findOne = async (filter) => {
    assert.deepEqual(filter, { deviceId });
    return pending;
  };
  PendingGuestSession.deleteOne = async (filter) => {
    assert.deepEqual(filter, { deviceId });
    return { deletedCount: 1 };
  };
  Session.create = async (sessionData) => {
    assert.equal(sessionData.userId, userId);
    return { _id: sessionId, title: sessionData.title };
  };
  Session.countDocuments = async (filter) => {
    assert.deepEqual(filter, { userId });
    return 1;
  };
  DocumentChunk.updateMany = async (filter, update) => {
    updateOperations.push({ filter, update });
    let modifiedCount = 0;
    for (const chunk of records) {
      if (
        chunk.batchId === filter.batchId &&
        chunk.ownerId === filter.ownerId &&
        filter.documentId.$in.includes(chunk.documentId) &&
        chunk.permanent === filter.permanent &&
        chunk.sessionId === filter.sessionId
      ) {
        Object.assign(chunk, update.$set);
        modifiedCount += 1;
      }
    }
    return { modifiedCount };
  };
  DocumentChunk.deleteMany = async (filter) => {
    deleteOperations.push(filter);
    const sessionIds = new Set(filter.sessionId.$in.map(String));
    const beforeCount = records.length;
    for (let index = records.length - 1; index >= 0; index -= 1) {
      const chunk = records[index];
      if (
        sessionIds.has(String(chunk.sessionId)) &&
        chunk.ownerId === filter.ownerId &&
        chunk.permanent === filter.permanent
      ) {
        records.splice(index, 1);
      }
    }
    return { deletedCount: beforeCount - records.length };
  };

  return {
    request: { userId, deviceId },
    response: createResponse(),
    document,
    records,
    guestOwnerId,
    authenticatedOwnerId,
    batchId,
    sessionId,
    updateOperations,
    deleteOperations,
  };
};

test("guest conversion assigns the authenticated owner and new session to its chunks", async () => {
  const setup = createConversion();
  await convertGuestSession(setup.request, setup.response);

  assert.equal(setup.response.statusCode, 201);
  assert.equal(setup.response.body.session.id, setup.sessionId);
  assert.deepEqual(setup.updateOperations, [
    {
      filter: {
        batchId: setup.batchId,
        ownerId: setup.guestOwnerId,
        documentId: { $in: [setup.document.id] },
        permanent: false,
        sessionId: null,
      },
      update: {
        $set: {
          ownerId: setup.authenticatedOwnerId,
          permanent: true,
          sessionId: setup.sessionId,
        },
      },
    },
  ]);
  assert.deepEqual(setup.records[0], {
    batchId: setup.batchId,
    documentId: setup.document.id,
    ownerId: setup.authenticatedOwnerId,
    permanent: true,
    sessionId: setup.sessionId,
  });
});

test("converted guest chunks are cleanable by their authenticated owner", async () => {
  const setup = createConversion();
  await convertGuestSession(setup.request, setup.response);

  await deleteSessionChunks([setup.sessionId], setup.request.userId);

  assert.deepEqual(setup.records, []);
  assert.deepEqual(setup.deleteOperations, [
    {
      sessionId: { $in: [setup.sessionId] },
      ownerId: setup.authenticatedOwnerId,
      permanent: true,
    },
  ]);
});

test("conversion leaves other devices, owners, documents, and sessions untouched", async () => {
  const setup = createConversion();
  const untouchedChunks = [
    {
      batchId: setup.batchId,
      documentId: setup.document.id,
      ownerId: "device:another-device",
      permanent: false,
      sessionId: null,
    },
    {
      batchId: setup.batchId,
      documentId: "another-document",
      ownerId: setup.guestOwnerId,
      permanent: false,
      sessionId: null,
    },
    {
      batchId: setup.batchId,
      documentId: setup.document.id,
      ownerId: "user:another-user",
      permanent: false,
      sessionId: null,
    },
    {
      batchId: setup.batchId,
      documentId: setup.document.id,
      ownerId: setup.guestOwnerId,
      permanent: true,
      sessionId: "another-session",
    },
    {
      batchId: setup.batchId,
      documentId: setup.document.id,
      ownerId: setup.guestOwnerId,
      permanent: false,
      sessionId: "another-session",
    },
  ];
  setup.records.push(...untouchedChunks);

  await convertGuestSession(setup.request, setup.response);

  assert.equal(setup.records[0].ownerId, setup.authenticatedOwnerId);
  assert.deepEqual(setup.records.slice(1), untouchedChunks);
  assert.equal(setup.updateOperations[0].filter.ownerId, setup.guestOwnerId);
  assert.deepEqual(setup.updateOperations[0].filter.documentId, {
    $in: [setup.document.id],
  });
  assert.equal(setup.updateOperations[0].filter.sessionId, null);
});
