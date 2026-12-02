// Purpose: Renders desktop navigation and document controls.

import { FiBookOpen, FiChevronLeft, FiChevronRight, FiTrash2 } from "react-icons/fi";
import { NAV_ITEMS } from "../../constants/documentModes";
import { useHoverTooltip } from "../../hooks/useHoverTooltip";
import ThemeToggle from "../ThemeToggle";

function DesktopSidebar({
  sidebarOpen,
  setSidebarOpen,
  activeMode,
  selectedIds,
  cachedResults,
  handleNavSelect,
  user,
  deskSessionsLoading,
  deskSessions,
  currentSessionId,
  loadSessionById,
  handleDeleteDeskSession,
  processedDocs,
  setSelectedIds,
}) {
  const { showTooltip, hideTooltip, tooltipPortal } = useHoverTooltip();

  return (
    <div
      className={`hidden shrink-0 flex-col border-r border-[var(--dl-stroke)] bg-[var(--dl-surface)] transition-all duration-200 sm:flex ${
        sidebarOpen ? "w-64 lg:w-72" : "w-16"
      }`}
    >
      <div className="flex h-16 items-center justify-between border-b border-[var(--dl-stroke)] px-3">
        {sidebarOpen && (
          <div className="flex min-w-0 items-center gap-2.5 px-1">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent)]">
              <FiBookOpen className="text-lg" />
            </span>
            <span className="truncate text-sm font-semibold tracking-tight text-[var(--dl-text)]">
              DocuLens AI
            </span>
          </div>
        )}
        <button
          onClick={() => setSidebarOpen((v) => !v)}
          className="dl-icon-control flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg leading-none"
          data-tooltip={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          data-tooltip-pos="bottom"
          data-tooltip-align="start"
        >
          {sidebarOpen ? (
            <FiChevronLeft className="text-base" />
          ) : (
            <FiChevronRight className="text-base" />
          )}
        </button>
      </div>

      <div className="space-y-1 p-2">
        {NAV_ITEMS.map((item) => {
          const isActive = item.type === activeMode;
          const NavIcon = item.Icon;
          const cacheKey =
            item.type !== null
              ? `${item.type}_${[...selectedIds].sort().join(",")}`
              : null;
          const isGenerated = cacheKey && cachedResults[cacheKey];
          return (
            <button
              key={item.label}
              onClick={() => handleNavSelect(item.type)}
              disabled={item.type !== null && selectedIds.length === 0}
              className={`relative flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                isActive
                  ? "border border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent-hover)]"
                  : "border border-transparent text-[var(--dl-muted)] hover:bg-[var(--dl-canvas)] hover:text-[var(--dl-text)]"
              } ${sidebarOpen ? "" : "justify-center"}`}
              data-tooltip={sidebarOpen ? undefined : item.label}
              data-tooltip-pos="right"
            >
              <NavIcon className="text-base shrink-0" />
              {sidebarOpen && <span className="flex-1 text-left">{item.label}</span>}
              {isGenerated && (
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--dl-success-indicator)] ${
                    sidebarOpen ? "" : "absolute top-1.5 right-1.5"
                  }`}
                  title="Already generated"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* DOCUMENT SCOPING — selectedIds is shared state across the whole
          full-screen view, so toggling a checkbox here also narrows the
          next Summary/Notes/Explain generation (via selectedFileNames in
          useAIGeneration), not just Chat. */}
      {sidebarOpen && processedDocs.length > 1 && (
        <div className="mt-2 border-t border-[var(--dl-stroke)] px-2 pb-1 pt-3">
          <p
            className="mb-2 cursor-help px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dl-muted)]"
            data-tooltip="Answers are generated only from checked files"
          >
            Documents
          </p>
          <div className="max-h-40 space-y-1 overflow-y-auto">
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
                    onChange={() =>
                      setSelectedIds((prev) =>
                        isSelected
                          ? prev.filter((id) => id !== doc.id)
                          : [...prev, doc.id],
                      )
                    }
                    className="h-4 w-4 shrink-0 accent-[var(--dl-accent)]"
                  />
                  <span
                    className="truncate text-xs text-[var(--dl-muted)]"
                    onMouseEnter={(e) => showTooltip(e, doc.fileName, { position: "right" })}
                    onMouseLeave={hideTooltip}
                  >
                    {doc.fileName}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {sidebarOpen && user && (
        <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-[var(--dl-stroke)] pt-3">
          <p className="mb-2 px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--dl-muted)]">History</p>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2">
            {deskSessionsLoading && (
              <p className="px-2 py-2 text-xs text-[var(--dl-muted)]">Loading...</p>
            )}
            {!deskSessionsLoading && deskSessions.length === 0 && (
              <p className="px-2 py-2 text-xs text-[var(--dl-muted)]">
                No saved sessions yet.
              </p>
            )}
            {deskSessions.map((s) => {
              const isActiveSession = s.id === currentSessionId;
              return (
                <div
                  key={s.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => loadSessionById(s.id)}
                  className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-all ${
                    isActiveSession
                      ? "border border-[var(--dl-stroke)] bg-[var(--dl-canvas)]"
                      : "border border-transparent hover:bg-[var(--dl-canvas)]"
                  }`}
                >
                  <span
                    className={`text-[13px] truncate ${
                      isActiveSession
                        ? "font-medium text-[var(--dl-text)]"
                        : "text-[var(--dl-muted)]"
                    }`}
                  >
                    {s.title}
                  </span>
                  <button
                    onClick={(e) => handleDeleteDeskSession(e, s.id)}
                    onMouseEnter={(e) => showTooltip(e, "Delete session", { position: "top", align: "end" })}
                    onMouseLeave={hideTooltip}
                    className="shrink-0 cursor-pointer text-[var(--dl-muted)] opacity-100 transition-opacity hover:text-[var(--dl-error-text)] sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <FiTrash2 className="text-xs" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-auto border-t border-[var(--dl-stroke)] p-2">
        <ThemeToggle
          showLabel={sidebarOpen}
          className={`h-10 w-full ${
            sidebarOpen ? "justify-start gap-3 px-3" : "justify-center"
          }`}
        />
      </div>

      {tooltipPortal}
    </div>
  );
}

export default DesktopSidebar;