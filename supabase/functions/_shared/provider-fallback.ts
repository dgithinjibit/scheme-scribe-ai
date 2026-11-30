export interface ProviderAttempt<T> {
  name: string;
  configured: boolean;
  run: () => Promise<T>;
}

export async function withProviderFallback<T>(
  attempts: ProviderAttempt<T>[],
  onFailure?: (providerName: string, error: unknown) => void,
): Promise<T> {
  const configuredAttempts = attempts.filter((attempt) => attempt.configured);
  if (configuredAttempts.length === 0) {
    throw new Error("AI_PROVIDER_NOT_CONFIGURED");
  }

  let lastError: unknown;
  for (const attempt of configuredAttempts) {
    try {
      return await attempt.run();
    } catch (error) {
      lastError = error;
      onFailure?.(attempt.name, error);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("AI_PROVIDER_UNAVAILABLE");
}