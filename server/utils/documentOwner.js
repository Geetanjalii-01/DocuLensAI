// Purpose: Builds the ownership scope used for freshly uploaded documents.

export const getDocumentOwnerId = (userId, deviceId) => {
  if (userId) return `user:${userId}`;
  if (deviceId) return `device:${deviceId}`;
  return null;
};
