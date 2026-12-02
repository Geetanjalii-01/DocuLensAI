// Purpose: Manages desktop session navigation and saved-session state.

import { useState, useEffect, useTransition } from "react";
import { getAllSessions, deleteSession } from "../api/sessionApi";

export function useDesktopSessions({ user, token, isFullScreenOpen }) {
  const [deskSessions, setDeskSessions] = useState([]);
  const [deskSessionsLoading, startTransition] = useTransition();

  useEffect(() => {
    if (!isFullScreenOpen || !user || !token) return;

    startTransition(async () => {
      try {
        const data = await getAllSessions(token);
        setDeskSessions(data.sessions);
      } catch {
        // Non-blocking — sidebar history is a convenience, not critical.
      }
    });
  }, [isFullScreenOpen, startTransition, token, user]);

  const handleDeleteDeskSession = async (e, sessionId) => {
    e.stopPropagation();
    try {
      await deleteSession(sessionId, token);
      setDeskSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch {
      // Non-blocking.
    }
  };

  return { deskSessions, deskSessionsLoading, handleDeleteDeskSession };
}