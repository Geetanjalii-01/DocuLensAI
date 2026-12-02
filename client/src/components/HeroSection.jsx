// Purpose: Renders the home-page brand mark, headline, and description.

import { motion } from "framer-motion";
import { FiBookOpen } from "react-icons/fi";

function HeroSection() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
      className="mx-auto w-full max-w-3xl text-center"
    >
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="mb-5 inline-flex items-center gap-3 rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-4 py-2.5 shadow-sm"
      >
        <span
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent)]"
        >
          <FiBookOpen className="text-lg" />
        </span>
        <span className="text-left">
          <span className="block text-sm font-semibold tracking-tight text-[var(--dl-text)] sm:text-base">
            DocuLens AI
          </span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--dl-muted)]">
            Document intelligence
          </span>
        </span>
      </motion.div>

      <h1 className="text-3xl font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--dl-text)] sm:text-4xl md:text-6xl">
        Turn Documents Into
        <span className="block text-[var(--dl-accent)]">
          Smart Insights
        </span>
      </h1>

      <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[var(--dl-muted)] sm:text-base">
        Upload a PDF, DOCX, or PPT — get instant summaries, notes, and
        AI-powered answers.
      </p>
    </motion.div>
  );
}

export default HeroSection;