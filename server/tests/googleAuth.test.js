import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { OAuth2Client } from "google-auth-library";
import {
  googleAuth,
  verifyGoogleCredential,
} from "../controllers/authController.js";

const originalVerifyIdToken = OAuth2Client.prototype.verifyIdToken;
const originalGoogleClientId = process.env.GOOGLE_CLIENT_ID;

afterEach(() => {
  OAuth2Client.prototype.verifyIdToken = originalVerifyIdToken;
  if (originalGoogleClientId === undefined) {
    delete process.env.GOOGLE_CLIENT_ID;
  } else {
    process.env.GOOGLE_CLIENT_ID = originalGoogleClientId;
  }
});

const createResponse = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const mockAudienceVerifier = () => {
  OAuth2Client.prototype.verifyIdToken = async ({ idToken, audience }) => {
    const tokenAudience = idToken.split("|")[1];
    if (tokenAudience !== audience) {
      throw new Error("Wrong recipient, payload audience != requiredAudience");
    }

    return { getPayload: () => ({ aud: tokenAudience }) };
  };
};

test("Google auth fails closed when GOOGLE_CLIENT_ID is missing", async () => {
  delete process.env.GOOGLE_CLIENT_ID;
  let verifierCalled = false;
  OAuth2Client.prototype.verifyIdToken = async () => {
    verifierCalled = true;
    throw new Error("Verifier should not be called");
  };
  const response = createResponse();

  await googleAuth({ body: { credential: "test-token" } }, response);

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    success: false,
    message: "Google sign-in is not configured on the server.",
  });
  assert.equal(verifierCalled, false);
});

test("Google auth fails closed when GOOGLE_CLIENT_ID is empty", async () => {
  process.env.GOOGLE_CLIENT_ID = "  ";
  let verifierCalled = false;
  OAuth2Client.prototype.verifyIdToken = async () => {
    verifierCalled = true;
    throw new Error("Verifier should not be called");
  };
  const response = createResponse();

  await googleAuth({ body: { credential: "test-token" } }, response);

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    success: false,
    message: "Google sign-in is not configured on the server.",
  });
  assert.equal(verifierCalled, false);
});

test("Google ID token with a mismatched audience is rejected", async () => {
  process.env.GOOGLE_CLIENT_ID = "configured-client";
  mockAudienceVerifier();

  await assert.rejects(
    verifyGoogleCredential("test-token|other-client"),
    /Wrong recipient/
  );
});

test("Google ID token with the configured audience is accepted", async () => {
  process.env.GOOGLE_CLIENT_ID = "configured-client";
  mockAudienceVerifier();

  const ticket = await verifyGoogleCredential("test-token|configured-client");

  assert.deepEqual(ticket.getPayload(), { aud: "configured-client" });
});
