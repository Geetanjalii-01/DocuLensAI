// Purpose: Shows the full content of a selected notification.

import { motion, AnimatePresence } from "framer-motion";
import { FiBell } from "react-icons/fi";

function NotificationDetailModal({ notification, onClose }) {
  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[var(--dl-overlay)] p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="dl-surface w-full max-w-sm rounded-3xl p-6"
          >
            <div className="flex justify-center mb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)]">
                <FiBell className="text-xl text-[var(--dl-accent)]" />
              </div>
            </div>

            <h3 className="mb-2 text-center text-lg font-bold text-[var(--dl-text)]">
              {notification.title}
            </h3>
            <p className="mb-6 text-center text-sm leading-relaxed text-[var(--dl-muted)]">
              {notification.message}
            </p>

            <div className="flex justify-center mt-5">
              <button
                onClick={onClose}
                className="dl-icon-control cursor-pointer rounded-xl px-6 py-2 text-sm font-medium transition-all"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default NotificationDetailModal;