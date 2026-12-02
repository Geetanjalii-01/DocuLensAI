// Purpose: Stores and retrieves document chunks for the active upload batch.

import { retrieveRelevantChunks, retrieveRelevantChunksPerDocument } from "./retrieveChunks.js";

const MAX_BATCH_AGE_MS = 30 * 60 * 1000; // stale-batch safety net

const knowledgeStore = {
  batches: new Map(), // batchId -> { documents, ownerId, createdAt }

  addBatch(batchId, documents, ownerId) {
    this._evictStale();
    this.batches.set(batchId, { documents, ownerId, createdAt: Date.now() });
  },

  getBatch(batchId, ownerId) {
    const batch = this.batches.get(batchId);
    return batch?.ownerId === ownerId ? batch.documents : [];
  },

  _evictStale() {
    const cutoff = Date.now() - MAX_BATCH_AGE_MS;
    for (const [id, entry] of this.batches) {
      if (entry.createdAt < cutoff) this.batches.delete(id);
    }
  },

  async retrieveContext(
    selectedIds = [],
    query = "",
    apiKey = "",
    options = { k: 6 },
    ownerId = null
  ) {
    if (!query || !apiKey || !ownerId) return [];

    if (selectedIds.length > 1) {
      const kPerDoc = Math.max(2, Math.ceil((options.k || 6) / selectedIds.length));
      const docFilters = selectedIds.map((id) => ({ documentId: id }));
      return retrieveRelevantChunksPerDocument(docFilters, query, apiKey, kPerDoc, ownerId);
    }

    const filter =
      selectedIds.length > 0 ? { documentId: { $in: selectedIds } } : {};

    return retrieveRelevantChunks(filter, query, apiKey, options.k || 6, ownerId);
  }
};

export default knowledgeStore;