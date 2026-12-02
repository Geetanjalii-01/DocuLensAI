import { logSafeError } from "./safeLogger.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

export const installProcessLifecycleHandlers = ({
  processObject = process,
  getServer,
}) => {
  let shutdownStarted = false;
  let exitCalled = false;
  let shutdownTimer;

  const exit = (code) => {
    if (exitCalled) return;
    exitCalled = true;
    processObject.exit(code);
  };

  const shutdown = (code) => {
    if (shutdownStarted) {
      if (code !== 0) {
        processObject.exitCode = code;
      }
      return;
    }

    shutdownStarted = true;
    processObject.exitCode = code;

    const server = getServer();
    if (!server || typeof server.close !== "function") {
      exit(code);
      return;
    }

    shutdownTimer = setTimeout(() => {
      exit(processObject.exitCode === undefined ? code : processObject.exitCode);
    }, SHUTDOWN_TIMEOUT_MS);
    shutdownTimer.unref();

    const finishShutdown = (error) => {
      if (error) {
        logSafeError("HTTP server shutdown", error);
        processObject.exitCode = 1;
      }
      clearTimeout(shutdownTimer);
      exit(processObject.exitCode === undefined ? code : processObject.exitCode);
    };

    try {
      server.close(finishShutdown);
    } catch (error) {
      logSafeError("HTTP server shutdown", error);
      clearTimeout(shutdownTimer);
      processObject.exitCode = 1;
      exit(1);
    }
  };

  processObject.on("uncaughtException", (error) => {
    logSafeError("Uncaught exception", error);
    shutdown(1);
  });

  processObject.on("unhandledRejection", (reason) => {
    logSafeError("Unhandled promise rejection", reason);
    shutdown(1);
  });

  processObject.on("SIGTERM", () => shutdown(0));
  processObject.on("SIGINT", () => shutdown(0));
};
