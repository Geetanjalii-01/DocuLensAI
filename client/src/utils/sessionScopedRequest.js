export const runSessionScopedRequest = async ({
  sessionId,
  getActiveSessionId,
  request,
  onSuccess,
  onFailure,
  onSettled,
}) => {
  let result;
  let requestError;
  let succeeded = false;

  try {
    result = await request();
    succeeded = true;
  } catch (error) {
    requestError = error;
  }

  const isCurrentSession = sessionId === getActiveSessionId();

  try {
    if (!isCurrentSession) return;
    if (succeeded) {
      onSuccess(result);
    } else {
      onFailure(requestError);
    }
  } finally {
    onSettled(sessionId);
  }
};
