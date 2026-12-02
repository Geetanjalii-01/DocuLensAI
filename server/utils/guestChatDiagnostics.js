import { randomUUID } from "crypto";
import { getSafeErrorCategory } from "./safeLogger.js";

const DIAGNOSTIC_ENV = "DOCUMIND_GUEST_CHAT_DIAGNOSTICS";
const loggedFlows = new Set();

export const assignDiagnosticRequestId = (req, res, next) => {
  const isDiagnosticRoute =
    req.path === "/api/upload" || req.path === "/api/ai/chat";

  if (process.env[DIAGNOSTIC_ENV] === "1" && isDiagnosticRoute) {
    req.guestChatDiagnosticRequestId = randomUUID();
  }

  next();
};

const safeIdListSummary = (ids) =>
  Array.isArray(ids)
    ? {
        count: ids.length,
      }
    : null;

export const logGuestChatDiagnostic = (req, flow, stage, details = {}) => {
  const requestId = req.guestChatDiagnosticRequestId;
  if (
    process.env[DIAGNOSTIC_ENV] !== "1" ||
    !requestId ||
    req.userId ||
    !req.deviceId
  ) {
    return;
  }

  if (!req.guestChatDiagnosticFlow) {
    if (loggedFlows.has(flow)) return;
    loggedFlows.add(flow);
    req.guestChatDiagnosticFlow = flow;
  }

  if (req.guestChatDiagnosticFlow !== flow) return;

  const entry = {
    requestId,
    flow,
    stage,
    deviceIdPresent: Boolean(req.deviceId),
    userPresent: Boolean(req.userId),
    ownerType: details.ownerId
      ? details.ownerId.startsWith("device:")
        ? "guest"
        : "authenticated"
      : null,
  };

  if (details.uploadedDocumentIds !== undefined) {
    entry.uploadedDocumentIds = safeIdListSummary(details.uploadedDocumentIds);
  }
  if (details.selectedDocumentIds !== undefined) {
    entry.selectedDocumentIds = safeIdListSummary(details.selectedDocumentIds);
  }
  if (details.distinctDocumentIds !== undefined) {
    entry.distinctDocumentIds = safeIdListSummary(details.distinctDocumentIds);
  }
  if (details.availableDocumentIdsCount !== undefined) {
    entry.availableDocumentIdsCount = details.availableDocumentIdsCount;
  }
  if (details.retrievalResultCount !== undefined) {
    entry.retrievalResultCount = details.retrievalResultCount;
  }
  if (details.error) {
    entry.errorCategory = getSafeErrorCategory(details.error);
  }

  console.info("[GuestChatDiagnostic]", JSON.stringify(entry));
};
