import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { installProcessLifecycleHandlers } from "../utils/processLifecycle.js";

const createProcessMock = () => {
  const processObject = new EventEmitter();
  processObject.exitCalls = [];
  processObject.exit = (code) => processObject.exitCalls.push(code);
  return processObject;
};

test("uncaughtException safely logs, closes the server, and exits non-zero", () => {
  const processObject = createProcessMock();
  const output = [];
  const originalError = console.error;
  let closeCallback;
  let closeCalls = 0;
  const server = {
    close(callback) {
      closeCalls += 1;
      closeCallback = callback;
    },
  };

  console.error = (...args) => output.push(args.join(" "));
  try {
    installProcessLifecycleHandlers({
      processObject,
      getServer: () => server,
    });

    const error = new Error("api-key-secret user@example.com");
    error.name = "private-error-name";
    processObject.emit("uncaughtException", error);

    assert.equal(closeCalls, 1);
    assert.deepEqual(processObject.exitCalls, []);
    assert.equal(processObject.exitCode, 1);
    assert.match(output.join(" "), /\[Uncaught exception\] Error/);
    assert.doesNotMatch(output.join(" "), /api-key-secret|user@example\.com|private-error-name/);

    closeCallback();
    assert.deepEqual(processObject.exitCalls, [1]);
  } finally {
    console.error = originalError;
  }
});

test("repeated SIGTERM and SIGINT signals close the server only once", () => {
  const processObject = createProcessMock();
  let closeCallback;
  let closeCalls = 0;
  const server = {
    close(callback) {
      closeCalls += 1;
      closeCallback = callback;
    },
  };

  installProcessLifecycleHandlers({
    processObject,
    getServer: () => server,
  });

  processObject.emit("SIGTERM");
  processObject.emit("SIGINT");

  assert.equal(closeCalls, 1);
  assert.deepEqual(processObject.exitCalls, []);
  closeCallback();
  assert.deepEqual(processObject.exitCalls, [0]);
});

test("unhandledRejection safely logs, closes the server, and exits non-zero", () => {
  const processObject = createProcessMock();
  const output = [];
  const originalError = console.error;
  let closeCallback;
  let closeCalls = 0;
  const server = {
    close(callback) {
      closeCalls += 1;
      closeCallback = callback;
    },
  };

  console.error = (...args) => output.push(args.join(" "));
  try {
    installProcessLifecycleHandlers({
      processObject,
      getServer: () => server,
    });

    processObject.emit(
      "unhandledRejection",
      new Error("authorization bearer-secret user@example.com")
    );

    assert.equal(closeCalls, 1);
    assert.equal(processObject.exitCode, 1);
    assert.deepEqual(processObject.exitCalls, []);
    assert.match(output.join(" "), /\[Unhandled promise rejection\] Error/);
    assert.doesNotMatch(output.join(" "), /bearer-secret|user@example\.com/);

    closeCallback();
    assert.deepEqual(processObject.exitCalls, [1]);
  } finally {
    console.error = originalError;
  }
});

test("repeated fatal events share one graceful shutdown and preserve non-zero exit", () => {
  const processObject = createProcessMock();
  const output = [];
  const originalError = console.error;
  let closeCallback;
  let closeCalls = 0;
  const server = {
    close(callback) {
      closeCalls += 1;
      closeCallback = callback;
    },
  };

  console.error = (...args) => output.push(args.join(" "));
  try {
    installProcessLifecycleHandlers({
      processObject,
      getServer: () => server,
    });

    processObject.emit("SIGTERM");
    processObject.emit("unhandledRejection", "sensitive rejection text");
    processObject.emit("uncaughtException", new Error("another failure"));

    assert.equal(closeCalls, 1);
    assert.equal(processObject.exitCode, 1);
    assert.deepEqual(processObject.exitCalls, []);
    assert.doesNotMatch(output.join(" "), /sensitive rejection text|another failure/);

    closeCallback();
    assert.deepEqual(processObject.exitCalls, [1]);
  } finally {
    console.error = originalError;
  }
});
