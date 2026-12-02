// Purpose: Lets users choose the document analysis mode.

import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AI_MODES } from "../../constants/documentModes";
import { getFileIcon } from "../../utils/fileIcons";
import ResponseViewer from "../ResponseViewer";
import ScrollToBottomButton from "../ScrollToBottomButton";

function ModeSelector({
  isVisible,
  processedDocs,
  processedFileNames,
  selectedIds,
  setSelectedIds,
  cachedResults,
  activeMode,
  aiLoading,
  analysisStage,
  generateContent,
  setShowChat,
  setActiveMode,
  setAiResult,
  showChat,
  aiResult,
  glossary,
  aiSourceFileNames = [],
  activeModeInfo,
  handleCopy,
  copied,
}) {
  const responseScrollRef = useRef(null);

  const modeSourceLabel =
    aiSourceFileNames.length > 0
      ? aiSourceFileNames.length === 1
        ? aiSourceFileNames[0]
        : aiSourceFileNames.length === processedFileNames.length
        ? `All ${aiSourceFileNames.length} documents`
        : `${aiSourceFileNames.length} of ${processedFileNames.length} documents`
      : processedFileNames.length > 1
      ? `${processedFileNames.length} documents`
      : processedFileNames[0];

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6"
        >
          {processedDocs.length > 1 && (
            <div className="dl-surface-subtle mb-5 rounded-2xl p-3.5 sm:p-4">
              <div className="flex flex-col gap-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-medium text-[var(--dl-text)]">
                      Choose your source documents
                    </p>
                    <p className="mt-1 text-xs text-[var(--dl-muted)]">
                      Analysis and answers use only selected files.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 sm:justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds(processedDocs.map((doc) => doc.id))
                      }
                      className="cursor-pointer rounded-lg border border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--dl-accent)] transition hover:brightness-95"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="dl-icon-control cursor-pointer rounded-lg px-3 py-1.5 text-xs"
                    >
                      Clear selection
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {processedDocs.map((doc) => {
                    const isSelected = selectedIds.includes(doc.id);
                    return (
                      <label
                        key={doc.id}
                        className={`flex min-w-0 cursor-pointer select-none items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                          isSelected
                            ? "border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)]/50"
                            : "border-[var(--dl-stroke)] bg-[var(--dl-surface)] hover:border-[var(--dl-stroke-strong)] hover:bg-[var(--dl-canvas)]"
                        }`}
                      >
                        <div className="flex items-center gap-3 overflow-hidden min-w-0 flex-1">
                          <span className="text-lg shrink-0">
                            {getFileIcon(doc.fileName)}
                          </span>
                          <div className="overflow-hidden min-w-0 flex-1">
                            <div className="truncate text-sm font-medium text-[var(--dl-text)]">
                              {doc.displayName || doc.fileName}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--dl-muted)]">
                              {doc.chunkCount} chunks parsed
                            </div>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            // NOTE: cache is already scoped per-selection via
                            // its key, so we no longer wipe it here — doing
                            // so previously nuked every already-generated
                            // Summary/Notes/Explain the instant any checkbox
                            // was toggled.
                            setSelectedIds((prev) =>
                              isSelected
                                ? prev.filter((id) => id !== doc.id)
                                : [...prev, doc.id],
                            );
                          }}
                          className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--dl-accent)]"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {AI_MODES.map((mode) => {
              const isActive = activeMode === mode.type;
              const modeCacheKey = `${mode.type}_${[...selectedIds].sort().join(",")}`;
              const isCached = !!cachedResults[modeCacheKey];

              return (
                <motion.button
                  key={mode.type}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    setShowChat(false);
                    generateContent(mode.type);
                  }}
                  disabled={aiLoading || selectedIds.length === 0}
                  className={`relative flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                    isActive
                      ? "border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent-hover)] shadow-sm"
                      : "border-[var(--dl-stroke)] bg-[var(--dl-surface)] text-[var(--dl-muted)] hover:border-[var(--dl-stroke-strong)] hover:bg-[var(--dl-canvas)] hover:text-[var(--dl-text)]"
                  }`}
                >
                  <span className="text-base">{mode.icon}</span>
                  <span>{mode.label}</span>
                  {isCached && (
                    <span
                      className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[var(--dl-success-indicator)]"
                      title="Cached"
                    />
                  )}
                </motion.button>
              );
            })}

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setActiveMode(null);
                setAiResult("");
                setShowChat(true);
              }}
              disabled={selectedIds.length === 0}
              className={`relative flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                showChat
                  ? "border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent-hover)] shadow-sm"
                  : "border-[var(--dl-stroke)] bg-[var(--dl-surface)] text-[var(--dl-muted)] hover:border-[var(--dl-stroke-strong)] hover:bg-[var(--dl-canvas)] hover:text-[var(--dl-text)]"
              }`}
            >
              <span className="text-base">💬</span>
              <span>Ask Questions</span>
            </motion.button>
          </div>

          {/* First-ever generation — nothing to show yet, use the full spinner. */}
          <AnimatePresence>
            {aiLoading && !aiResult && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-10 flex flex-col items-center gap-4"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    repeat: Infinity,
                    duration: 1.2,
                    ease: "linear",
                  }}
                  className="h-10 w-10 rounded-full border-4 border-[var(--dl-accent-soft)] border-t-[var(--dl-accent)]"
                />
                <div className="text-center">
                  <p className="font-medium text-[var(--dl-accent)]">
                    {analysisStage || "Analyzing documents..."}
                  </p>
                  <p className="mt-1 text-sm text-[var(--dl-muted)]">
                    {activeMode === "summary" &&
                      "Building a precise overview..."}
                    {activeMode === "notes" &&
                      "Creating revision-ready notes..."}
                    {activeMode === "explain" &&
                      "Preparing a clear explanation..."}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Once anything has been generated, the panel stays up — a
              regeneration (new selection, cache miss) dims it and shows a
              status line instead of hiding the content. */}
          <AnimatePresence>
            {aiResult && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mt-8"
              >
                <div className="dl-surface-subtle overflow-hidden rounded-2xl">
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--dl-stroke)] px-3 py-3 sm:px-5 sm:py-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg shrink-0">
                        {activeModeInfo?.icon}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-[var(--dl-text)]">
                          {activeModeInfo?.label}
                        </h3>
                        {modeSourceLabel && (
                          <p className="mt-0.5 truncate text-[11px] text-[var(--dl-muted)]">
                            Sources: <span className="text-[var(--dl-accent)]">{modeSourceLabel}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={handleCopy}
                      className="dl-icon-control group relative flex shrink-0 cursor-pointer items-center justify-center rounded-lg p-2 text-xs"
                    >
                      <span>{copied ? "✓" : "⧉"}</span>
                      <span className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 z-20 hidden sm:flex flex-col items-center opacity-0 scale-95 transition-all duration-150 sm:group-hover:opacity-100 sm:group-hover:scale-100">
                        <span className="dl-surface whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--dl-text)] shadow-lg">
                          {copied ? "Copied" : "Copy"}
                        </span>
                        <span className="-mt-1 h-2 w-2 rotate-45 border-l border-t border-[var(--dl-stroke)] bg-[var(--dl-surface)]" />
                      </span>
                    </button>
                  </div>

                  <div className="relative max-h-[78vh] sm:max-h-[80vh]">
                    <div className="pointer-events-none absolute top-0 inset-x-0 h-6 sm:h-8 z-10 [mask-image:linear-gradient(to_bottom,black,transparent)] rounded-t-2xl" />
                    <div
                      ref={responseScrollRef}
                      className={`h-full overflow-y-auto px-3 sm:px-6 py-4 sm:py-5 transition-opacity duration-500 ${
                        aiLoading ? "opacity-0 pointer-events-none" : "opacity-100"
                      }`}
                    >
                      <ResponseViewer content={aiResult} glossary={glossary} />
                    </div>

                    <div className="absolute bottom-3 inset-x-0 z-20 flex justify-center">
                      <ScrollToBottomButton
                        scrollRef={responseScrollRef}
                        contentVersion={aiResult}
                        isLoading={aiLoading}
                      />
                    </div>

                    {/* Centered "generating" overlay — the previous result
                        fades out smoothly and this fades in over it while a
                        new selection's Summary/Notes/Explain is produced. */}
                    <AnimatePresence>
                      {aiLoading && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.35 }}
                          className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-[var(--dl-surface-overlay)]"
                        >
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
                            className="h-10 w-10 rounded-full border-4 border-[var(--dl-accent-soft)] border-t-[var(--dl-accent)]"
                          />
                          <p className="px-4 text-center text-sm font-medium text-[var(--dl-accent)]">
                            {analysisStage || "Analyzing documents..."}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ModeSelector;