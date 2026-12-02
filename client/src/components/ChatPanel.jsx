// Purpose: Renders chat controls and document-grounded conversation history.

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiSend, FiMessageCircle, FiMenu, FiFileText } from "react-icons/fi";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { askQuestion, askQuestionFromSession } from "../api/chatApi";
import ScrollToBottomButton from "./ScrollToBottomButton";
import { createChatAnswerCacheKey } from "../utils/chatAnswerCache";
import { runSessionScopedRequest } from "../utils/sessionScopedRequest";

const MAX_QUESTION_LENGTH = 500;

// Strips any stray emoji/icon glyph Gemini might occasionally prepend to a
// "#### filename.pdf" heading despite being told not to — belt-and-suspenders
// so the UI never renders a duplicate icon next to our own <FiFileText> below.
const stripLeadingEmoji = (text = "") =>
  text.replace(/^(?:\p{Extended_Pictographic}|\u200d|\ufe0f|\s)+/gu, "").trim();

function ChatPanel({
  selectedIds,
  selectedFileNames = [],
  currentSessionId,
  token,
  // Messages now live in the parent (UploadBox) instead of local state —
  // this guarantees the conversation survives no matter what causes
  // ChatPanel to re-render (checkbox toggles, prop changes, etc.),
  // since there's no internal state left here to lose.
  messages = [],
  setMessages = () => {},
  suggestions = [],
  fullScreen = false,
  modeOptions = [],
  onSelectMode,
}) {
  const [input, setInput] = useState("");
  const [loadingRequest, setLoadingRequest] = useState(null);
  const [requestError, setRequestError] = useState(null);
  const loading = Boolean(
    loadingRequest && loadingRequest.sessionId === currentSessionId,
  );
  const error =
    requestError?.sessionId === currentSessionId ? requestError.message : "";
  const [copiedIndex, setCopiedIndex] = useState(null);
  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);
  const activeSessionIdRef = useRef(currentSessionId);

  useLayoutEffect(() => {
    activeSessionIdRef.current = currentSessionId;
  }, [currentSessionId]);

  // Always-visible copy feedback for a specific message bubble —
  const handleCopyMessage = (content, index) => {
    navigator.clipboard.writeText(content);
    setCopiedIndex(index);
    setTimeout(() => {
      setCopiedIndex((current) => (current === index ? null : current));
    }, 2000);
  };

  // Scroll only the chat's own inner list — NOT the page.
  // scrollIntoView() was scrolling the whole document (since the
  // target sits deep in the page), which pushed the header off
  // screen every time the chat opened. Setting scrollTop directly
  // on the container fixes this without touching page scroll.
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  // Nice touch: focus the input the moment the panel opens.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Keep repeated questions scoped to this session and its selected documents.
  const answerCacheRef = useRef(new Map());

  const sendMessage = async (rawQuestion) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const requestSessionId = currentSessionId;
    const cacheKey = createChatAnswerCacheKey({
      currentSessionId: requestSessionId,
      selectedIds,
      question,
    });
    const cached = answerCacheRef.current.get(cacheKey);

    setInput("");
    setRequestError({ sessionId: currentSessionId, message: "" });
    setMessages((prev) => [...prev, { role: "user", content: question }]);

    if (cached) {
      // Instant, zero-cost repeat answer — no API call.
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: cached.answer, sources: cached.sources, cached: true },
      ]);
      return;
    }

    const loadingRequestToken = {};
    setLoadingRequest({
      sessionId: requestSessionId,
      token: loadingRequestToken,
    });

    const history = messages
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    await runSessionScopedRequest({
      sessionId: requestSessionId,
      getActiveSessionId: () => activeSessionIdRef.current,
      request: () => {
        // Only the last few exchanges are sent — keeps every request small
        // regardless of how long the chat gets.
        // Persist whenever a session exists, whether newly saved or reopened.
        if (requestSessionId && token) {
          return askQuestionFromSession(
            question,
            requestSessionId,
            history,
            token,
            selectedFileNames,
          );
        }
        return askQuestion(question, selectedIds, history);
      },
      onSuccess: (data) => {
        answerCacheRef.current.set(cacheKey, {
          answer: data.answer,
          sources: data.sources || [],
        });

        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.answer,
            sources: data.sources || [],
            warning: data.warning || false,
          },
        ]);
      },
      onFailure: (err) => {
        // GUEST_LIMIT_REACHED already shows a clear full-screen modal
        // (see App.jsx) — no need to also show a redundant inline error.
        if (err.response?.data?.code !== "GUEST_LIMIT_REACHED") {
          setRequestError({
            sessionId: requestSessionId,
            message:
              err.response?.data?.message ||
              "Failed to get an answer. Please try again.",
          });
        }
        setMessages((prev) => prev.slice(0, -1)); // remove the pending question on failure
      },
      onSettled: () => {
        setLoadingRequest((activeRequest) =>
          activeRequest?.token === loadingRequestToken ? null : activeRequest
        );
      },
    });
  };

  const handleSend = () => sendMessage(input);

  const handleSuggestionClick = (suggestion) => sendMessage(suggestion);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className={`flex flex-col overflow-hidden ${
        fullScreen
          ? "h-full"
          : "dl-surface-subtle h-[70vh] max-h-[600px] rounded-2xl"
      }`}
    >
      {!fullScreen && (
        <div className="flex items-center gap-3 border-b border-[var(--dl-stroke)] px-4 py-3.5 sm:px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)]">
            <FiMessageCircle className="text-sm text-[var(--dl-accent)]" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[var(--dl-text)]">Ask Questions</h3>
            <p className="mt-0.5 text-[11px] text-[var(--dl-muted)]">Grounded in your selected files</p>
          </div>
        </div>
      )}

      <div className="relative flex-1 min-h-0">
        <div className="pointer-events-none absolute top-0 inset-x-0 h-6 sm:h-8 z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div
          ref={messagesContainerRef}
          className={`h-full overflow-y-auto px-4 sm:px-5 py-4 space-y-4 ${
            fullScreen ? "max-w-3xl w-full mx-auto" : ""
          }`}
        >
        <AnimatePresence>
          {messages.length === 0 && (
            <motion.div
              key="chat-empty-state"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
              className="flex flex-col items-center justify-center h-full py-10 gap-5"
            >
              <p className="max-w-sm px-4 text-center text-sm leading-6 text-[var(--dl-muted)]">
                Ask anything about your document(s) — answers are grounded
                only in what they actually contain.
              </p>

              {/* MOBILE: mode buttons — the hamburger isn't obvious to a
                  first-time user, so surface Summary/Notes/Explain here too. */}
              {modeOptions.length > 0 && (
                <div className="sm:hidden flex flex-col items-center gap-3 w-full px-4">
                  <div className="grid grid-cols-3 gap-2 w-full max-w-sm">
                    {modeOptions.map((item) => {
                      const ModeIcon = item.Icon;
                      return (
                        <button
                          key={item.label}
                          onClick={() => onSelectMode && onSelectMode(item.type)}
                          className="dl-surface-subtle flex cursor-pointer flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-[var(--dl-text)] transition hover:border-[var(--dl-stroke-strong)] hover:bg-[var(--dl-canvas)]"
                        >
                          <ModeIcon className="text-base text-[var(--dl-accent)]" />
                          <span className="text-xs">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="flex items-center gap-1 text-center text-[11px] text-[var(--dl-muted)]">
                    <FiMenu className="text-xs" />
                    Also available anytime from the menu, top-left
                  </p>
                </div>
              )}

              {/* DESKTOP: sidebar already covers navigation, so keep the
                  original question suggestions here instead. */}
              {suggestions.length > 0 && (
                <div className="hidden sm:flex flex-wrap justify-center gap-2 max-w-lg px-2">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestionClick(s)}
                      className="dl-surface-subtle cursor-pointer rounded-full px-3.5 py-2 text-xs text-[var(--dl-muted)] transition hover:border-[var(--dl-stroke-strong)] hover:text-[var(--dl-text)] sm:text-sm"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} group`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-6 relative ${
                msg.role === "user"
                  ? "border border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] text-[var(--dl-text)]"
                  : "border border-[var(--dl-stroke)] bg-[var(--dl-surface)] text-[var(--dl-text)]"
              }`}
            >
              {msg.role === "assistant" && (
                <button
                  onClick={() => handleCopyMessage(msg.content, i)}
                  className="dl-icon-control absolute right-[-8px] top-[-8px] flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-xs"
                  data-tooltip="Copy answer"
                >
                  {copiedIndex === i ? "✓" : "⧉"}
                </button>
              )}
              {msg.role === "assistant" ? (
                <div className="prose prose-sm sm:prose lg:prose-lg max-w-none prose-strong:text-[var(--dl-text)] prose-code:text-[var(--dl-accent)] prose-code:bg-[var(--dl-accent-soft)] prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none prose-a:text-[var(--dl-accent)]">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      // Per-document section label — the ONLY place a file
                      // icon is ever added. Plain text, no background pill,
                      // no caps — just a quiet divider so multi-doc answers
                      // are easy to scan without looking like a UI element.
                      h4: ({ children }) => (
                        <div className="mt-5 mb-2 flex items-center gap-1.5 border-b border-[var(--dl-stroke)] pb-1.5 first:mt-0">
                          <FiFileText className="shrink-0 text-xs text-[var(--dl-muted)]" />
                          <span className="truncate text-xs font-medium text-[var(--dl-muted)]">
                            {stripLeadingEmoji(
                              Array.isArray(children) ? children.join("") : String(children ?? "")
                            )}
                          </span>
                        </div>
                      ),
                      hr: () => <div className="my-3 h-px bg-[var(--dl-stroke)]" />,
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              )}
              {msg.cached && (
                <p className="mt-1 text-[10px] text-[var(--dl-accent)]">⚡ Instant — repeated question</p>
              )}
              {msg.warning && (
                <p className="mt-1 text-[10px] text-[var(--dl-warning-text)]">
                  ⚠ Temporary issue — not a gap in your document
                </p>
              )}
              {msg.sources && msg.sources.length > 0 && (() => {
                // Defensive de-dupe — guarantees one chip per document
                // no matter what the backend returns.
                const uniqueSources = [
                  ...new Set(msg.sources.map((s) => (s || "").trim()).filter(Boolean)),
                ];
                // Single attached file: let its chip use the bubble's full
                // width so the name stays completely visible, only
                // truncating if it genuinely can't fit the screen.
                // Multiple files: a 2-column grid guarantees exactly two
                // chips per row on desktop — a 3rd (5th, 7th...) file wraps
                // to its own row instead of every chip shrinking to fit.
                const isSingleSource = uniqueSources.length === 1;

                return (
                  <div
                    className={`mt-2 border-t border-[var(--dl-stroke)] pt-2 ${
                      isSingleSource ? "" : "grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                    }`}
                  >
                    {uniqueSources.map((src, j) => (
                      <span
                        key={j}
                        title={src}
                        className={`min-w-0 truncate rounded-full border border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--dl-accent)] ${
                          isSingleSource ? "inline-block max-w-full" : "block w-full"
                        }`}
                      >
                        {src}
                      </span>
                    ))}
                  </div>
                );
              })()}
            </div>
          </motion.div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-4 py-2.5">
              <motion.div
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ repeat: Infinity, duration: 1.2 }}
                className="text-sm text-[var(--dl-muted)]"
              >
                Thinking...
              </motion.div>
            </div>
          </div>
        )}
        </div>

        <div className="pointer-events-none absolute bottom-3 inset-x-0 z-20 flex justify-center">
          <div className="pointer-events-auto">
            <ScrollToBottomButton
              scrollRef={messagesContainerRef}
              contentVersion={messages.length}
              isLoading={loading}
            />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 pb-2 text-center text-xs text-[var(--dl-error-text)]"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      <div
        className={`flex items-end gap-2 border-t border-[var(--dl-stroke)] px-3 py-3.5 sm:px-5 ${
          fullScreen ? "max-w-3xl w-full mx-auto" : ""
        }`}
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, MAX_QUESTION_LENGTH))}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Ask a question about your document..."
          className="dl-control min-h-10 flex-1 resize-none rounded-xl px-3 py-2 text-sm placeholder-[var(--dl-muted)]"
        />
        <button
          onClick={handleSend}
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="dl-primary flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FiSend className="text-base" />
        </button>
      </div>
    </div>
  );
}

export default ChatPanel;