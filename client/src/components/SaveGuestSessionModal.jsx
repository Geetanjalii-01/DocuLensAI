// Purpose: Asks whether to save or discard a guest session after sign-in.

import { motion, AnimatePresence } from "framer-motion";
import { FiFileText } from "react-icons/fi";

function SaveGuestSessionModal({ documents = [], onSave, onDiscard, isSaving }) {
  const label =
    documents.length === 1
      ? documents[0].displayName || documents[0].fileName
      : `${documents.length} documents`;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--dl-overlay)] p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="dl-surface w-full max-w-md rounded-3xl p-6 sm:p-8"
        >
          <div className="flex justify-center mb-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)]">
              <FiFileText className="text-2xl text-[var(--dl-accent)]" />
            </div>
          </div>

          <h2 className="mb-2 text-center text-xl font-bold text-[var(--dl-text)] sm:text-2xl">
            Welcome back!
          </h2>

          <p className="mb-6 text-center text-sm leading-relaxed text-[var(--dl-muted)]">
            You were working on <span className="font-medium text-[var(--dl-text)]">{label}</span>{" "}
            before signing in. Save it to your account, or start fresh.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onDiscard}
              disabled={isSaving}
              className="dl-icon-control flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-medium transition-all disabled:opacity-50"
            >
              Start Fresh
            </button>
            <button
              onClick={onSave}
              disabled={isSaving}
              className="dl-primary flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save & Continue"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default SaveGuestSessionModal;