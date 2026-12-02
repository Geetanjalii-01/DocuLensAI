// Purpose: Explains the guest request limit and offers sign-in.

import { motion, AnimatePresence } from "framer-motion";
import { FiLock } from "react-icons/fi";
import LoginButton from "./LoginButton";

function GuestLimitModal({ onClose }) {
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
              <FiLock className="text-2xl text-[var(--dl-accent)]" />
            </div>
          </div>

          <h2 className="mb-2 text-center text-xl font-bold text-[var(--dl-text)] sm:text-2xl">
            You're All Out of Free Requests
          </h2>

          <p className="mb-6 text-center text-sm leading-relaxed text-[var(--dl-muted)]">
            You've used all 5 free guest requests. Sign in with Google — to keep
            generating responses and start saving your document history.
          </p>

          <div className="flex justify-center mb-4">
            <LoginButton onLoginSuccess={onClose} />
          </div>

          <button
            onClick={onClose}
            className="mx-auto block w-full cursor-pointer rounded-xl px-6 py-2.5 text-[13px] font-medium text-[var(--dl-muted)] transition-all hover:text-[var(--dl-text)] sm:w-auto"
          >
            Maybe later
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default GuestLimitModal;