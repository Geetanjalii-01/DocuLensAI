// Purpose: Introduces DocuLens before first-time API-key setup.

import { motion, useReducedMotion } from "framer-motion";
import { FiArrowUpRight, FiBookmark, FiBookOpen, FiFileText, FiMessageCircle } from "react-icons/fi";
import ThemeToggle from "./ThemeToggle";

const features = [
  {
    icon: FiFileText,
    title: "Summary / Notes / Explain",
  },
  {
    icon: FiMessageCircle,
    title: "Ask Questions with source citations",
  },
  {
    icon: FiBookmark,
    title: "Saved history when signed in",
  },
];

const steps = [
  "Get a free Gemini API key from Google (takes about a minute)",
  "Paste it in DocuLens AI",
  "Upload a document and start",
];

function IntroScreen({ onGetStarted }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <main className="relative isolate min-h-dvh overflow-x-hidden bg-[var(--dl-canvas)] text-[var(--dl-text)] md:h-dvh md:min-h-0 md:overflow-hidden">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle className="h-10 w-10" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[var(--dl-canvas)]"
      />

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: "easeOut" }}
        className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-center px-4 py-8 sm:px-6 sm:py-9 md:h-full md:min-h-0 md:py-5 lg:px-10"
      >
        <header className="mx-auto mb-6 max-w-3xl text-center sm:mb-7">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.6, delay: 0.1 }}
            className="mb-5 inline-flex items-center gap-3 rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-4 py-2.5 shadow-sm"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent)]">
              <FiBookOpen aria-hidden="true" className="text-lg" />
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
          <h1 className="text-3xl font-semibold leading-[1.12] tracking-[-0.035em] text-[var(--dl-text)] sm:text-4xl md:text-5xl">
            Turn documents into{" "}
            <span className="text-[var(--dl-accent)]">
              clear insights
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-[var(--dl-muted)] sm:text-base sm:leading-7">
            Upload PDFs, Word, PowerPoint, text files or images and get summaries,
            notes, plain-English explanations, and a chat that answers only from
            your own documents.
          </p>
        </header>

        <section aria-label="DocuLens AI features" className="grid gap-3 sm:grid-cols-3">
          {features.map(({ icon: Icon, title }) => (
            <div
              key={title}
              className="dl-surface-subtle flex min-h-[76px] items-center gap-3 rounded-2xl px-3.5 py-3 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--dl-stroke-strong)] sm:px-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent)]">
                <Icon aria-hidden="true" className="text-lg" />
              </span>
              <p className="text-sm font-medium leading-5 text-[var(--dl-text)]">{title}</p>
            </div>
          ))}
        </section>

        <section aria-labelledby="intro-how-to" className="mt-6 sm:mt-7">
          <h2 id="intro-how-to" className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.16em] text-[var(--dl-muted)]">
            How to use
          </h2>
          <ol className="grid gap-3 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li
                key={step}
                className="flex items-start gap-3 rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-3.5 py-3.5 sm:px-4"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] text-xs font-semibold text-[var(--dl-accent)]">
                  {index + 1}
                </span>
                <span className="pt-1 text-sm leading-5 text-[var(--dl-muted)]">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-6 flex flex-col items-center gap-4 sm:mt-7">
          <button
            type="button"
            onClick={onGetStarted}
            className="dl-primary group inline-flex min-h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-[var(--dl-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--dl-canvas)]"
          >
            Get Started
            <FiArrowUpRight aria-hidden="true" className="text-base transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        </div>

        <p className="mx-auto mt-5 max-w-2xl text-center text-xs leading-5 text-[var(--dl-muted)]">
          Your key is stored encrypted and never shared. Guests get 5 free requests;
          signing in removes the limit.
        </p>
      </motion.div>
    </main>
  );
}

export default IntroScreen;