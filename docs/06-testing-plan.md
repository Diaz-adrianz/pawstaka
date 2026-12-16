# Test Plan

Plan for **server unit tests** and **web end-to-end tests**.

- Server: Jest, co-located `*.spec.ts` under `server/src/`.
- Web: Playwright, `web/e2e/*.spec.ts` — implemented; 46 journey tests + 2 UI sign-in setups, green on Chromium.
- Target: Library module business rules and critical Library user journeys.
- Not target: generated TypeORM internals, shadcn component snapshots, CSS layout.

Test cases state an observable contract (input, action, expected status/error/result), not private method calls.

---

## 1. Current State

| Area              | Status                                                                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server unit tests | Implemented. 5 spec files, 69 cases, library module only.                                                                                                                    |
| Server E2E config | Exists but stale: `server/test/app.e2e-spec.ts` expects `GET /` → `Hello World!`; no such route. Out of scope here.                                                          |
| Web tests         | Implemented (see section 3): `web/playwright.config.ts`, `web/e2e/*.spec.ts`, `web/e2e/support/ui.ts`. 46 journey tests + 2 UI sign-in setups. Usage guide in [`07-testing.md`](./07-testing.md). |
| Seed data         | `superadmin`, `officer`, `member` users, roles, permissions, categories, books, notification templates. Password from `SEED_USERS_PASSWORD`. No member or loan seeds.        |
| External services | Postgres, Redis, S3-compatible storage. Library unit tests replace DB and S3; web E2E runs against real, disposable services.                                                |

Existing specs:

| File                                                                     | Cases |
| ------------------------------------------------------------------------ | ----- |
| `server/src/modules/library/resources/book/book.service.spec.ts`         | 18    |
| `server/src/modules/library/resources/category/category.service.spec.ts` | 10    |
| `server/src/modules/library/resources/loan/loan.service.spec.ts`         | 24    |
| `server/src/modules/library/resources/member/member.service.spec.ts`     | 10    |
| `server/src/modules/library/resources/report/report.service.spec.ts`     | 7     |

---

## 2. Server Unit Test Plan

### 2.1 Conventions

- File: `<subject>.spec.ts` beside `<subject>.ts`.
- Arrange with role-named fixtures: `activeMember`, `inactiveMember`, `outOfStockBook`, `borrowedBook`, `overdueLoan`. No `mock1`, `data2`.
- Mock only boundaries: repositories, `DataSource`, storage, logger.
- Use `jest.useFakeTimers().setSystemTime(...)` for date rules. Never assert against `new Date()` directly.
- Pin timezone in Jest: `process.env.TZ = 'Asia/Jakarta'` in setup file, matching fine calculation.
- Assert exception class **and** HTTP status/message for rules; assert persisted payload for writes.
- One behavior per `it`. No test-order dependence, shared mutable state, sleeps, or network.

Shared doubles:

| Double                   | Shape                                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Repository               | `{ find, findOne, findOneOrFail, findOneByOrFail, count, create, merge, save, insert, update, delete, softRemove, remove, recover, findAndCount }` as `jest.fn()`. |
| `DataSource.transaction` | Runs callback with a `manager` double exposing `findOne/save/create`.                                                                                              |
| `StorageService`         | `{ move, delete, validateUpload }` mocks.                                                                                                                          |
| `LoggerService`          | no-op.                                                                                                                                                             |

### 2.2 Library: Book

File: `server/src/modules/library/resources/book/book.service.spec.ts`

| ID      | Case                                           | Expected                                                      |
| ------- | ---------------------------------------------- | ------------------------------------------------------------- |
| BOOK-01 | create sets `stockAvailable = stockTotal`      | saved entity has equal values                                 |
| BOOK-02 | create with `stockTotal = 0`                   | `stockAvailable = 0`                                          |
| BOOK-03 | create with unknown category                   | `EntityNotFoundError` from `findOneByOrFail`; nothing saved   |
| BOOK-04 | create with cover                              | `putCover` moves upload, saved entity stores destination key  |
| BOOK-05 | update stock preserves borrowed copies         | total 10 / available 7, new total 12 → available 9            |
| BOOK-06 | update stock to exactly borrowed count         | allowed; available becomes 0                                  |
| BOOK-07 | update stock below borrowed count              | `BookStockBelowBorrowedException`, 409, entity unchanged      |
| BOOK-08 | update non-stock fields                        | stock fields untouched                                        |
| BOOK-09 | archive with active loan                       | `BookHasActiveLoansException`, 409, not removed               |
| BOOK-10 | archive with only returned loans               | record soft-removed                                           |
| BOOK-11 | hard delete with any loan history              | 409, record kept                                              |
| BOOK-12 | hard delete without loan history               | record removed                                                |
| BOOK-13 | restore                                        | trash query used, record recovered                            |
| BOOK-14 | cover update deletes previous cover after save | old key deleted once                                          |
| BOOK-15 | failed cover update                            | newly moved key deleted, old cover kept, error rethrown       |
| BOOK-16 | remove cover (`cover = null`)                  | no move, old cover deleted                                    |
| BOOK-17 | `findLatestAvailable`                          | filters `stockAvailable > 0`, newest first, respects limit    |
| BOOK-18 | `findPopular`                                  | joins loan counts, drops deleted books, preserves count order |

### 2.3 Library: Category

File: `server/src/modules/library/resources/category/category.service.spec.ts`

| ID     | Case                                             | Expected                                                      |
| ------ | ------------------------------------------------ | ------------------------------------------------------------- |
| CAT-01 | create                                           | entity saved                                                  |
| CAT-02 | archive category with any book                   | `CategoryInUseException`, 409 `Category still has books.`     |
| CAT-03 | archive empty category                           | soft-removed                                                  |
| CAT-04 | hard delete category with active book            | 409                                                           |
| CAT-05 | hard delete category with only soft-deleted book | 409 (`withDeleted: true` guard)                               |
| CAT-06 | hard delete empty category                       | removed                                                       |
| CAT-07 | restore                                          | trash query used, recovered                                   |
| CAT-08 | update                                           | merged and saved                                              |
| CAT-09 | `findPopular`                                    | `loanCount` and `bookCount` coerced to numbers; limit honored |
| CAT-10 | `findPopular` with no loan rows                  | returns `[]` without querying book counts                     |

### 2.4 Library: Member

File: `server/src/modules/library/resources/member/member.service.spec.ts`

| ID     | Case                                 | Expected                       |
| ------ | ------------------------------------ | ------------------------------ |
| MEM-01 | create                               | saved with defaults            |
| MEM-02 | update                               | merged and saved               |
| MEM-03 | archive                              | soft-removed                   |
| MEM-04 | restore                              | trash query used, recovered    |
| MEM-05 | hard delete with any loan            | `MemberHasLoansException`, 409 |
| MEM-06 | hard delete without loans            | removed                        |
| MEM-07 | update with `null` on non-null field | rejected by DTO validation     |

### 2.5 Library: Loan

File: `server/src/modules/library/resources/loan/loan.service.spec.ts`

| ID      | Case                                       | Expected                                                             |
| ------- | ------------------------------------------ | -------------------------------------------------------------------- |
| LOAN-01 | borrow with empty stock                    | `BookOutOfStockException`, 409                                       |
| LOAN-02 | borrow success                             | book row locked, `stockAvailable` decremented once                   |
| LOAN-03 | borrow inactive member                     | `MemberInactiveException`, 409, stock untouched                      |
| LOAN-04 | borrow missing book                        | `NotFoundException` `Book not found.`, 404                           |
| LOAN-05 | borrow missing member                      | `NotFoundException` `Member not found.`, 404                         |
| LOAN-06 | due date in past                           | `LoanDueDateException`, 400, transaction not opened                  |
| LOAN-07 | due date equal to now                      | same 400 rule                                                        |
| LOAN-08 | cost = price × days                        | correct total                                                        |
| LOAN-09 | partial day rounds up                      | 1 day 1 hour → 2 days charged                                        |
| LOAN-10 | minimum one day                            | due 1 hour ahead → 1 day                                             |
| LOAN-11 | null price                                 | `cost = null`                                                        |
| LOAN-12 | zero price                                 | `cost = 0`, not `null`                                               |
| LOAN-13 | return already returned                    | `LoanAlreadyReturnedException`, 409, stock untouched                 |
| LOAN-14 | return missing loan                        | `LoanNotFoundException`, 404                                         |
| LOAN-15 | return when available already equals total | `BookStockConflictException`, 409                                    |
| LOAN-16 | return success                             | `returnedAt`, `status = RETURNED`, stock +1                          |
| LOAN-17 | return missing book                        | 404 `Book not found.`                                                |
| LOAN-18 | on-time return fine                        | `0`                                                                  |
| LOAN-19 | late return fine                           | late days × `finePrice`                                              |
| LOAN-20 | null `finePrice`                           | `fineCharges = null`                                                 |
| LOAN-21 | Jakarta day boundary                       | return 00:30 WIB next day counts 1 late day; same-day 23:59 counts 0 |
| LOAN-22 | due date stored as calendar date           | no timezone shift changes late-day count                             |

> Concurrent borrow/return requires real row locks. Keep that in the (currently out-of-scope) DB integration suite, not mocked units.

### 2.6 Library: Report

File: `server/src/modules/library/resources/report/report.service.spec.ts`

| ID     | Case              | Expected                                                                     |
| ------ | ----------------- | ---------------------------------------------------------------------------- |
| REP-01 | reversed range    | `ReportRangeException`, 400                                                  |
| REP-02 | equal from/to     | allowed                                                                      |
| REP-03 | counts coerced    | raw SQL strings become numbers; missing rows become `0`                      |
| REP-04 | trend merge       | borrowed-only date gets `returned: 0`; returned-only date gets `borrowed: 0` |
| REP-05 | trend ordering    | `loanTrends` sorted by date ascending                                        |
| REP-06 | top books mapping | `total` numeric, top 5 only                                                  |
| REP-07 | category mapping  | `totalBooks` numeric                                                         |

---

## 3. Web E2E Test Plan

### 3.1 Approach: pure UI automation

Every test drives the real app in a real browser against the real backend. The UI is the only entry point.

Rules:

1. **No request interception.** Never use `page.route(...)` to stub, fake, or rewrite API responses. No `route.fulfill`, no `route.abort`, no fixture JSON.
2. **No direct HTTP calls from tests.** Never use `page.request`, `fetch`, or API helper scripts to arrange or verify data. Tests never touch an endpoint directly. The single exception is the run-level liveness probe in global setup (see 3.2), which checks reachability once and never reads data.
3. **Arrangement is UI too.** If a test needs a book, the officer creates it via the Create book dialog. If a test needs a loan, it is borrowed via the Borrow Book dialog.
4. **Assertions observe rendered UI**: table rows, badges, toasts, empty states, URLs. Not network payloads.
5. **No sleeps.** Use Playwright web-first assertions (`expect(locator).toBeVisible()`, `toHaveURL`, `toContainText`).
6. **The backend is a black box behind one URL.** The suite knows the server only as `E2E_API_URL` (default `http://localhost:5001`). It does not know — and must not reference — any server component: no Postgres/Redis/MinIO hostnames or ports, no seed commands, no server env vars or secrets, no internal endpoints, no server source paths. Bringing up, seeding, and tearing down the backend is environment ownership, outside the suite.

Consequence: only behavior reachable through the UI is in scope here. Rules that cannot be arranged or observed from the UI (overdue fine computation, forced 500 responses, duplicate member codes) stay in the server unit suite — see section 8.

Shared UI helpers live in `web/e2e/support/ui.ts`. They are ordinary Playwright code that clicks through the same dialogs a human would (`createCategoryViaUi`, `createBookViaUi`, `createMemberViaUi`, `borrowViaUi`, `returnViaUi`, `signInViaUi`). They exist only to keep specs readable; they make no network calls of their own.

### 3.2 Prerequisites (must be added)

1. Install Playwright:
   ```bash
   cd web
   npm i -D @playwright/test
   npx playwright install --with-deps chromium
   ```
2. Add `web/playwright.config.ts`:
   - `baseURL: 'http://localhost:5173'`
   - Backend URL from env: `const apiUrl = process.env.E2E_API_URL ?? 'http://localhost:5001'`. This URL is the suite's entire knowledge of the server; make it configurable so any environment (local, CI, staged) can host the backend elsewhere.
   - `trace: 'retain-on-failure'` (zero retries means `on-first-retry` would never fire), `video: 'retain-on-failure'`, `screenshot: 'only-on-failure'`
   - `reducedMotion: 'reduce'`, `timezoneId: 'Asia/Jakarta'`, `locale: 'en-US'`
   - projects: `setup`, `public` (no storage state), `member`, `officer`
   - `globalSetup: 'e2e/global-setup.ts'` (liveness gate, below).
   - `webServer`: starts **only the web app** — Vite with `VITE_API_URL` set to the same URL (this is the web app's own env var, not a server component). `reuseExistingServer: !process.env.CI`. The suite never starts, stops, or manages the backend.
3. Liveness gate — block the run when the API URL is dead:
   - `web/e2e/global-setup.ts` probes `E2E_API_URL` once, before any project runs.
   - Alive = any HTTP response, even `404` (the API root has no route; a response still proves the server is listening). Dead = connection refused or timeout.
   - Dead → throw with an actionable message, e.g. `Backend API at http://localhost:5001 is not reachable. Start the E2E environment first, or point E2E_API_URL at a running server.` Playwright reports setup failed and zero tests run — one clear error instead of every test timing out on a dead backend.
4. Environment contract (owned outside the suite):
   Whoever runs the E2E — a developer or the CI job — guarantees, before `npx playwright test`:
   - The backend serves its API at `E2E_API_URL` (default `http://localhost:5001`, the server's default port) and accepts requests from the web origin (CORS is environment config).
   - Seeded users exist: `member` and `officer` (staff), password `password`.
   - Fixture data is present: the seeded categories and books the read-only journeys assert on (e.g. `Fiction`, `Laskar`).
   - The environment is disposable and reset per run, so the unique records tests leave behind never accumulate anywhere that matters.

   How the environment fulfills this — Postgres/Redis/MinIO, seed commands, server `.env` and secrets — is the environment's business. The suite never references any of it; it only verifies that the API URL is alive (global setup) and trusts the contract above.
5. Add stable test semantics (only where role/label is missing today):
   - `ResourceActions` icon-only buttons have no accessible name (icon + tooltip only): add `aria-label={item.label}` on shown buttons and the collapsed trigger (`aria-label="More actions"`).
   - `SearchInput` is placeholder-only: add `aria-label="Search"`.
   - Confirm dialog buttons already carry option labels (`Yes`, `Cancel`, or configured text); assert by role/name.
   - Toast assertions: Sonner container `[data-sonner-toast]` + text.
6. Auth setup:
   - `web/e2e/auth.setup.ts` signs in the seeded `member` and `officer` roles **through the sign-in form** (username `member` / `officer`, password `password`) and saves `storageState` per role under `web/e2e/.auth/`.
   - The seeded users and password come from the environment contract above; the suite holds no other server knowledge.
   - Refresh cookie is `httpOnly`, `secure`, `sameSite=strict`, path `/auth`; Chromium treats `http://localhost` as a secure context, so no HTTPS needed.
   - Access token lives in `localStorage['auth-storage']`; refresh token stays in the cookie. Do not persist refresh token in localStorage.
7. Data uniqueness:
   - Every record a test creates carries a unique prefix: `e2e-<timestamp>-<rand> <label>` for book titles, category names, member names. Member codes are auto-generated by the app (`MBR-YYYYMMDD-NNNN`), so they are unique by construction.
   - Assertions are scoped to the test's own records; a test never asserts on rows it did not create or on global counts.

### 3.3 Journeys

#### Public and catalog (no sign-in)

| ID     | Journey                 | Steps / contract                                                              |
| ------ | ----------------------- | ----------------------------------------------------------------------------- |
| PUB-01 | Home renders            | `/` shows hero, popular books, latest books, category badges from seed        |
| PUB-02 | Catalog lists books     | `/catalog` shows seeded titles, author, stock state; results count present    |
| PUB-03 | Catalog search          | type `Laskar` in search → only matching title/author/isbn rows; count updates |
| PUB-04 | Catalog category filter | choose `Fiction` → only Fiction books                                         |
| PUB-05 | Catalog pagination      | `Next` changes visible set; `Prev` returns                                    |
| PUB-06 | Book detail             | click a book card → dialog shows title, author, ISBN, category, stock; closes |
| PUB-07 | Unknown route           | `/does-not-exist` shows not-found page                                        |

#### Member: loans

Arrangement for loan-owning cases (MEM-02, MEM-03): within the same test, the officer context first creates a member linked to the seeded `member` user (Create Member dialog → User combobox → `member`), then borrows a uniquely titled book for that member (Borrow Book dialog). The test then opens a member context and asserts on `/loans`.

| ID     | Journey             | Steps / contract                                                                                             |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------ |
| MEM-01 | My loans auth guard | `/loans` unauthenticated → sign-in page; sign in as `member`/`password` via UI → redirected back to `/loans` |
| MEM-02 | My loans content    | arranged loan appears with book, borrowed, due, cost, status, returned columns                               |
| MEM-03 | My loans isolation  | only the arranged loan is listed; row count equals loans arranged for this member                            |
| MEM-04 | Empty state         | fresh member with no loans → `No loans found.`                                                               |
| MEM-05 | No officer actions  | member sees no borrow/return actions and no officer portal nav                                               |

#### Officer: books

| ID    | Journey                     | Steps / contract                                                                                                                   |
| ----- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| OB-01 | Books list                  | `/officer/library/books` shows seeded books, category, price, fine price                                                           |
| OB-02 | Create book                 | `Create book` with title, author, category, stock → row appears; stock available equals total                                      |
| OB-03 | Create validation           | empty title/author/stock or bad year/pages → inline errors; submit disabled, no request                                            |
| OB-04 | Edit book                   | edit title/author/price → table reflects change after refetch                                                                      |
| OB-05 | Update stock success        | change total to a higher value → available increases by same delta                                                                 |
| OB-06 | Update stock below borrowed | arrange: borrow one copy via Loans UI; set total to 0 → toast `Stock total cannot be lower than borrowed copies.`; value unchanged |
| OB-07 | Archive blocked             | book with active loan → Remove → toast `Book still has active loans.`; row stays                                                   |
| OB-08 | Archive and restore         | book without active loans → Remove moves to Trash; Restore returns it                                                              |
| OB-09 | Hard delete blocked         | arrange: borrow then return a copy (loan history) → Delete → toast; record stays                                                   |
| OB-10 | Hard delete allowed         | book without loans → Delete removes permanently                                                                                    |
| OB-11 | Search/filter/sort          | search by title; filter by category; trash tab; sort by title; pagination                                                          |
| OB-12 | Cover upload                | JPEG/PNG under 3 MB → cover shown in row/dialog; oversized/wrong type rejected inline (real MinIO, P2)                             |
| OB-13 | Detail dialog               | View shows read-only metadata                                                                                                      |

#### Officer: categories

| ID    | Journey               | Steps / contract                                                                     |
| ----- | --------------------- | ------------------------------------------------------------------------------------ |
| OC-01 | List and create       | create category with name/description → row appears                                  |
| OC-02 | Validation            | empty name → inline error                                                            |
| OC-03 | Edit                  | update name → row updates                                                            |
| OC-04 | Archive blocked       | arrange: create category + a book in it → Remove → toast `Category still has books.` |
| OC-05 | Archive allowed       | empty category → Trash; Restore returns it                                           |
| OC-06 | Hard delete blocked   | arrange: create category + book, archive the book → Delete → toast                   |
| OC-07 | Hard delete allowed   | empty category → removed                                                             |
| OC-08 | Search and pagination | search name, page next/prev                                                          |

#### Officer: members

| ID    | Journey               | Steps / contract                                                                 |
| ----- | --------------------- | -------------------------------------------------------------------------------- |
| OM-01 | Create member         | name (+ optional linked user) → row appears with active badge                    |
| OM-02 | Edit member           | change name/phone/active → row updates                                           |
| OM-03 | Archive/restore       | remove → Trash tab; restore → active tab                                         |
| OM-04 | Hard delete blocked   | arrange: borrow a book for the member → Delete → toast `Member still has loans.` |
| OM-05 | Hard delete allowed   | member without loans → removed                                                   |
| OM-06 | Search and pagination | search name/code, page next/prev                                                 |

> Duplicate member code (former OM-02) is not reachable from the UI — the Create Member dialog auto-generates codes. Covered by MEM unit cases; see section 8.

#### Officer: loans and reports

| ID    | Journey                    | Steps / contract                                                                                                  |
| ----- | -------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| OL-01 | Borrow flow                | Borrow Book → select member, book with stock, future due date → success toast; row appears; book stock decrements |
| OL-02 | Borrow validation          | missing member/book/due date → inline errors; due-today/past due date rejected inline (`Due date must be after today`)
| OL-03 | Inactive member excluded   | arrange: create member, toggle Active off → not offered in the Member combobox (`active:true` filter)             |
| OL-04 | Out-of-stock book excluded | arrange: create book with stock 1, borrow it → book no longer offered in the Book combobox                        |
| OL-05 | Return on time             | Return → status `Returned`; book stock available +1 (visible in Books/Stock)                                      |
| OL-06 | Double return guard        | after return, the row no longer offers a Return action                                                            |
| OL-07 | Loan tabs                  | arranged loan appears in All and Active, not in Returned; Overdue tab stays empty                                 |
| OL-08 | Reports dashboard          | `/officer` (Library Reports) summary cards, top books, category badges, trend chart render from seed              |
| OL-09 | Report date range          | changing range refetches and updates summary/trend                                                                |

> Overdue return fine (former OL-06) cannot be arranged from the UI: the Borrow dialog only accepts future due dates and the browser clock cannot fast-forward the server. Covered by LOAN-19/21/22 unit cases; see section 8.

### 3.4 Selector contract

Prefer in this order:

1. `getByRole` with accessible name (`button`, `dialog`, `alertdialog`, `row`, `tab`, `combobox`, `switch`).
2. `getByLabel` / `getByPlaceholder` for form controls.
3. `getByText` for content assertions.
4. `data-testid` only when semantic selectors are ambiguous.

Known anchors (verified against current components):

- Sign in: `getByLabel('Username or email')`, `getByLabel('Password')`, `getByRole('button', { name: 'Login' })`.
- Borrow dialog: `getByRole('dialog', { name: 'Borrow Book' })`; fields `Member`, `Book` (placeholders `Select member`, `Select book`), `Due date` (placeholder `Select due date`); submit `Borrow`.
- Member dialog: `getByRole('dialog', { name: 'Create Member' / 'Update Member' })`; fields `Name`, `User`, `Email`, `Phone`, `Address`, `Active` switch; submit `Save`.
- Books page: header `Books`, `Create book` button, category filter placeholder `Category`.
- Loans page: header `Loans`, tabs `All` / `Active` / `Overdue` / `Returned`.
- Officer routes: `/officer/library/books`, `/officer/library/categories`, `/officer/library/stock`, `/officer/library/members`, `/officer/library/loans`; reports at `/officer`.
- My loans (member): `/loans`, empty state text `No loans found.`.
- Confirm: `getByRole('alertdialog')`, action button by configured label (`Yes` by default).
- Toasts: `[data-sonner-toast]` filtered by text.

---

## 4. Data and Isolation

### Server units

- No database. Repositories are doubles.
- Fixed clock and timezone.
- Each test builds its own fixtures; no module-level mutable arrays.
- Prefer `beforeEach` per case over shared `beforeAll` state.

### Web E2E

- The backend is external (environment contract, 3.2): brought up, seeded, and torn down outside the suite, reset once per CI run, never mid-run. The suite knows only `E2E_API_URL`.
- No API cleanup scripts. Isolation comes from uniqueness: every test creates its own records with the `e2e-<workerIndex>-<timestamp>` prefix and asserts only on those rows. Member codes are app-generated and unique.
- Records persist within a run (trash accumulates); that is accepted because the environment is disposable. Never run E2E against a backend whose data anyone cares about.
- Reuse the seeded `officer`/`member` users for authentication; create per-test books/categories/members for mutations. Seeded books are read-only fixtures — never borrow seeded stock in a test; borrow only copies of books the test created.
- Authentication state is saved per role once by the setup project, not by logging in at the start of every spec. MEM-01 exercises the sign-in form deliberately.
- Tests never depend on execution order or on each other's records.
- Parallelism: safe because every mutation targets uniquely named records. If a shared-fixture case is ever added, it gets its own serialized project.

---

## 5. Commands and CI

Server:

```bash
cd server
npm test -- --runInBand
npm test -- --runInBand --coverage
```

Web:

```bash
cd web
npm run typecheck
npm run lint
npx playwright test
npx playwright test --ui
```

CI order:

```bash
cd server && npm ci && npm run build && npm test -- --runInBand --coverage
cd ../web && npm ci && npm run typecheck && npm run lint && npx playwright test
```

CI environment (before the web E2E step; owned by the CI job, not the suite): bring up disposable Postgres, Redis, MinIO; start the server on port 5001 with a test `.env` (`SEED_USERS_PASSWORD=password`) and run its seeding; export `E2E_API_URL=http://localhost:5001`. Then run the suite — its global setup self-blocks in seconds with one clear error if the URL is dead, instead of every test timing out. Upload Playwright traces/videos on failure.

---

## 6. Coverage Targets

Do not chase global 100%. Coverage is a guide, not the contract.

| Scope                    | Target                                              |
| ------------------------ | --------------------------------------------------- |
| `src/modules/library/**` | ≥ 85% branches; all business rules covered          |
| Web E2E                  | all P0 journeys green on Chromium; no flaky retries |

Current `collectCoverageFrom: ["**/*.(t|j)s"]` includes untested infrastructure. Scope the threshold to `src/modules/library/**` rather than lowering a global number.

---

## 7. Rollout Priority

| Phase | Work                                                                                                                                        | Status |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| P0    | Fill Library unit gaps: category, book boundaries, loan edges, member/report.                                                                | Done (69 cases green) |
| P1    | Playwright setup/config, aria-label fixes, UI helper module, role storage states; E2E for public catalog, member loans, officer books/loans. | Done |
| P2    | E2E for officer categories, members, reports; book cover upload against the environment's real storage.                                      | Done (cover upload verified against the running backend) |
| P3    | Optional server DB integration suite for borrow/return row locks; keep heavy mutation tests out of mocked units.                             | Open |

---

## 8. Not Planned

Web E2E deliberately excludes anything that would require breaking the pure-UI rule:

- **Starting, seeding, or inspecting the backend.** The suite never references server components (Postgres/Redis/MinIO, seed scripts, server env/secrets, internal endpoints). Its only server knowledge is `E2E_API_URL` (default `http://localhost:5001`) plus the environment-contract credentials. Environment lifecycle belongs to the developer or CI job; the suite just verifies the URL is alive and blocks the run if it is not.
- **Route-mocked failure states** (former PUB-08, API 500): needs `page.route` interception. Dropped.
- **Direct API double-return 409** (former OL-07 half): needs `page.request`. The UI-level guard (Return action hidden after return) is covered instead; the 409 itself is LOAN-13 unit.
- **Overdue return fine via E2E** (former OL-06): not arrangeable from the UI — due dates must be in the future and the server clock cannot be fast-forwarded from the browser. Covered by LOAN-19/21/22 unit cases.
- **Duplicate member code via E2E** (former OM-02): not reachable — the UI auto-generates member codes. Covered by DTO/service rules.
- Snapshot tests of UI components.
- Testing generated TypeORM query builders line by line.
- Re-testing library/framework behavior (Axios, React Router, CASL internals).
- Asserting private methods or internal call order when the observable result already proves the contract.
- Unit plans for non-Library modules: auth, identity, access-control, storage, notification.
- Server HTTP E2E in this doc; if added later, replace the stale `server/test/app.e2e-spec.ts` first.

