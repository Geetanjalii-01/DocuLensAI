import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import ApiKey from "../models/ApiKey.js";
import {
  saveApiKey,
  verifyGeminiKeyIsLive,
} from "../controllers/apiKeyController.js";

const originalFetch = globalThis.fetch;
const originalFindOneAndUpdate = ApiKey.findOneAndUpdate;
const TEST_API_KEY = "AIzaSyTestOnlyKeyNotForUse1234567890";
const MODELS_URL = "https://generativelanguage.googleapis.com/v1beta/models";

afterEach(() => {
  globalThis.fetch = originalFetch;
  ApiKey.findOneAndUpdate = originalFindOneAndUpdate;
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

test("valid API-key verification sends the key in a header and accepts the response", async () => {
  let fetchUrl;
  let fetchOptions;
  globalThis.fetch = async (url, options) => {
    fetchUrl = url;
    fetchOptions = options;
    return { ok: true };
  };

  const result = await verifyGeminiKeyIsLive(TEST_API_KEY);

  assert.deepEqual(result, { isValid: true });
  assert.equal(fetchUrl, MODELS_URL);
  assert.equal(new URL(fetchUrl).search, "");
  assert.equal(fetchOptions.headers["x-goog-api-key"], TEST_API_KEY);
  assert.ok(fetchOptions.signal instanceof AbortSignal);
});

test("invalid API-key verification retains the existing response", async () => {
  let saveCalls = 0;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, MODELS_URL);
    assert.equal(options.headers["x-goog-api-key"], TEST_API_KEY);
    return {
      ok: false,
      status: 401,
      json: async () => ({ error: { message: "Invalid key" } }),
    };
  };
  ApiKey.findOneAndUpdate = async () => {
    saveCalls += 1;
  };
  const response = createResponse();

  await saveApiKey(
    {
      body: { apiKey: TEST_API_KEY },
      deviceId: "test-device",
      headers: {},
    },
    response
  );

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    success: false,
    message:
      "This API key is invalid or not authorized. Please double-check it in Google AI Studio.",
  });
  assert.equal(saveCalls, 0);
});

test("missing body key is rejected without using a query parameter", async () => {
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error("Fetch should not run");
  };
  const response = createResponse();

  await saveApiKey(
    {
      body: {},
      query: { apiKey: TEST_API_KEY },
      deviceId: "test-device",
      headers: {},
    },
    response
  );

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    success: false,
    message:
      "This doesn't look like a valid Gemini API key. Keys start with 'AIzaSy' or 'AQ.'.",
  });
  assert.equal(fetchCalled, false);
});

test("network failure fails closed and never saves the API key", async () => {
  let saveCalls = 0;
  globalThis.fetch = async () => {
    throw new Error("provider details and key must not reach the response");
  };
  ApiKey.findOneAndUpdate = async () => {
    saveCalls += 1;
  };
  const response = createResponse();

  await saveApiKey(
    {
      body: { apiKey: TEST_API_KEY },
      deviceId: "test-device",
      headers: {},
    },
    response
  );

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, {
    success: false,
    message: "Couldn't verify this key with Google right now. Please try again in a moment.",
  });
  assert.equal(saveCalls, 0);
  assert.doesNotMatch(JSON.stringify(response.body), /provider details|AIzaSy/);
});

test("verification timeout fails closed and never saves the API key", async () => {
  let saveCalls = 0;
  globalThis.fetch = async () => {
    throw new DOMException("timed out with provider details", "TimeoutError");
  };
  ApiKey.findOneAndUpdate = async () => {
    saveCalls += 1;
  };
  const response = createResponse();

  await saveApiKey(
    {
      body: { apiKey: TEST_API_KEY },
      deviceId: "test-device",
      headers: {},
    },
    response
  );

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, {
    success: false,
    message: "Couldn't verify this key with Google right now. Please try again in a moment.",
  });
  assert.equal(saveCalls, 0);
  assert.doesNotMatch(JSON.stringify(response.body), /provider details|AIzaSy/);
});

test("Google unavailable response fails closed and never saves the API key", async () => {
  let saveCalls = 0;
  globalThis.fetch = async () => ({
    ok: false,
    status: 503,
    json: async () => ({ error: { message: "private provider detail" } }),
  });
  ApiKey.findOneAndUpdate = async () => {
    saveCalls += 1;
  };
  const response = createResponse();

  await saveApiKey(
    {
      body: { apiKey: TEST_API_KEY },
      deviceId: "test-device",
      headers: {},
    },
    response
  );

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, {
    success: false,
    message: "Couldn't verify this key with Google right now. Please try again in a moment.",
  });
  assert.equal(saveCalls, 0);
  assert.doesNotMatch(JSON.stringify(response.body), /private provider detail|AIzaSy/);
});
