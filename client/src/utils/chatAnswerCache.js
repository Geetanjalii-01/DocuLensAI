export const createChatAnswerCacheKey = ({
  currentSessionId,
  selectedIds,
  question,
}) =>
  JSON.stringify([
    currentSessionId ?? null,
    [...selectedIds].sort(),
    question.trim().toLowerCase(),
  ]);
