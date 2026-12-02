// Purpose: Scrolls the active conversation to its latest message.

import { useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowDown } from "react-icons/fi";

const BOTTOM_THRESHOLD = 120;

function ScrollToBottomButton({ scrollRef, contentVersion, isLoading }) {
  const [visible, setVisible] = useState(false);

  const checkPosition = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isScrollable = el.scrollHeight > el.clientHeight + 10;
    setVisible(isScrollable && distanceFromBottom > BOTTOM_THRESHOLD);
  }, [scrollRef]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    checkPosition();
    el.addEventListener("scroll", checkPosition, { passive: true });
    window.addEventListener("resize", checkPosition);
    return () => {
      el.removeEventListener("scroll", checkPosition);
      window.removeEventListener("resize", checkPosition);
    };
  }, [scrollRef, checkPosition]);

  // Recheck whenever new content lands (new message, new response,
  // loading toggling) — content height changes without a scroll event.
  useEffect(() => {
    checkPosition();
  }, [checkPosition, contentVersion, isLoading]);

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, y: 8, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.9 }}
          transition={{ duration: 0.15 }}
          onClick={scrollToBottom}
          data-tooltip="Scroll to bottom"
          className="dl-icon-control flex h-9 w-9 cursor-pointer items-center justify-center rounded-full shadow-sm"
        >
          <FiArrowDown className="text-base" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export default ScrollToBottomButton;