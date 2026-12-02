import assert from "node:assert/strict";
import test from "node:test";
import { logSafeError, logSafeWarning } from "../utils/safeLogger.js";
import {
  assignDiagnosticRequestId,
  logGuestChatDiagnostic,
} from "../utils/guestChatDiagnostics.js";

test("safe error logs omit messages and untrusted error names", () => {
  const output = [];
  const originalError = console.error;
  console.error = (...args) => output.push(args.join(" "));

  try {
    const error = new Error(
      "api-key-secret Authorization: Bearer jwt-secret user@example.com"
    );
    error.name = "user@example.com";
    logSafeError("OAuth login", error);
  } finally {
    console.error = originalError;
  }

  assert.deepEqual(output, ["[OAuth login] Error"]);
  assert.doesNotMatch(output.join(" "), /api-key-secret|jwt-secret|user@example\.com/);
});

test("safe warning logs retain a known operational error category", () => {
  const output = [];
  const originalWarn = console.warn;
  console.warn = (...args) => output.push(args.join(" "));

  try {
    logSafeWarning("Document upload", new TypeError("sensitive details"));
  } finally {
    console.warn = originalWarn;
  }

  assert.deepEqual(output, ["[Document upload] TypeError"]);
});

test("guest diagnostics omit raw identifiers and error messages", () => {
  const previousSetting = process.env.DOCUMIND_GUEST_CHAT_DIAGNOSTICS;
  const output = [];
  const originalInfo = console.info;
  process.env.DOCUMIND_GUEST_CHAT_DIAGNOSTICS = "1";
  console.info = (...args) => output.push(args.join(" "));

  const req = {
    path: "/api/upload",
    deviceId: "private-device-identifier",
    userId: null,
  };

  try {
    assignDiagnosticRequestId(req, {}, () => {});
    logGuestChatDiagnostic(req, "safeLoggerTest", "upload_processed", {
      ownerId: "device:private-owner-identifier",
      uploadedDocumentIds: ["private-uploaded-document-id"],
      selectedDocumentIds: ["private-selected-document-id"],
      distinctDocumentIds: ["private-distinct-document-id"],
      error: Object.assign(
        new Error("api-key-secret bearer-token-secret user@example.com"),
        { name: "private-error-name" }
      ),
    });
  } finally {
    console.info = originalInfo;
    if (previousSetting === undefined) {
      delete process.env.DOCUMIND_GUEST_CHAT_DIAGNOSTICS;
    } else {
      process.env.DOCUMIND_GUEST_CHAT_DIAGNOSTICS = previousSetting;
    }
  }

  const loggedOutput = output.join(" ");
  for (const sensitiveValue of [
    "private-device-identifier",
    "private-owner-identifier",
    "private-uploaded-document-id",
    "private-selected-document-id",
    "private-distinct-document-id",
    "api-key-secret",
    "bearer-token-secret",
    "user@example.com",
    "private-error-name",
  ]) {
    assert.ok(!loggedOutput.includes(sensitiveValue), `${sensitiveValue} was logged`);
  }
  assert.match(loggedOutput, /"deviceIdPresent":true/);
  assert.match(loggedOutput, /"ownerType":"guest"/);
  assert.match(loggedOutput, /"errorCategory":"Error"/);
});
