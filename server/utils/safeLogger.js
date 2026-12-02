const SAFE_ERROR_CATEGORIES = new Set([
  "AbortError",
  "CastError",
  "Error",
  "MongoServerError",
  "MongoServerSelectionError",
  "MongooseError",
  "MulterError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "ValidationError",
]);

const getSafeContext = (context) =>
  typeof context === "string" && /^[A-Za-z0-9 _./-]{1,60}$/.test(context)
    ? context
    : "Backend";

export const getSafeErrorCategory = (error) =>
  SAFE_ERROR_CATEGORIES.has(error?.name) ? error.name : "Error";

export const logSafeError = (context, error) => {
  console.error(`[${getSafeContext(context)}] ${getSafeErrorCategory(error)}`);
};

export const logSafeWarning = (context, error) => {
  console.warn(`[${getSafeContext(context)}] ${getSafeErrorCategory(error)}`);
};
