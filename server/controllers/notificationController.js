// Purpose: Retrieves and updates user notifications.

import Notification from "../models/Notification.js";
import { logSafeError } from "../utils/safeLogger.js";

export const getNotifications = async (req, res) => {
  try {
    const userId = req.userId;

    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .select("type title message isRead createdAt")
      .limit(50)
      .lean();

    return res.status(200).json({ success: true, notifications });
  } catch (error) {
    logSafeError("Get notifications", error);
    return res.status(500).json({ success: false, message: "Failed to fetch notifications." });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    // Filtering by userId too — a user can never mark (or even
    // confirm the existence of) another user's notification by
    // guessing an id in the URL.
    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId },
      { $set: { isRead: true } },
      { new: true }
    ).select("_id");

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    logSafeError("Mark notification read", error);
    return res.status(500).json({ success: false, message: "Failed to update notification." });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    // Same ownership guard as markNotificationRead — a user can
    // never delete (or confirm the existence of) another user's
    // notification by guessing an id in the URL.
    const notification = await Notification.findOneAndDelete({
      _id: id,
      userId,
    }).select("_id");

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    logSafeError("Delete notification", error);
    return res.status(500).json({ success: false, message: "Failed to delete notification." });
  }
};