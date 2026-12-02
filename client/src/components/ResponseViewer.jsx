// Purpose: Renders generated document analysis and glossary terms.

import { useMemo, Children } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";
import GlossaryTerm from "./GlossaryTerm";

// ── GLOSSARY HELPERS ──────────────────────────────────────────
// One combined regex for every glossary term (longest first, so
// multi-word terms match before their shorter substrings), plus
// a lowercase lookup map for instant definition lookup.
const buildGlossaryLookup = (glossary = []) => {
  const valid = (glossary || []).filter(
    (g) => g && typeof g.term === "string" && typeof g.definition === "string",
  );
  if (valid.length === 0)
    return { glossaryMap: new Map(), glossaryRegex: null };

  const glossaryMap = new Map();
  valid.forEach((g) =>
    glossaryMap.set(g.term.trim().toLowerCase(), g.definition),
  );

  const escaped = valid
    .map((g) => g.term.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  // Alphanumeric boundaries also match terms that end in punctuation.
  const glossaryRegex =
    escaped.length > 0
      ? new RegExp(
          `(?<![a-zA-Z0-9])((?:${escaped.join("|")})s?)(?![a-zA-Z0-9])`,
          "gi",
        )
      : null;

  return { glossaryMap, glossaryRegex };
};

// Splits one text string on glossary matches, wrapping each match
// in a GlossaryTerm. Non-string children (already-rendered
// elements, e.g. <strong>) pass through untouched.
const renderTextPiece = (text, glossaryMap, glossaryRegex, keyPrefix) => {
  if (!glossaryRegex || typeof text !== "string") return text;
  const parts = text.split(glossaryRegex);
  if (parts.length === 1) return text;

  return parts.map((part, i) => {
    if (!part) return null;
    const key = part.trim().toLowerCase();
    // Resolve plural matches using their singular glossary key.
    const definition =
      glossaryMap.get(key) || glossaryMap.get(key.replace(/s$/, ""));
    if (definition) {
      return (
        <GlossaryTerm
          key={`${keyPrefix}-${i}`}
          term={part}
          definition={definition}
        >
          {part}
        </GlossaryTerm>
      );
    }
    return part;
  });
};

const renderWithGlossary = (children, glossaryMap, glossaryRegex) => {
  if (!glossaryRegex) return children;
  return Children.map(children, (child, i) =>
    typeof child === "string"
      ? renderTextPiece(child, glossaryMap, glossaryRegex, `gl-${i}`)
      : child,
  );
};

const getSectionStyle = (title = "") => {
  const lower = title.toLowerCase();

  if (lower.includes("overview")) {
    return `border-[var(--dl-stroke)] bg-[var(--dl-surface)]`;
  }

  if (lower.includes("important")) {
    return `border-[var(--dl-stroke)] bg-[var(--dl-canvas)]`;
  }

  if (lower.includes("revision")) {
    return `border-[var(--dl-success-border)] bg-[var(--dl-success-bg)]/60`;
  }

  return `border-[var(--dl-stroke)] bg-[var(--dl-surface)]`;
};

const ResponseViewer = ({ content, glossary = [] }) => {
  // Built once per response, not on every render.
  const { glossaryMap, glossaryRegex } = useMemo(
    () => buildGlossaryLookup(glossary),
    [glossary],
  );

  // Animation variants for sections
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  return (
    <motion.div
      className="prose prose-sm sm:prose lg:prose-lg max-w-none text-[var(--dl-text)]"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => {
            const title = children?.toString();

            return (
              <motion.div
                variants={itemVariants}
                className={`mt-6 mb-4 rounded-xl border px-3 py-3 sm:rounded-2xl sm:px-6 sm:py-5 lg:px-7 lg:py-6 ${getSectionStyle(
                  title,
                )}`}
              >
                <h1 className="m-0 text-xl font-bold leading-tight tracking-tight text-[var(--dl-text)] sm:text-3xl lg:text-4xl">
                  {children}
                </h1>
              </motion.div>
            );
          },

          h2: ({ children }) => (
            <motion.h2
              variants={itemVariants}
              className="mt-6 mb-3 text-lg font-bold tracking-tight text-[var(--dl-accent)] sm:mt-8 sm:mb-4 sm:text-2xl lg:text-3xl"
            >
              {renderWithGlossary(children, glossaryMap, glossaryRegex)}
            </motion.h2>
          ),

          h3: ({ children }) => (
            <motion.h3
              variants={itemVariants}
              className="mt-5 mb-2 text-base font-semibold text-[var(--dl-text)] sm:mt-6 sm:mb-3 sm:text-xl lg:text-2xl"
            >
              {renderWithGlossary(children, glossaryMap, glossaryRegex)}
            </motion.h3>
          ),

          p: ({ children }) => (
            <motion.p
              variants={itemVariants}
              className="mb-4 text-[15px] font-normal leading-7 text-[var(--dl-muted)] sm:mb-5 sm:text-lg sm:leading-8 lg:text-[17px] lg:leading-9"
            >
              {renderWithGlossary(children, glossaryMap, glossaryRegex)}
            </motion.p>
          ),

          ul: ({ children }) => (
            <motion.ul
              variants={itemVariants}
              className="mb-5 ml-4 list-disc space-y-2 marker:text-[var(--dl-accent)] sm:mb-6 sm:ml-6 sm:space-y-4 lg:ml-7"
            >
              {children}
            </motion.ul>
          ),

          li: ({ children }) => (
            <motion.li
              variants={itemVariants}
              className="pl-1 text-[15px] font-normal leading-7 text-[var(--dl-muted)] sm:pl-3 sm:text-lg sm:leading-8 lg:text-[17px] lg:leading-9"
            >
              {renderWithGlossary(children, glossaryMap, glossaryRegex)}
            </motion.li>
          ),

          strong: ({ children }) => (
            <strong className="rounded bg-[var(--dl-accent-soft)] px-1 py-0.5 font-bold text-[var(--dl-text)]">
              {renderWithGlossary(children, glossaryMap, glossaryRegex)}
            </strong>
          ),

          blockquote: ({ children }) => (
            <motion.blockquote
              variants={itemVariants}
              className="my-4 rounded-r-lg border-l-4 border-[var(--dl-accent)]/40 bg-[var(--dl-accent-soft)]/50 px-3 py-3 pl-3 text-[15px] italic leading-7 text-[var(--dl-muted)] sm:my-6 sm:px-4 sm:py-4 sm:pl-5 sm:text-lg lg:pl-6 lg:text-[17px]"
            >
              {children}
            </motion.blockquote>
          ),

          hr: () => (
            <motion.div
              variants={itemVariants}
              className="my-8 h-px rounded-full bg-[var(--dl-stroke)]"
            />
          ),

          code: ({ inline, children }) => {
            if (inline) {
              return (
                <code className="rounded bg-[var(--dl-accent-soft)] px-2 py-1 font-mono text-sm font-semibold text-[var(--dl-accent)] sm:text-base">
                  {children}
                </code>
              );
            }
            return (
              <code className="my-4 block overflow-x-auto rounded-lg bg-[var(--dl-canvas)] px-4 py-3 font-mono text-sm text-[var(--dl-text)] sm:text-base">
                {children}
              </code>
            );
          },

          a: ({ href, children }) => (
            <a
              href={href}
              className="text-[var(--dl-accent)] underline transition-colors hover:text-[var(--dl-accent-hover)]"
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </motion.div>
  );
};

export default ResponseViewer;
