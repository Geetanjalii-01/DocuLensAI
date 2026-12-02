import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, test } from "node:test";
import DocumentChunk from "../models/DocumentChunk.js";
import knowledgeStore from "../utils/knowledgeStore.js";
import {
  retrieveRelevantChunks,
  retrieveRelevantChunksPerDocument,
} from "../utils/retrieveChunks.js";

const originalFetch = globalThis.fetch;
const originalAggregate = DocumentChunk.aggregate;

afterEach(() => {
  globalThis.fetch = originalFetch;
  DocumentChunk.aggregate = originalAggregate;
});

test("knowledge batches are only available to their owner", () => {
  const batchId = `batch-${randomUUID()}`;
  const documents = [{ id: "doc-1" }];

  knowledgeStore.addBatch(batchId, documents, "user:owner-a");

  assert.deepEqual(knowledgeStore.getBatch(batchId, "user:owner-a"), documents);
  assert.deepEqual(knowledgeStore.getBatch(batchId, "user:owner-b"), []);
  assert.deepEqual(knowledgeStore.getBatch(batchId), []);
});

test("single-document vector results are owner-filtered before projection", async () => {
  let pipeline;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ embeddings: [{ values: [0.1, 0.2] }] }),
  });
  DocumentChunk.aggregate = async (stages) => {
    pipeline = stages;
    return [];
  };

  await retrieveRelevantChunks(
    { documentId: { $in: ["doc-1"] } },
    "question",
    "test-key",
    2,
    "user:owner-a"
  );

  assert.deepEqual(pipeline[1], { $match: { ownerId: "user:owner-a" } });
  assert.ok(pipeline[2].$project);
});

test("multi-document vector results are owner-filtered per document", async () => {
  const pipelines = [];
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ embeddings: [{ values: [0.1, 0.2] }] }),
  });
  DocumentChunk.aggregate = async (stages) => {
    pipelines.push(stages);
    return [];
  };

  await retrieveRelevantChunksPerDocument(
    [{ documentId: "doc-1" }, { documentId: "doc-2" }],
    "question",
    "test-key",
    2,
    "device:guest-a"
  );

  assert.equal(pipelines.length, 2);
  for (const pipeline of pipelines) {
    assert.deepEqual(pipeline[1], { $match: { ownerId: "device:guest-a" } });
    assert.ok(pipeline[2].$project);
  }
});
