/**
 * The suite's entire knowledge of the environment.
 *
 * The backend is a black box behind one URL (default: the server's default
 * port). Override with E2E_API_URL / E2E_WEB_URL to point the suite at
 * another environment. No other server knowledge is allowed here.
 */
export const E2E_WEB_URL =
  process.env.E2E_WEB_URL ?? 'http://localhost:5173';

export const E2E_API_URL =
  process.env.E2E_API_URL ?? 'http://localhost:5001';

/** Environment contract: seeded users, password `password`. */
export const MEMBER_USERNAME = 'member';
export const OFFICER_USERNAME = 'officer';
export const SEED_PASSWORD = 'password';

/** Directory for saved authentication states. */
export const AUTH_DIR = 'e2e/.auth';
export const MEMBER_STATE = `${AUTH_DIR}/member.json`;
export const OFFICER_STATE = `${AUTH_DIR}/officer.json`;
