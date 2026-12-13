export function retryDelay(attempt) {
  return Math.min(3600, 30 * (2 ** Math.max(0, attempt - 1)));
}

export function classifyProviderFailure(status, attempt) {
  const transient = status === 429 || status >= 500;
  return {
    state: transient ? "pending" : "review",
    retrySeconds: transient ? retryDelay(attempt) : 0,
  };
}
