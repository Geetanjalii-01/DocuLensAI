// Purpose: Displays a glossary definition for a document term.

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

const isTouchDevice = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: none)").matches;

function GlossaryTerm({ term, definition, children }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ left: 0 });
  const spanRef = useRef(null);
  const [touch] = useState(isTouchDevice);

  const computePosition = () => {
    const el = spanRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const placement = rect.top > 90 ? "top" : "bottom";
    const clampedLeft = Math.min(
      Math.max(rect.left + rect.width / 2, 140),
      window.innerWidth - 140
    );

    setCoords({
      left: clampedLeft,
      top: placement === "top" ? undefined : rect.bottom + 8,
      bottom: placement === "top" ? window.innerHeight - rect.top + 8 : undefined,
    });
  };

  const show = () => {
    computePosition();
    setOpen(true);
  };
  const hide = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const handler = () => computePosition();
    window.addEventListener("scroll", handler, true);
    window.addEventListener("resize", handler);
    return () => {
      window.removeEventListener("scroll", handler, true);
      window.removeEventListener("resize", handler);
    };
  }, [open]);

  // Mobile: tap outside closes it.
  useEffect(() => {
    if (!open || !touch) return;
    const closeOnOutsideTap = (e) => {
      if (spanRef.current && !spanRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("touchstart", closeOnOutsideTap);
    return () => document.removeEventListener("touchstart", closeOnOutsideTap);
  }, [open, touch]);

  const handleClick = (e) => {
    if (!touch) return;
    e.stopPropagation();
    setOpen((v) => {
      if (!v) computePosition();
      return !v;
    });
  };

  return (
    <span
      ref={spanRef}
      onMouseEnter={!touch ? show : undefined}
      onMouseLeave={!touch ? hide : undefined}
      onClick={handleClick}
      className="cursor-help underline decoration-dotted decoration-[var(--dl-accent)]/50 underline-offset-2"
    >
      {children}
      {open &&
        createPortal(
          <span
            role="tooltip"
            style={{
              position: "fixed",
              left: coords.left,
              marginLeft: -130,
              top: coords.top,
              bottom: coords.bottom,
              maxWidth: 260,
            }}
            className="glossary-popup pointer-events-none z-[100] rounded-xl border border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-3 py-2 text-xs leading-5 text-[var(--dl-text)] shadow-lg"
          >
            <span className="mb-0.5 block font-semibold capitalize text-[var(--dl-accent)]">
              {term}
            </span>
            {definition}
          </span>,
          document.body
        )}
    </span>
  );
}

export default GlossaryTerm;