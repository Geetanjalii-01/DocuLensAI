// Purpose: Renders the mobile navigation and document actions.

import { motion, AnimatePresence } from "framer-motion";
import { NAV_ITEMS } from "../../constants/documentModes";
import ThemeToggle from "../ThemeToggle";

function MobileNavMenu({
  menuOpen,
  setMenuOpen,
  activeMode,
  handleNavSelect,
  selectedIds,
  cachedResults,
  processedDocs,
  setSelectedIds,
}) {
  return (
    <AnimatePresence>
      {menuOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-10 bg-[var(--dl-overlay-soft)]"
          />
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="dl-surface absolute left-4 top-14 z-20 max-h-[calc(100dvh-4.5rem)] w-64 overflow-y-auto rounded-2xl p-2 shadow-xl"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.type === activeMode;
              const NavIcon = item.Icon;
              const cacheKey =
                item.type !== null
                  ? `${item.type}_${[...selectedIds].sort().join(",")}`
                  : null;
              return (
                <button
                  key={item.label}
                  onClick={() => handleNavSelect(item.type)}
                  disabled={item.type !== null && selectedIds.length === 0}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                    isActive
                      ? "border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent-hover)]"
                      : "border-transparent text-[var(--dl-muted)] hover:bg-[var(--dl-canvas)] hover:text-[var(--dl-text)]"
                  }`}
                >
                  <NavIcon className="text-base shrink-0" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {cacheKey && cachedResults[cacheKey] && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[var(--dl-success-indicator)]"
                      title="Cached"
                    />
                  )}
                </button>
              );
            })}

            {processedDocs.length > 1 && (
              <div className="mt-2 border-t border-[var(--dl-stroke)] px-1 pt-3">
                <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dl-muted)]">
                  Documents
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {processedDocs.map((doc) => {
                    const isSelected = selectedIds.includes(doc.id);
                    return (
                      <label
                        key={doc.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[var(--dl-canvas)]"
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            // Cache is already scoped per-selection via its
                            // key — no need to wipe everything on toggle.
                            setSelectedIds((prev) =>
                              isSelected
                                ? prev.filter((id) => id !== doc.id)
                                : [...prev, doc.id],
                            );
                          }}
                          className="h-3.5 w-3.5 shrink-0 accent-[var(--dl-accent)]"
                        />
                        <span
                          className="truncate text-xs text-[var(--dl-muted)]"
                          title={doc.fileName}
                        >
                          {doc.fileName}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-2 border-t border-[var(--dl-stroke)] px-1 pt-2">
              <ThemeToggle
                showLabel
                className="h-10 w-full justify-start gap-3 px-3"
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default MobileNavMenu;