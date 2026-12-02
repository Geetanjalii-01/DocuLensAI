// Purpose: Shows dismissible status and error messages.

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiZap } from "react-icons/fi";

const AUTO_DISMISS_MS = 8000;
const AUTO_DISMISS_WITH_ACTION_MS = 15000;

function GuestLimitToast({ message, onDismiss, actionLabel, onAction }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(
      onDismiss,
      actionLabel ? AUTO_DISMISS_WITH_ACTION_MS : AUTO_DISMISS_MS
    );
    return () => clearTimeout(timer);
  }, [message, onDismiss, actionLabel]);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.96 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="dl-surface fixed bottom-16 left-4 right-4 z-20 flex items-center gap-3.5 rounded-2xl px-5 py-4 shadow-xl sm:left-auto sm:right-4 sm:max-w-md"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)]">
            <FiZap className="text-base text-[var(--dl-accent)]" />
          </div>
          <p className="flex-1 text-sm leading-snug text-[var(--dl-text)]">{message}</p>
          {actionLabel && onAction && (
            <button
              onClick={onAction}
              className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg border border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--dl-accent)] transition-all hover:brightness-95"
            >
              {actionLabel}
            </button>
          )}
          <button
            onClick={onDismiss}
            className="shrink-0 cursor-pointer p-1 text-[var(--dl-muted)] transition-colors hover:text-[var(--dl-text)]"
          >
            <FiX className="text-base" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default GuestLimitToast;