// Purpose: Displays the notification menu and unread count.

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiBell, FiTrash2 } from "react-icons/fi";
import { useAuth } from "../context/authContext";
import { getNotifications, markNotificationRead, deleteNotification } from "../api/notificationApi";
import NotificationDetailModal from "./NotificationDetailModal";
import { useHoverTooltip } from "../hooks/useHoverTooltip";

// Matches SessionHistory.jsx's own relative-time formatting exactly,
// for a consistent feel across the app's two notification-like lists.
const formatRelativeTime = (dateString) => {
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString();
};

const isTouchDevice = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: none)").matches;

const SWIPE_DELETE_THRESHOLD = 80;

function NotificationBell() {
  const { user, token } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detailNotification, setDetailNotification] = useState(null);
  const [isMobile] = useState(isTouchDevice);
  const { showTooltip, hideTooltip, tooltipPortal } = useHoverTooltip();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const loadNotifications = useCallback(() => {
    if (!user || !token) return Promise.resolve(null);
    return getNotifications(token);
  }, [token, user]);

  useEffect(() => {
    if (!user || !token) return;
    let active = true;
    loadNotifications()
      .then((data) => {
        if (active) setNotifications(data.notifications || []);
      })
      .catch(() => {
        // Non-blocking — the bell is a convenience, not critical.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadNotifications, token, user]);

  useEffect(() => {
    if (!isOpen || !user || !token) return;
    let active = true;
    loadNotifications()
      .then((data) => {
        if (active) setNotifications(data.notifications || []);
      })
      .catch(() => {
        // Non-blocking — the bell is a convenience, not critical.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, loadNotifications, token, user]);

  const handleToggle = () => {
    if (!isOpen) setLoading(true);
    setIsOpen((value) => !value);
  };

  const handleMarkRead = async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    try {
      await markNotificationRead(id, token);
    } catch (err) {
      // Revert so the UI never lies about server state, and log the
      // real reason instead of failing silently.
      console.warn("Failed to mark notification as read:", err.message);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: false } : n))
      );
    }
  };

  const handleDelete = async (id) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    try {
      await deleteNotification(id, token);
    } catch {
      // Non-blocking — worst case it briefly reappears next reload.
    }
  };

  const handleOpenDetail = (n) => {
    setIsOpen(false);
    setDetailNotification(n);
    if (!n.isRead) handleMarkRead(n._id);
  };

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={handleToggle}
        className="dl-icon-control relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
        data-tooltip="Notifications"
        data-tooltip-pos="bottom"
        data-tooltip-align="end"
      >
        <FiBell className="text-lg" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--dl-error-bg)] px-1 text-[10px] font-bold text-[var(--dl-error-text)]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div onClick={() => setIsOpen(false)} className="fixed inset-0 z-20" />
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="dl-surface absolute right-0 top-12 z-30 max-h-96 w-72 max-w-[90vw] overflow-y-auto rounded-2xl p-3 shadow-xl sm:w-80"
            >
              <p className="mb-2 px-2 text-xs font-medium text-[var(--dl-muted)]">Notifications</p>

              {loading && (
                <p className="px-2 py-4 text-center text-xs text-[var(--dl-muted)]">Loading...</p>
              )}

              {!loading && notifications.length === 0 && (
                <p className="px-2 py-4 text-center text-xs text-[var(--dl-muted)]">
                  No notifications yet.
                </p>
              )}

              {/* ── MOBILE: compact, swipeable list ─────────────── */}
              {isMobile ? (
                <AnimatePresence initial={false}>
                  {notifications.map((n) => (
                    <motion.div
                      key={n._id}
                      layout
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.6}
                      whileDrag={{ scale: 0.98 }}
                      onDragEnd={(e, info) => {
                        if (Math.abs(info.offset.x) > SWIPE_DELETE_THRESHOLD) {
                          handleDelete(n._id);
                        }
                      }}
                      onClick={() => handleOpenDetail(n)}
                      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                      className="cursor-pointer rounded-xl border-b border-[var(--dl-stroke)] px-2 py-2.5 active:bg-[var(--dl-canvas)] last:border-b-0"
                    >
                      <div className="flex items-center gap-2 mb-0.5">
                        {!n.isRead && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--dl-accent)]" />
                        )}
                        <p className="flex-1 truncate text-sm font-semibold text-[var(--dl-text)]">
                          {n.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-[var(--dl-muted)]">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="truncate pl-3.5 text-xs text-[var(--dl-muted)]">{n.message}</p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              ) : (
                /* ── DESKTOP: unchanged full-detail rows ───────── */
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`group relative p-3 pr-10 rounded-xl mb-1.5 transition-all border ${
                      n.isRead
                        ? "border-transparent bg-[var(--dl-canvas)]"
                        : "border-[var(--dl-stroke-strong)] bg-[var(--dl-accent-soft)]/50 hover:bg-[var(--dl-accent-soft)]"
                    }`}
                  >
                    <div
                      onClick={() => !n.isRead && handleMarkRead(n._id)}
                      className={!n.isRead ? "cursor-pointer" : ""}
                    >
                      <p className="mb-0.5 break-words pr-1 text-sm font-semibold text-[var(--dl-text)]">
                        {n.title}
                      </p>
                      <p className="break-words text-xs leading-snug text-[var(--dl-muted)]">
                        {n.message}
                      </p>
                      {!n.isRead && (
                        <span className="mt-1.5 inline-block text-[10px] text-[var(--dl-accent)]">
                          Tap to mark as read
                        </span>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(n._id);
                      }}
                      onMouseEnter={(e) => showTooltip(e, "Delete notification", { position: "bottom", align: "end" })}
                      onMouseLeave={hideTooltip}
                      className="absolute right-2 top-2 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--dl-muted)] opacity-100 transition-opacity hover:bg-[var(--dl-error-bg)] hover:text-[var(--dl-error-text)] sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <FiTrash2 className="text-sm" />
                    </button>
                  </div>
                ))
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <NotificationDetailModal
        notification={detailNotification}
        onClose={() => setDetailNotification(null)}
      />

      {tooltipPortal}
    </div>
  );
}

export default NotificationBell;