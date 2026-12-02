// Purpose: Collects, validates, and saves a Gemini API key.

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiKey,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiCheck,
  FiZap,
  FiHelpCircle,
} from "react-icons/fi";
import { saveApiKey } from "../api/apiKeyApi";
import ThemeToggle from "./ThemeToggle";

const isTouchDevice = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

function ApiKeyModal({
  onKeySaved,
  onKeyShared,
  dismissible = false,
  onDismiss,
  guestRequestsRemaining = null,
}) {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [isTouch] = useState(isTouchDevice);

  // ──────────────────────────────────────────────────
  // BASIC VALIDATION (format only — instant, no network call)
  // Google currently issues Gemini API keys in TWO formats:
  //   - Legacy "Traffic Keys":  AIzaSy... (39 chars)
  //   - Newer "Auth Keys":      AQ.Ab8...  (dot-separated)
  // This only rules out obviously-wrong pastes (empty, wrong
  // prefix, stray whitespace/characters). The REAL check — does
  // this key actually work — happens on the backend via a live
  // call to Gemini, right before saving. See handleSave() below.
  // ──────────────────────────────────────────────────
  const KEY_FORMAT_REGEX = /^(AIzaSy|AQ\.)[A-Za-z0-9_-]+$/;
  const isValidKeyFormat = (key) => KEY_FORMAT_REGEX.test(key);

  const handleSave = async () => {
    const trimmed = apiKey.trim();

    if (!trimmed) {
      setError("Please enter your Gemini API key.");
      return;
    }

    if (!isValidKeyFormat(trimmed)) {
      setError(
        "This doesn't look like a valid Gemini API key. Keys start with 'AIzaSy' or 'AQ.'.",
      );
      return;
    }

    try {
      setIsValidating(true);
      setError("");
      // Backend runs a real, live check against Google before saving —
      // catches typos/fake keys that merely LOOK right, not just
      // format mismatches. Encrypted and saved server-side — the
      // raw key never stays in the browser.
      const saveResult = await saveApiKey(trimmed);

      if (saveResult?.keyShared && onKeyShared) {
        // Fires BEFORE onKeySaved() below, since onKeySaved can cause
        // this modal to unmount immediately (geminiKey flips to
        // "configured") — the warning needs to live in the parent,
        // not as local state here.
        onKeyShared();
      }
      const status = await onKeySaved();

      // If the deviceId cookie didn't persist (browser blocking or
      // clearing cookies), the save technically worked but the app can
      // never find it again on the next request — say so plainly.
      if (status?.cookiesBlocked || status?.hasKey === false) {
        setError(
          "Your key was saved, but your browser is blocking cookies, so we can't remember it. Please allow cookies for this site and try again — or sign in, which isn't affected by this.",
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Couldn't save your key. Please try again.",
      );
    } finally {
      setIsValidating(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSave();
  };

  return (
    <AnimatePresence>
      {/* BACKDROP — dark overlay behind the modal */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        // Only clickable when dismissible=true (the "Update Key" flow,
        // where an existing valid key is still saved on the backend).
        // In the "Remove Key" flow, dismissible is false — there is
        // genuinely no key anymore, so clicking outside must do nothing.
        onClick={dismissible ? onDismiss : undefined}
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[var(--dl-overlay)] p-4"
      >
        {/* MODAL CARD */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          onClick={(e) => e.stopPropagation()} // clicks inside the card must never bubble up and trigger dismiss
          className="dl-surface relative my-auto w-full max-w-md rounded-3xl p-5 sm:p-8"
        >
          <ThemeToggle className="absolute right-4 top-4 h-10 w-10 sm:right-5 sm:top-5" />

          {/* ICON */}
          <div className="flex justify-center mb-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent)]">
              <FiKey className="text-2xl" />
            </div>
          </div>

          {/* HEADING */}
          <h2 className="mb-1.5 text-center text-xl font-bold tracking-tight text-[var(--dl-text)] sm:text-2xl">
            Enter Your Gemini API Key
          </h2>

          {/* EXPLANATION */}
          <p className="mb-6 px-2 text-center text-sm leading-relaxed text-[var(--dl-muted)]">
            DocuLens AI analyzes your documents using your own key —{" "}
            <span className="font-medium text-[var(--dl-text)]">free from Google</span>,
            takes under a minute to set up.
          </p>

          {/* GET FREE KEY CTA */}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="dl-primary group flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
          >
            <FiExternalLink className="text-base group-hover:translate-x-0.5 transition-transform" />
            Get Free API Key
          </a>

          {/* QUICK-HELP — centered, out of the way, same row rhythm as the CTA above */}
          <div className="relative flex justify-center mt-2.5 mb-6">
            <button
              type="button"
              onMouseEnter={!isTouch ? () => setShowSteps(true) : undefined}
              onMouseLeave={!isTouch ? () => setShowSteps(false) : undefined}
              onClick={() => isTouch && setShowSteps((v) => !v)}
              className="cursor-pointer flex items-center gap-1.5 text-xs text-[var(--dl-muted)] transition-colors hover:text-[var(--dl-accent)]"
            >
              <FiHelpCircle className="text-sm" />
              Need help getting one?
            </button>

            <AnimatePresence>
              {showSteps && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="dl-surface absolute top-full z-10 mt-2 w-72 max-w-[85vw] rounded-xl p-4 text-left shadow-2xl shadow-black/40"
                >
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--dl-muted)]">
                    How to get your key
                  </p>
                  <ol className="space-y-2 text-xs text-[var(--dl-muted)]">
                    <li className="flex gap-2">
                      <span className="shrink-0 font-semibold text-[var(--dl-accent)]">1.</span>
                      Click <span className="font-medium text-[var(--dl-accent)]">Get Free API Key</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="shrink-0 font-semibold text-[var(--dl-accent)]">2.</span>
                      Sign in with your Google account
                    </li>
                    <li className="flex gap-2">
                      <span className="shrink-0 font-semibold text-[var(--dl-accent)]">3.</span>
                      Click <span className="font-medium text-[var(--dl-accent)]">Create API key</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="shrink-0 font-semibold text-[var(--dl-accent)]">4.</span>
                      Copy it and paste it below
                    </li>
                  </ol>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* GUEST LIMIT DISCLOSURE — hidden once the free quota is
              fully used up (0 remaining), since it's no longer a
              benefit to advertise at that point. Shows the real
              remaining count for a returning guest; falls back to
              the generic "5 free requests" pitch for a brand-new
              visitor (remaining is null before the first status
              check resolves). */}
          {guestRequestsRemaining !== 0 && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)] px-4 py-2.5">
              <FiZap className="shrink-0 text-base text-[var(--dl-accent)]" />
              <p className="text-left text-xs leading-snug text-[var(--dl-accent-deep)]">
                {guestRequestsRemaining === null ? (
                  <>
                    <span className="font-semibold">5 free requests</span> without
                    an account — sign in anytime for unlimited access.
                  </>
                ) : (
                  <>
                    <span className="font-semibold">
                      {guestRequestsRemaining} free request
                      {guestRequestsRemaining === 1 ? "" : "s"} left
                    </span>{" "}
                    without an account — sign in anytime for unlimited access.
                  </>
                )}
              </p>
            </div>
          )}

          {/* INPUT */}
          <div className="relative mb-2">
            <input
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                setError(""); // Clear error on type
              }}
              onKeyDown={handleKeyDown}
              placeholder="AIzaSy... or AQ.Ab8..."
              className="dl-control w-full rounded-xl px-4 py-3 pr-12 font-mono text-sm placeholder-[var(--dl-muted)]"
            />
            {/* SHOW/HIDE KEY TOGGLE */}
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[var(--dl-muted)] transition-colors hover:text-[var(--dl-text)]"
            >
              {showKey ? (
                <FiEyeOff className="text-base" />
              ) : (
                <FiEye className="text-base" />
              )}
            </button>
          </div>

          {/* ERROR MESSAGE */}
          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-3 mt-2 rounded-lg bg-[var(--dl-error-bg)] px-3 py-2 text-xs text-[var(--dl-error-text)]"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          {/* SAVE BUTTON */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSave}
            disabled={isValidating}
            className="dl-primary mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiCheck className="text-base" />
            {isValidating ? "Saving..." : "Save & Continue"}
          </motion.button>

          {/* PRIVACY NOTE */}
          <p className="mt-4 text-center text-xs leading-relaxed text-[var(--dl-muted)]">
            🔒 Encrypted at rest and never shared with third parties.
          </p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default ApiKeyModal;
