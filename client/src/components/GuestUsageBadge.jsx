// Purpose: Displays the remaining guest request count.

import { createPortal } from "react-dom";

function GuestUsageBadge({ remaining }) {
  if (remaining === null || remaining === undefined) return null;

  // Portaled straight to document.body — this is the only way to
  // guarantee true viewport-relative "fixed" positioning regardless of
  // any ancestor animating via transform (Framer Motion's opacity/y
  // animations on App.jsx's root div do exactly this, which is what
  // was breaking this badge specifically once hideHero/hideChrome
  // changed that ancestor's box). z-[100] keeps it above FullScreenView
  // (z-50) and every modal, since it must stay visible in chat too.
  return createPortal(
    <div
      className="fixed bottom-4 left-4 z-[100] inline-flex w-fit max-w-fit select-none items-center whitespace-nowrap rounded-full border border-[var(--dl-stroke)] bg-[var(--dl-surface)] px-3 py-1.5 text-xs text-[var(--dl-muted)] shadow-sm"
      data-tooltip="Free guest requests remaining"
      data-tooltip-align="start"
    >
      <span className={remaining <= 1 ? "font-medium text-[var(--dl-accent)]" : ""}>
        {remaining}/5
      </span>
      &nbsp;free requests left
    </div>,
    document.body
  );
}

export default GuestUsageBadge;