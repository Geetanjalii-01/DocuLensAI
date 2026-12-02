// Purpose: Renders the full-screen document chat experience.

import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiMenu, FiX, FiCheck, FiCopy } from "react-icons/fi";
import { NAV_ITEMS, CHAT_SUGGESTIONS } from "../../constants/documentModes";
import ChatPanel from "../ChatPanel";
import LoginButton from "../LoginButton";
import ResponseViewer from "../ResponseViewer";
import DesktopSidebar from "./DesktopSidebar";
import MobileNavMenu from "./MobileNavMenu";
import ScrollToBottomButton from "../ScrollToBottomButton";

function FullScreenView({
  isVisible,
  sidebarOpen,
  setSidebarOpen,
  deskSessions,
  deskSessionsLoading,
  currentSessionId,
  currentSessionTitle,
  isTitleLoading,
  activeMode,
  setActiveMode,
  selectedIds,
  setSelectedIds,
  cachedResults,
  handleNavSelect,
  loadSessionById,
  handleDeleteDeskSession,
  user,
  menuOpen,
  setMenuOpen,
  handleCloseFullScreen,
  processedDocs,
  processedFileNames,
  isPreloadedSession,
  token,
  preloadedChatHistory,
  setPreloadedChatHistory,
  aiLoading,
  analysisStage,
  error,
  aiResult,
  glossary,
  aiSourceFileNames = [],
  handleCopy,
  copied,
  guestRequestsRemaining,
  showGuestLimitModal,
}) {
  // Top header subtitle is always the session title (Groq-generated) or
  // filename fallback — constant regardless of which mode is active.
  // Never overridden by which files a Summary/Notes/Explain result came from.
  const sessionSubtitle = currentSessionTitle
    ? currentSessionTitle
    : isTitleLoading
    ? null
    : processedFileNames?.length > 1
    ? `${processedFileNames.length} documents`
    : processedFileNames?.[0];

  // Compact "Based on: X" label shown INSIDE the mode content panel only —
  // never in the top header.
  const modeSourceLabel =
    activeMode !== null && aiSourceFileNames.length > 0
      ? aiSourceFileNames.length === 1
        ? aiSourceFileNames[0]
        : aiSourceFileNames.length === processedFileNames?.length
        ? `All ${aiSourceFileNames.length} documents`
        : `${aiSourceFileNames.length} of ${processedFileNames?.length} documents`
      : null;

  const selectedFileNames = processedDocs
    .filter((doc) => selectedIds.includes(doc.id))
    .map((doc) => doc.fileName);

  const modeScrollRef = useRef(null);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex bg-[var(--dl-canvas)]"
        >
          <DesktopSidebar
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            activeMode={activeMode}
            selectedIds={selectedIds}
            cachedResults={cachedResults}
            handleNavSelect={handleNavSelect}
            user={user}
            deskSessionsLoading={deskSessionsLoading}
            deskSessions={deskSessions}
            currentSessionId={currentSessionId}
            loadSessionById={loadSessionById}
            handleDeleteDeskSession={handleDeleteDeskSession}
            processedDocs={processedDocs}
            setSelectedIds={setSelectedIds}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            <div className="relative flex min-h-16 shrink-0 items-center justify-between border-b border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-3 py-2 sm:px-6">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="dl-icon-control flex h-9 w-9 items-center justify-center rounded-xl sm:hidden"
                data-tooltip="Switch section"
                data-tooltip-pos="bottom"
                data-tooltip-align="start"
              >
                {menuOpen ? <FiX className="text-lg" /> : <FiMenu className="text-lg" />}
              </button>

              <div className="min-w-0 flex-1 px-2 text-center">
                <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--dl-accent)]">
                  DocuLens AI
                </p>
                <h2 className="truncate text-sm font-semibold leading-tight text-[var(--dl-text)] sm:text-base">
                  {NAV_ITEMS.find((n) => n.type === activeMode)?.label || "Chat"}
                </h2>
                {sessionSubtitle && (
                  <p className="mt-0.5 hidden truncate text-[11px] font-medium leading-tight text-[var(--dl-muted)] sm:block">
                    {sessionSubtitle}
                  </p>
                )}
              </div>

              <button
                onClick={() =>
                  activeMode === null
                    ? handleCloseFullScreen()
                    : setActiveMode(null)
                }
                className="dl-icon-control flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
                data-tooltip={
                  activeMode === null
                    ? "Close and return to upload screen"
                    : "Back to chat"
                }
                data-tooltip-pos="bottom"
                data-tooltip-align="end"
              >
                <FiX className="text-lg" />
              </button>

              <MobileNavMenu
                menuOpen={menuOpen}
                setMenuOpen={setMenuOpen}
                activeMode={activeMode}
                handleNavSelect={handleNavSelect}
                selectedIds={selectedIds}
                cachedResults={cachedResults}
                processedDocs={processedDocs}
                setSelectedIds={setSelectedIds}
              />
            </div>

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {activeMode === null &&
                !user &&
                guestRequestsRemaining === 0 &&
                !showGuestLimitModal && (
                  <div className="shrink-0 border-b border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-4 py-3 sm:px-6">
                    <div className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-3 sm:flex-row">
                      <p className="text-center text-sm text-[var(--dl-muted)] sm:text-left">
                        You’ve used your 5 free requests. Sign in to continue and
                        save your document history.
                      </p>
                      <LoginButton />
                    </div>
                  </div>
                )}
              {activeMode === null && error && (
                <p className="shrink-0 px-4 py-2 text-center text-sm text-[var(--dl-error-text)]">
                  {error}
                </p>
              )}
              {activeMode === null ? (
                <ChatPanel
                  selectedIds={selectedIds}
                  selectedFileNames={selectedFileNames}
                  isPreloadedSession={isPreloadedSession}
                  currentSessionId={currentSessionId}
                  token={token}
                  messages={preloadedChatHistory}
                  setMessages={setPreloadedChatHistory}
                  suggestions={CHAT_SUGGESTIONS}
                  modeOptions={NAV_ITEMS.filter((n) => n.type !== null)}
                  onSelectMode={handleNavSelect}
                  fullScreen
                />
              ) : (
                <div className="relative min-h-0 flex-1">
                  <div className="pointer-events-none absolute top-0 inset-x-0 h-6 sm:h-8 z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
                  <div ref={modeScrollRef} className="h-full overflow-y-auto px-4 py-5 sm:px-6 sm:py-7">
                  <div className="max-w-3xl mx-auto">
                    {/* First-ever generation for this mode — nothing on
                        screen yet, show the full loading state. */}
                    {aiLoading && !aiResult && (
                      <div className="flex flex-col items-center gap-4 py-16">
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{
                            repeat: Infinity,
                            duration: 1.2,
                            ease: "linear",
                          }}
                          className="h-10 w-10 rounded-full border-4 border-[var(--dl-accent-soft)] border-t-[var(--dl-accent)]"
                        />
                        <p className="text-center font-medium text-[var(--dl-accent)]">
                          {analysisStage || "Analyzing documents..."}
                        </p>
                      </div>
                    )}

                    {!aiLoading && !aiResult && error && (
                      <p className="py-6 text-center text-sm text-[var(--dl-error-text)]">{error}</p>
                    )}

                    {aiResult && (
                    <motion.div
                      key={activeMode}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25 }}
                      className="relative"
                    >
                      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
                        <div className="min-w-0">
                          {modeSourceLabel && (
                            <p className="truncate text-xs text-[var(--dl-muted)]">
                              Based on: <span className="text-[var(--dl-accent)]">{modeSourceLabel}</span>
                            </p>
                          )}
                        </div>
                        <button
                          onClick={handleCopy}
                          className="dl-icon-control group relative flex shrink-0 cursor-pointer items-center justify-center rounded-lg p-2 text-xs"
                        >
                          {copied ? (
                            <FiCheck className="text-sm" />
                          ) : (
                            <FiCopy className="text-sm" />
                          )}
                          <span className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 z-20 hidden sm:flex flex-col items-center opacity-0 scale-95 transition-all duration-150 sm:group-hover:opacity-100 sm:group-hover:scale-100">
                            <span className="rounded-md border border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--dl-text)] shadow-lg whitespace-nowrap">
                              {copied ? "Copied" : "Copy"}
                            </span>
                            <span className="-mt-1 h-2 w-2 rotate-45 border-l border-t border-[var(--dl-stroke)] bg-[var(--dl-surface)]" />
                          </span>
                        </button>
                      </div>
                      <div
                        className={`transition-opacity duration-500 ${
                          aiLoading ? "opacity-0 pointer-events-none" : "opacity-100"
                        }`}
                      >
                        <ResponseViewer content={aiResult} glossary={glossary} />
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
                            className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[var(--dl-surface-overlay)]"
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
                    </motion.div>
                  )}
                  </div>
                  </div>

                  <div className="absolute bottom-3 inset-x-0 z-20 flex justify-center">
                    <ScrollToBottomButton
                      scrollRef={modeScrollRef}
                      contentVersion={aiResult}
                      isLoading={aiLoading}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default FullScreenView;