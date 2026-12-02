// Purpose: Coordinates document selection, analysis modes, responses, and chat.

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiUploadCloud } from "react-icons/fi";
import { useAuth } from "../context/authContext";
import { AI_MODES } from "../constants/documentModes";
import { useFileUpload } from "../hooks/useFileUpload";
import { useSessionLoader } from "../hooks/useSessionLoader";
import { useAIGeneration } from "../hooks/useAIGeneration";
import { useDesktopSessions } from "../hooks/useDesktopSessions";
import { useGuestSessionSync } from "../hooks/useGuestSessionSync";
import LoginButton from "./LoginButton";
import FileDropzone from "./upload/FileDropzone";
import ModeSelector from "./upload/ModeSelector";
import FullScreenView from "./upload/FullScreenView";

function UploadBox({
  geminiKey,
  preloadedSession,
  onSessionSaved,
  onHeroVisibilityChange,
  onFullScreenChatChange,
  guestRequestsRemaining,
  showGuestLimitModal,
}) {
  const { user, token } = useAuth();

  const [error, setError] = useState("");
  const [isProcessed, setIsProcessed] = useState(false);
  const [processedFileNames, setProcessedFileNames] = useState([]);
  const [processedDocs, setProcessedDocs] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeMode, setActiveMode] = useState(null);
  const [aiResult, setAiResult] = useState("");
  const [glossary, setGlossary] = useState([]);
  const [aiSourceFileNames, setAiSourceFileNames] = useState([]);
  const [cachedResults, setCachedResults] = useState({});
  const [showChat, setShowChat] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [currentSessionTitle, setCurrentSessionTitle] = useState(null);
  const [isTitleLoading, setIsTitleLoading] = useState(false);
  const [currentBatchId, setCurrentBatchId] = useState(null);
  const [preloadedChatHistory, setPreloadedChatHistory] = useState([]);
  const [copied, setCopied] = useState(false);

  const {
    files,
    needsProcessing,
    loading,
    isDragging,
    handleFilesChange,
    removeFile,
    handleUpload,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    setFiles,
    setNeedsProcessing,
  } = useFileUpload({
    user,
    token,
    guestRequestsRemaining,
    onSessionSaved,
    setProcessedFileNames,
    setProcessedDocs,
    setSelectedIds,
    setIsProcessed,
    setCurrentBatchId,
    setCurrentSessionId,
    setCurrentSessionTitle,
    setIsTitleLoading,
    setError,
    setAiResult,
    setGlossary,
    setActiveMode,
    setCachedResults,
    setPreloadedChatHistory,
    setShowChat,
  });

  const { isLoadingPreload, loadSessionById } = useSessionLoader({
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
  });

  const isPreloadedSession = selectedIds.some((id) => id.startsWith("preloaded-"));

  // Maps the currently checked document ids to their real fileName —
  // same key generateFromSession/chatController match against for a
  // reopened session, so Summary/Notes/Explain and Chat both honor
  // checkboxes consistently.
  const selectedFileNames = processedDocs
    .filter((doc) => selectedIds.includes(doc.id))
    .map((doc) => doc.fileName);

  const { aiLoading, analysisStage, generateContent, handleNavSelect } = useAIGeneration({
    user,
    token,
    selectedIds,
    selectedFileNames,
    cachedResults,
    setCachedResults,
    setAiResult,
    setGlossary,
    setActiveMode,
    setError,
    setSourceFileNames: setAiSourceFileNames,
    currentSessionId,
    currentBatchId,
    setMenuOpen,
  });

  const isFullScreenOpen = isProcessed && !needsProcessing && showChat;

  useEffect(() => {
    if (onFullScreenChatChange) {
      onFullScreenChatChange(isFullScreenOpen);
    }
  }, [isFullScreenOpen, onFullScreenChatChange]);

  const { deskSessions, deskSessionsLoading, handleDeleteDeskSession } = useDesktopSessions({
    user,
    token,
    isFullScreenOpen,
  });

  useGuestSessionSync({
    user,
    isProcessed,
    processedDocs,
    selectedIds,
    currentBatchId,
    preloadedChatHistory,
    cachedResults,
    setProcessedDocs,
    setProcessedFileNames,
    setSelectedIds,
    setIsProcessed,
    setNeedsProcessing,
    setCurrentBatchId,
    setPreloadedChatHistory,
    setCachedResults,
    setShowChat,
  });

  useEffect(() => {
    if (onHeroVisibilityChange) {
      onHeroVisibilityChange(files.length > 0 || processedDocs.length > 0);
    }
  }, [files.length, processedDocs.length, onHeroVisibilityChange]);

  const handleCopy = () => {
    navigator.clipboard.writeText(aiResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCloseFullScreen = () => {
    setFiles([]);
    setNeedsProcessing(false);
    setIsProcessed(false);
    setProcessedFileNames([]);
    setProcessedDocs([]);
    setSelectedIds([]);
    setAiResult("");
    setGlossary([]);
    setAiSourceFileNames([]);
    setActiveMode(null);
    setCachedResults({});
    setShowChat(false);
    setCurrentSessionId(null);
    setCurrentSessionTitle(null);
    setIsTitleLoading(false);
    setCurrentBatchId(null);
    setPreloadedChatHistory([]);
    setError("");
  };

  const hasAnyFiles = files.length > 0 || processedDocs.length > 0;
  const isReviewingFiles = hasAnyFiles && !isProcessed;
  const activeModeInfo = AI_MODES.find((m) => m.type === activeMode);

  return (
    <div
      className={
        isReviewingFiles
          ? "min-h-[70vh] sm:min-h-[75vh] flex items-center justify-center"
          : ""
      }
    >
      {!user &&
        guestRequestsRemaining === 0 &&
        !showGuestLimitModal &&
        !isFullScreenOpen && (
          <div className="mx-auto mt-5 flex w-full max-w-3xl flex-col items-center justify-between gap-3 rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)]/50 px-4 py-4 text-center sm:flex-row sm:px-5 sm:text-left">
            <p className="text-sm text-[var(--dl-text)]">
              You’ve used your 5 free requests. Sign in to keep going and save
              your document history.
            </p>
            <LoginButton />
          </div>
        )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`dl-surface ${isReviewingFiles ? "w-full" : "mt-8 sm:mt-10"} rounded-[24px] p-4 transition-all duration-200 sm:rounded-[28px] sm:p-7 lg:p-9 ${
          isDragging
            ? "scale-[1.005] ring-1 ring-[var(--dl-accent)]/30"
            : ""
        }`}
      >
        <AnimatePresence>
          {isDragging && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[var(--dl-overlay-soft)]"
            >
              <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-[var(--dl-stroke-strong)] bg-[var(--dl-surface)] px-8 py-6">
                <FiUploadCloud className="text-5xl text-[var(--dl-accent)]" />
                <p className="font-medium text-[var(--dl-text)]">Drop files to upload</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isLoadingPreload && (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="h-10 w-10 rounded-full border-4 border-[var(--dl-accent-soft)] border-t-[var(--dl-accent)]"
            />
            <p className="text-sm text-[var(--dl-muted)]">Loading session...</p>
          </div>
        )}

        {!isLoadingPreload && (
          <FileDropzone
            hasAnyFiles={hasAnyFiles}
            files={files}
            processedFileNames={processedFileNames}
            needsProcessing={needsProcessing}
            loading={loading}
            error={error}
            removeFile={removeFile}
            handleFilesChange={handleFilesChange}
            handleUpload={handleUpload}
          >
            <ModeSelector
              isVisible={isProcessed && !needsProcessing && !showChat}
              processedDocs={processedDocs}
              processedFileNames={processedFileNames}
              selectedIds={selectedIds}
              setSelectedIds={setSelectedIds}
              cachedResults={cachedResults}
              activeMode={activeMode}
              aiLoading={aiLoading}
              analysisStage={analysisStage}
              generateContent={generateContent}
              setShowChat={setShowChat}
              setActiveMode={setActiveMode}
              setAiResult={setAiResult}
              showChat={showChat}
              isPreloadedSession={isPreloadedSession}
              currentSessionId={currentSessionId}
              geminiKey={geminiKey}
              token={token}
              preloadedChatHistory={preloadedChatHistory}
              aiResult={aiResult}
              glossary={glossary}
              aiSourceFileNames={aiSourceFileNames}
              activeModeInfo={activeModeInfo}
              handleCopy={handleCopy}
              copied={copied}
            />
          </FileDropzone>
        )}
      </motion.div>

      <FullScreenView
        isVisible={isProcessed && !needsProcessing && showChat}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        deskSessions={deskSessions}
        deskSessionsLoading={deskSessionsLoading}
        currentSessionId={currentSessionId}
        currentSessionTitle={currentSessionTitle}
        isTitleLoading={isTitleLoading}
        processedFileNames={processedFileNames}
        activeMode={activeMode}
        setActiveMode={setActiveMode}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        cachedResults={cachedResults}
        handleNavSelect={handleNavSelect}
        loadSessionById={loadSessionById}
        handleDeleteDeskSession={handleDeleteDeskSession}
        user={user}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        handleCloseFullScreen={handleCloseFullScreen}
        processedDocs={processedDocs}
        isPreloadedSession={isPreloadedSession}
        token={token}
        preloadedChatHistory={preloadedChatHistory}
        setPreloadedChatHistory={setPreloadedChatHistory}
        aiLoading={aiLoading}
        analysisStage={analysisStage}
        error={error}
        aiResult={aiResult}
        glossary={glossary}
        aiSourceFileNames={aiSourceFileNames}
        handleCopy={handleCopy}
        copied={copied}
        guestRequestsRemaining={guestRequestsRemaining}
        showGuestLimitModal={showGuestLimitModal}
      />
    </div>
  );
}

export default UploadBox;