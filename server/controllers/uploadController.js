// Purpose: Processes uploaded documents and stores extracted text and chunks.

import fs from "fs";
import crypto from "crypto";
import { extractText } from "../utils/extractText.js";
import { generateDisplayName } from "../utils/generateDisplayName.js";
import { createChunks } from "../utils/createChunks.js";
import { embedTexts } from "../utils/embedText.js";
import knowledgeStore from "../utils/knowledgeStore.js";
import DocumentChunk from "../models/DocumentChunk.js";
import { getDocumentOwnerId } from "../utils/documentOwner.js";
import { logGuestChatDiagnostic } from "../utils/guestChatDiagnostics.js";
import { logSafeError, logSafeWarning } from "../utils/safeLogger.js";

// Gemini occasionally rejects an embedding batch during high load
// (rate limits, transient 503s). One immediate retry recovers the
// vast majority of these transient failures without meaningfully
// slowing the upload response — only a genuinely persistent outage
// falls through to the embeddingFailed flag below.
const embedWithRetry = async (texts, apiKey) => {
  try {
    return await embedTexts(texts, apiKey);
  } catch (err) {
    logSafeWarning("Upload embedding retry", err);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return await embedTexts(texts, apiKey);
  }
};

export const uploadFiles = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "No files uploaded." });
    }

    const apiKey = req.geminiApiKey;
    const ownerId = getDocumentOwnerId(req.userId, req.deviceId);
    logGuestChatDiagnostic(req, "upload", "request_received", {
      ownerId,
      uploadedDocumentIds: [],
    });

    if (!apiKey) {
      // No server fallback anymore — every user (guest or logged-in) must
      // supply their own Gemini key before any processing happens. Clean
      // up the temp files multer already wrote to disk before rejecting,
      // so a blocked upload doesn't leave orphaned files behind.
      req.files.forEach((file) => {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      });
      return res.status(401).json({
        success: false,
        message: "Please add your Gemini API key before uploading documents.",
      });
    }

    if (!ownerId) {
      req.files.forEach((file) => {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      });
      return res.status(401).json({
        success: false,
        message: "Unable to identify the document owner. Please refresh and try again.",
      });
    }

    const batchId = crypto.randomUUID();

    const results = await Promise.all(
      req.files.map(async (file) => {
        try {
          const extractedText = await extractText(file.path, file.mimetype);

          if (!extractedText || extractedText.trim().length < 20) {
            console.warn("[Upload] No readable text extracted from a file.");
            if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
            return null;
          }

          const chunks = createChunks(extractedText);
          const displayName = generateDisplayName(extractedText, file.originalname);

          // Hash the full extracted text — identical documents
          // (same content) always produce the same hash, letting
          // us detect "already embedded this exact file before".
          const contentHash = crypto
            .createHash("sha256")
            .update(extractedText)
            .digest("hex");

          const documentObject = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            fileName: file.originalname,
            displayName,
            mimetype: file.mimetype,
            extractedText,
            chunks,
            chunkCount: chunks.length,
            batchId,
            contentHash,
            uploadedAt: new Date().toISOString(),
          };

          if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
          return documentObject;
        } catch (err) {
          logGuestChatDiagnostic(req, "upload", "file_processing_error", {
            ownerId,
            error: err,
          });
          logSafeError("Upload file processing", err);
          if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
          return null;
        }
      })
    );

    const processedDocs = results.filter(Boolean);

    if (processedDocs.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No readable text found in uploaded files. Please check the files.",
      });
    }

    knowledgeStore.addBatch(batchId, processedDocs, ownerId);

    // ── EMBED + STORE CHUNKS FOR RAG (with dedupe + retry) ───
    // failedDocumentIds is declared outside the try so it's still
    // readable below when building the response, even though the
    // embedding logic itself lives inside this try/catch.
    let failedDocumentIds = new Set();

    try {
        // For each document, check if this exact content was
        // embedded before (any prior upload — permanent or not).
        // If a full match exists, reuse those vectors instead of
        // calling Gemini again — same content always retrieves
        // identically, so this changes nothing about accuracy.
        const reuseMap = new Map(); // documentId -> ordered embeddings[]

        await Promise.all(
          processedDocs.map(async (doc) => {
            const existing = await DocumentChunk.find({ contentHash: doc.contentHash })
              .sort({ chunkIndex: 1 })
              .limit(doc.chunks.length)
              .lean();

            if (existing.length === doc.chunks.length) {
              reuseMap.set(doc.id, existing.map((e) => e.embedding));
              console.log("[Upload] Reused existing embeddings for a document.");
            }
          })
        );

        // Only chunks from documents WITHOUT a reuse match get
        // sent to Gemini — flattened across docs so it's still
        // as few batched calls as possible.
        const flatChunks = [];
        processedDocs.forEach((doc) => {
          if (reuseMap.has(doc.id)) return;
          doc.chunks.forEach((text, chunkIndex) => {
            flatChunks.push({
              documentId: doc.id,
              ownerId,
              fileName: doc.fileName,
              mimetype: doc.mimetype,
              chunkIndex,
              text,
              contentHash: doc.contentHash,
            });
          });
        });

        // Embed with one automatic retry. If it STILL fails (genuine
        // outage, not a one-off blip), we do NOT let this throw and
        // skip the whole block — that would also silently drop the
        // already-fine REUSED chunks below. Instead we record exactly
        // which documents lost semantic search, insert only what
        // actually succeeded, and let the response/chat layer be
        // honest about it instead of pretending everything worked.
        let embeddings = [];

        if (flatChunks.length > 0) {
          try {
            embeddings = await embedWithRetry(flatChunks.map((c) => c.text), apiKey);
          } catch (embedErr) {
            logGuestChatDiagnostic(req, "upload", "embedding_error", {
              ownerId,
              error: embedErr,
            });
            logSafeError("Upload embedding after retry", embedErr);
            failedDocumentIds = new Set(flatChunks.map((c) => c.documentId));
          }
        }

        const freshChunkDocs = failedDocumentIds.size > 0
          ? []
          : flatChunks.map((chunk, i) => ({
              batchId,
              documentId: chunk.documentId,
              ownerId,
              fileName: chunk.fileName,
              mimetype: chunk.mimetype,
              chunkIndex: chunk.chunkIndex,
              text: chunk.text,
              embedding: embeddings[i],
              contentHash: chunk.contentHash,
            }));

        // Rebuild chunk records for reused documents too — same
        // batchId as this upload, so downstream retrieval scoping
        // (by batchId/documentId) works exactly like a fresh embed.
        // These still get inserted even if the FRESH embedding above
        // failed — reused vectors never depended on that Gemini call.
        const reusedChunkDocs = [];
        processedDocs.forEach((doc) => {
          if (!reuseMap.has(doc.id)) return;
          const vectors = reuseMap.get(doc.id);
          doc.chunks.forEach((text, chunkIndex) => {
            reusedChunkDocs.push({
              batchId,
              documentId: doc.id,
              ownerId,
              fileName: doc.fileName,
              mimetype: doc.mimetype,
              chunkIndex,
              text,
              embedding: vectors[chunkIndex],
              contentHash: doc.contentHash,
            });
          });
        });

        await DocumentChunk.insertMany([...freshChunkDocs, ...reusedChunkDocs]);
      } catch (embedErr) {
        logSafeWarning("Upload embedding persistence", embedErr);
      }

    const processedFiles = processedDocs.map((doc) => ({
      id: doc.id,
      fileName: doc.fileName,
      displayName: doc.displayName,
      mimetype: doc.mimetype,
      chunkCount: doc.chunkCount,
      // Lets the frontend flag "Ask Questions may not work yet for
      // this file" instead of the person only discovering it later
      // via a confusing chat answer.
      embeddingReady: !failedDocumentIds.has(doc.id),
    }));
    logGuestChatDiagnostic(req, "upload", "upload_processed", {
      ownerId,
      uploadedDocumentIds: processedFiles.map((file) => file.id),
    });

    return res.status(200).json({
      success: true,
      files: processedFiles,
      totalDocuments: processedFiles.length,
      batchId,
      hasEmbeddingIssues: failedDocumentIds.size > 0,
    });
  } catch (error) {
    logGuestChatDiagnostic(
      req,
      "upload",
      "request_error",
      {
        ownerId: getDocumentOwnerId(req.userId, req.deviceId),
        error,
      }
    );
    logSafeError("Upload", error);
    return res.status(500).json({ success: false, message: "File processing failed. Please try again." });
  }
};