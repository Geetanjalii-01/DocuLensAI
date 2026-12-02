// Purpose: Loads a saved session into the document workspace.

import { useEffect, useTransition, useCallback } from "react";
import { getSessionById } from "../api/sessionApi";

export function useSessionLoader({
  token,
  preloadedSession,
  setCurrentSessionId,
  setCurrentSessionTitle,
  setProcessedDocs,
  setProcessedFileNames,
  setSelectedIds,
  setIsProcessed,
  setNeedsProcessing,
  setFiles,
  setCachedResults,
  setAiResult,
  setActiveMode,
  setPreloadedChatHistory,
  setShowChat,
  setMenuOpen,
  setError,
  setGlossary,
}) {
  const [isLoadingPreload, startTransition] = useTransition();

  // Loads any past session into the current view — used both when
  // App.jsx passes a `preloadedSession` id (mobile history sidebar) and
  // when a session is clicked directly from the desktop sidebar.
  const loadSessionById = useCallback((sessionId) => {
    startTransition(async () => {
      let session;
      try {
        const data = await getSessionById(sessionId, token);
        session = data.session;
      } catch {
        setError("Failed to load this session.");
        return;
      }

      setError("");

      setCurrentSessionId(session.id);
      setCurrentSessionTitle(session.title || null);
      setProcessedDocs(
        session.documents.map((d, i) => ({
          id: `preloaded-${i}`,
          fileName: d.fileName,
          displayName: d.displayName || d.fileName,
          mimetype: d.mimetype,
          chunkCount: d.chunkCount,
        })),
      );
      setProcessedFileNames(
        session.documents.map((d) => d.displayName || d.fileName),
      );
      setSelectedIds(session.documents.map((_, i) => `preloaded-${i}`));
      setIsProcessed(true);
      setNeedsProcessing(false);
      setFiles([]);

      const preloadedCache = {};
      ["summary", "notes", "explain"].forEach((type) => {
        if (session.responses?.[type]?.result) {
          const cacheKey = `${type}_${session.documents
            .map((_, i) => `preloaded-${i}`)
            .sort()
            .join(",")}`;
          preloadedCache[cacheKey] = {
            result: session.responses[type].result,
            glossary: session.responses[type].glossary || [],
            // Older cached responses were always generated from the full
            // session — this keeps the "generated from" label accurate
            // for them until the user regenerates with a subset.
            sourceFileNames: session.documents.map((d) => d.fileName),
          };
        }
      });

      // Restore results generated from a SPECIFIC subset of documents too —
      // maps each saved fileName back to its matching "preloaded-i" id
      // (same index-based scheme used above) so the cache key lines up
      // exactly with what generateContent() computes when that subset
      // is reselected, letting it load instantly instead of regenerating.
      (session.scopedResponses || []).forEach((entry) => {
        const matchingIds = entry.fileNames
          .map((fn) => {
            const idx = session.documents.findIndex((d) => d.fileName === fn);
            return idx !== -1 ? `preloaded-${idx}` : null;
          })
          .filter(Boolean);

        if (matchingIds.length === 0) return;

        const cacheKey = `${entry.type}_${[...matchingIds].sort().join(",")}`;
        preloadedCache[cacheKey] = {
          result: entry.result,
          glossary: entry.glossary || [],
          sourceFileNames: entry.fileNames,
        };
      });

      setCachedResults(preloadedCache);
      setAiResult("");
      setGlossary([]);
      setActiveMode(null);

      const savedMessages = (session.chatHistory || []).map((m) => ({
        role: m.role,
        content: m.content,
        sources: m.sources || [],
      }));
      setPreloadedChatHistory(savedMessages);

      // Land directly in the full-screen view, same as a fresh upload.
      setShowChat(true);
      setMenuOpen(false);
    });
  }, [
    setActiveMode,
    setAiResult,
    setCachedResults,
    setCurrentSessionId,
    setCurrentSessionTitle,
    setError,
    setFiles,
    setGlossary,
    setIsProcessed,
    setMenuOpen,
    setNeedsProcessing,
    setPreloadedChatHistory,
    setProcessedDocs,
    setProcessedFileNames,
    setSelectedIds,
    setShowChat,
    startTransition,
    token,
  ]);

  // ── LOAD A PRELOADED SESSION (from App.jsx's mobile history sidebar) ──
  useEffect(() => {
    if (!preloadedSession) return;
    loadSessionById(preloadedSession);
  }, [loadSessionById, preloadedSession]);

  return { isLoadingPreload, loadSessionById };
}