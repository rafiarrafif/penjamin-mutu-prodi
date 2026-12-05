// This module-level Map is needed to terminate running jobs in this server process.
// The registry works only within a single process and is not shared across replicas.
const scoringJobs = new Map<string, { terminate: () => void }>();

export function buildScoringJobKey(
  submissionId: string,
  scoringMethodId: string,
): string {
  return `${submissionId}:${scoringMethodId}`;
}

export function registerScoringJob(
  key: string,
  handle: { terminate: () => void },
): void {
  scoringJobs.set(key, handle);
}

export function unregisterScoringJob(key: string): void {
  scoringJobs.delete(key);
}

export function abortScoringJob(key: string): boolean {
  const handle = scoringJobs.get(key);
  if (!handle) return false;
  handle.terminate();
  scoringJobs.delete(key);
  return true;
}

export function hasScoringJob(key: string): boolean {
  return scoringJobs.has(key);
}
