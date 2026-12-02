import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import ApiKey from "../models/ApiKey.js";
import GuestIpUsage from "../models/GuestIpUsage.js";
import {
  checkGuestLimit,
  GUEST_REQUEST_LIMIT,
} from "../middleware/guestLimitMiddleware.js";

const originalApiKeyFindOneAndUpdate = ApiKey.findOneAndUpdate;
const originalGuestIpFindOneAndUpdate = GuestIpUsage.findOneAndUpdate;

afterEach(() => {
  ApiKey.findOneAndUpdate = originalApiKeyFindOneAndUpdate;
  GuestIpUsage.findOneAndUpdate = originalGuestIpFindOneAndUpdate;
});

const createResponse = () => ({
  statusCode: null,
  body: null,
  headers: {},
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  set(name, value) {
    this.headers[name] = value;
    return this;
  },
});

const createGuestRequest = () => ({
  deviceId: "guest-device",
  ip: "203.0.113.10",
  headers: {},
});

test("guest within quota continues and preserves atomic usage counting", async () => {
  const apiKeyCalls = [];
  const guestIpCalls = [];
  ApiKey.findOneAndUpdate = async (...args) => {
    apiKeyCalls.push(args);
    return { guestRequestCount: 3 };
  };
  GuestIpUsage.findOneAndUpdate = async (...args) => {
    guestIpCalls.push(args);
    return { requestCount: 4 };
  };
  const response = createResponse();
  let nextCalls = 0;

  await checkGuestLimit(createGuestRequest(), response, () => {
    nextCalls += 1;
  });

  assert.equal(nextCalls, 1);
  assert.equal(response.statusCode, null);
  assert.equal(response.headers["X-Guest-Requests-Remaining"], "1");
  assert.deepEqual(apiKeyCalls, [
    [
      { deviceId: "guest-device" },
      { $inc: { guestRequestCount: 1 } },
      { new: true },
    ],
  ]);
  assert.deepEqual(guestIpCalls, [
    [
      { ip: "203.0.113.10" },
      { $inc: { requestCount: 1 } },
      { upsert: true, new: true },
    ],
  ]);
});

test("guest over the request limit receives the existing 403 response", async () => {
  ApiKey.findOneAndUpdate = async () => ({
    guestRequestCount: GUEST_REQUEST_LIMIT + 1,
  });
  GuestIpUsage.findOneAndUpdate = async () => ({
    requestCount: GUEST_REQUEST_LIMIT,
  });
  const response = createResponse();
  let nextCalls = 0;

  await checkGuestLimit(createGuestRequest(), response, () => {
    nextCalls += 1;
  });

  assert.equal(response.statusCode, 403);
  assert.deepEqual(response.body, {
    success: false,
    code: "GUEST_LIMIT_REACHED",
    message:
      "You've used all 5 free guest requests. Please sign in to keep generating responses.",
  });
  assert.equal(nextCalls, 0);
});

test("ApiKey lookup failure returns 503 without calling next", async () => {
  ApiKey.findOneAndUpdate = async () => {
    throw new Error("sensitive database failure");
  };
  GuestIpUsage.findOneAndUpdate = async () => ({ requestCount: 1 });
  const response = createResponse();
  let nextCalls = 0;

  await checkGuestLimit(createGuestRequest(), response, () => {
    nextCalls += 1;
  });

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, {
    success: false,
    code: "GUEST_LIMIT_CHECK_UNAVAILABLE",
    message: "Unable to verify guest request limit. Please try again later.",
  });
  assert.equal(JSON.stringify(response.body).includes("sensitive"), false);
  assert.equal(nextCalls, 0);
});

test("GuestIpUsage lookup failure returns 503 without calling next", async () => {
  ApiKey.findOneAndUpdate = async () => ({ guestRequestCount: 1 });
  GuestIpUsage.findOneAndUpdate = async () => {
    throw new Error("sensitive database failure");
  };
  const response = createResponse();
  let nextCalls = 0;

  await checkGuestLimit(createGuestRequest(), response, () => {
    nextCalls += 1;
  });

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, {
    success: false,
    code: "GUEST_LIMIT_CHECK_UNAVAILABLE",
    message: "Unable to verify guest request limit. Please try again later.",
  });
  assert.equal(JSON.stringify(response.body).includes("sensitive"), false);
  assert.equal(nextCalls, 0);
});

test("authenticated users bypass guest quota database checks", async () => {
  ApiKey.findOneAndUpdate = async () => {
    throw new Error("ApiKey lookup should not run");
  };
  GuestIpUsage.findOneAndUpdate = async () => {
    throw new Error("GuestIpUsage lookup should not run");
  };
  const response = createResponse();
  let nextCalls = 0;

  await checkGuestLimit(
    { ...createGuestRequest(), userId: "authenticated-user" },
    response,
    () => {
      nextCalls += 1;
    }
  );

  assert.equal(nextCalls, 1);
  assert.equal(response.statusCode, null);
});
