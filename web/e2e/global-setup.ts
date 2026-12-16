import { E2E_API_URL } from './support/env';

/**
 * Liveness gate — the suite's only direct HTTP call.
 *
 * Probes the API URL once before any project runs. Any HTTP response
 * (even 404 — the API root has no route) proves the server is listening.
 * Connection refused or timeout blocks the whole run with one clear error
 * instead of every test timing out on a dead backend.
 */
export default async function globalSetup(): Promise<void> {
  try {
    const response = await fetch(E2E_API_URL, {
      signal: AbortSignal.timeout(10_000),
    });
    console.log(
      `E2E backend at ${E2E_API_URL} is alive (HTTP ${response.status}).`
    );
  } catch {
    throw new Error(
      [
        `Backend API at ${E2E_API_URL} is not reachable.`,
        'Start the E2E environment first, or point E2E_API_URL at a running server.',
      ].join(' ')
    );
  }
}
