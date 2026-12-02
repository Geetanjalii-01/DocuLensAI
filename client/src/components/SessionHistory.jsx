// Purpose: Lists saved sessions and loads a selected session.

import { useState, useEffect, useCallback, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiClock, FiTrash2, FiX } from "react-icons/fi";
import { useAuth } from "../context/authContext";
import { getAllSessions, deleteSession } from "../api/sessionApi";
import { useHoverTooltip } from "../hooks/useHoverTooltip";

const formatRelativeTime = (dateString) => {
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString();
};

function SessionHistory({ onSelectSession, refreshTrigger, activeSessionId }) {
  const { user, token } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [loading, startTransition] = useTransition();
  const [error, setError] = useState("");
  const { showTooltip, hideTooltip, tooltipPortal } = useHoverTooltip();

  const loadSessions = useCallback(() => {
    if (!user || !token) return;
    startTransition(async () => {
      setError("");
      try {
        const data = await getAllSessions(token);
        setSessions(data.sessions);
      } catch {
        setError("Failed to load history.");
      }
    });
  }, [startTransition, token, user]);

  // Reload on open or after a newly saved session changes the list.
  useEffect(() => {
    if (isOpen && user && token) loadSessions();
  }, [isOpen, loadSessions, refreshTrigger, token, user]);

  const handleDelete = async (e, sessionId) => {
    e.stopPropagation(); // prevent triggering onSelectSession
    try {
      await deleteSession(sessionId, token);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch {
      setError("Failed to delete session.");
    }
  };

  const handleSelect = (sessionId) => {
    onSelectSession(sessionId);
    setIsOpen(false);
  };

  // Don't render anything for anonymous users — no sessions exist
  if (!user) return null;

  return (
    <>
      {/* TOGGLE BUTTON */}
      <button
        onClick={() => {
          setIsOpen(true);
        }}
        onMouseEnter={(e) => showTooltip(e, "View History", { position: "bottom", align: "start" })}
        onMouseLeave={hideTooltip}
        className="dl-icon-control fixed left-4 top-4 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
      >
        <FiClock className="text-lg" />
      </button>

      {/* SIDEBAR PANEL */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* BACKDROP */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-30 bg-[var(--dl-overlay)]"
            />

            {/* PANEL */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3, ease: "easeOut" }}
              className="dl-surface fixed left-0 top-0 z-40 flex h-full w-[min(85vw,24rem)] max-w-sm flex-col rounded-none border-y-0 border-l-0"
            >
              {/* HEADER */}
              <div className="flex items-center justify-between border-b border-[var(--dl-stroke)] px-5 py-4">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--dl-text)]">
                  <FiClock className="text-[var(--dl-accent)]" />
                  History
                </h2>
                <button
                  onClick={() => setIsOpen(false)}
                  className="dl-icon-control flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                >
                  <FiX />
                </button>
              </div>

              {/* SESSION LIST */}
              <div className="flex-1 overflow-y-auto px-3 py-3">
                {loading && (
                  <div className="flex justify-center py-10">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="h-6 w-6 rounded-full border-2 border-[var(--dl-accent-soft)] border-t-[var(--dl-accent)]"
                    />
                  </div>
                )}

                {error && (
                  <p className="py-4 text-center text-sm text-[var(--dl-error-text)]">{error}</p>
                )}

                {!loading && sessions.length === 0 && !error && (
                  <p className="px-4 py-10 text-center text-sm text-[var(--dl-muted)]">
                    No saved sessions yet. Upload a document and generate a response to start building your history.
                  </p>
                )}

                {sessions.map((session) => {
                  const isActiveSession = session.id === activeSessionId;
                  return (
                  // Use a focusable div so the delete button isn't nested in a button.
                  <div
                    key={session.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelect(session.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelect(session.id);
                      }
                    }}
                    className={`group mb-1.5 w-full cursor-pointer rounded-xl border p-3 text-left transition-all focus:outline-none focus:ring-1 focus:ring-[var(--dl-accent)]/40 ${
                      isActiveSession
                        ? "border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)]/50"
                        : "border-transparent hover:border-[var(--dl-stroke)] hover:bg-[var(--dl-canvas)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm truncate ${
                            isActiveSession
                                ? "font-semibold text-[var(--dl-text)]"
                                : "font-medium text-[var(--dl-text)]"
                          }`}
                        >
                          {session.title}
                        </p>
                        <p className="mt-1 text-xs text-[var(--dl-muted)]">
                          {formatRelativeTime(session.lastOpenedAt)} ·{" "}
                          {session.documentNames.length} file
                          {session.documentNames.length > 1 ? "s" : ""}
                        </p>
                        {/* Show which modes have cached responses */}
                        <div className="flex gap-1.5 mt-2">
                          {session.hasResponses.summary && (
                            <span className="rounded border border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] px-1.5 py-0.5 text-[10px] text-[var(--dl-accent)]">
                              Summary
                            </span>
                          )}
                          {session.hasResponses.notes && (
                            <span className="rounded border border-[var(--dl-stroke)] bg-[var(--dl-canvas)] px-1.5 py-0.5 text-[10px] text-[var(--dl-muted)]">
                              Notes
                            </span>
                          )}
                          {session.hasResponses.explain && (
                            <span className="rounded border border-[var(--dl-stroke)] bg-[var(--dl-canvas)] px-1.5 py-0.5 text-[10px] text-[var(--dl-muted)]">
                              Explain
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={(e) => handleDelete(e, session.id)}
                        onMouseEnter={(e) => showTooltip(e, "Delete session", { position: "top", align: "end" })}
                        onMouseLeave={hideTooltip}
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--dl-muted)] opacity-100 transition-opacity hover:bg-[var(--dl-error-bg)] hover:text-[var(--dl-error-text)] sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <FiTrash2 className="text-sm" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>

              {/* FOOTER NOTE */}
              <div className="border-t border-[var(--dl-stroke)] px-5 py-3">
                <p className="text-center text-[11px] text-[var(--dl-muted)]">
                  Up to 20 sessions are kept. Oldest are removed automatically.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {tooltipPortal}
    </>
  );
}

export default SessionHistory;