# Test Plan

Plan for **server unit tests** and **web end-to-end tests**.

- Server: Jest, co-located `*.spec.ts` under `server/src/`.
- Web: Playwright, `web/e2e/*.spec.ts` (tooling not installed yet).
- Target: Library module business rules and critical Library user journeys.
- Not target: generated TypeORM internals, shadcn component snapshots, CSS layout.

Test cases state an observable contract (input, action, expected status/error/result), not private method calls.

---

## 1. Current State

| Area              | Status                                                                                                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server unit tests | Implemented. 5 spec files, 69 cases, library module only.                                                                                                             |
| Server E2E config | Exists but stale: `server/test/app.e2e-spec.ts` expects `GET /` → `Hello World!`; no such route. Out of scope here.                                                   |
| Web tests         | None. No Playwright/Cypress/Vitest in `web/package.json`, no config.                                                                                                  |
| Seed data         | `superadmin`, `officer`, `member` users, roles, permissions, categories, books, notification templates. Password from `SEED_USERS_PASSWORD`. No member or loan seeds. |
| External services | Postgres, Redis, S3-compatible storage. Library unit tests replace DB and S3; E2E uses disposable services.                                                           |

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

### 3.1 Prerequisites (must be added)

1. Install Playwright:
   ```bash
   cd web
   npm i -D @playwright/test
   npx playwright install --with-deps chromium
   ```
2. Add `web/playwright.config.ts`:
   - `baseURL: 'http://localhost:5173'`
   - `trace: 'on-first-retry'`, `video: 'retain-on-failure'`, `screenshot: 'only-on-failure'`
   - `reducedMotion: 'reduce'`, `timezoneId: 'Asia/Jakarta'`, `locale: 'en-US'`
   - projects: `setup`, `public`, `member`, `officer`
   - `webServer`: start `web` and `server`; reuse locally, never in CI
3. Add stable test semantics (only where role/label is missing):
   - `ResourceActions` icon-only buttons: add `aria-label={item.label}`; collapsed trigger `aria-label="More actions"`.
   - `SearchInput`: add `aria-label="Search"` (currently placeholder-only).
   - Confirm dialog buttons already carry option labels; assert by role/name.
   - Toast assertions: use Sonner container `[data-sonner-toast]` + text.
4. Backend for E2E:
   - Preferred: disposable Postgres database + Redis DB index + MinIO, seeded with `npm run typeorm:seed:run`.
   - Alternative: `page.route('**/api/**')` mocks for UI-only/error-state cases.
   - Critical mutation journeys run against the real backend.
5. Auth setup:
   - `web/e2e/auth.setup.ts` signs in the seeded `member` and `officer` roles via the UI (or `page.request` against `/auth/sign-in`) and saves `storageState` per role.
   - Refresh cookie is `httpOnly`, `secure`, `sameSite=strict`, path `/auth`; run Chromium over `http://localhost` (treated as secure) or HTTPS.
   - Access token lives in `localStorage['auth-storage']`; refresh token stays in the cookie. Do not persist refresh token in localStorage.
6. Data setup:
   - `web/e2e/support/api.ts` wraps seed calls: sign in, create category/book/member, borrow, return.
   - Unique prefix per test: `e2e-<worker>-<timestamp>`.
   - Each mutating spec cleans up its own records in `afterEach`; never depend on execution order.
   - No sleeps. Use Playwright web-first assertions (`expect(locator).toBeVisible()`, `toHaveURL`, `toContainText`).

### 3.2 Journeys

#### Public and catalog

| ID     | Journey                 | Steps / contract                                                              |
| ------ | ----------------------- | ----------------------------------------------------------------------------- |
| PUB-01 | Home renders            | `/` shows hero, popular books, latest books, category badges from seed        |
| PUB-02 | Catalog lists books     | `/catalog` shows seeded titles, author, stock state; results count present    |
| PUB-03 | Catalog search          | type `Laskar` in search → only matching title/author/isbn rows; count updates |
| PUB-04 | Catalog category filter | choose `Fiction` → only Fiction books                                         |
| PUB-05 | Catalog pagination      | `Next` changes visible set; `Prev` returns                                    |
| PUB-06 | Book detail             | click a book card → dialog shows title, author, ISBN, category, stock; closes |
| PUB-07 | Unknown route           | `/does-not-exist` shows not-found page                                        |
| PUB-08 | Public API failure      | route mock 500 → error toast, page still usable                               |

#### Member: loans

| ID     | Journey             | Steps / contract                                                                 |
| ------ | ------------------- | -------------------------------------------------------------------------------- |
| MEM-01 | My loans auth guard | `/loans` unauthenticated → signin with redirect; after login returns to `/loans` |
| MEM-02 | My loans content    | seeded loan appears with book, borrowed, due, cost, status, returned columns     |
| MEM-03 | My loans isolation  | other member's loan is not shown                                                 |
| MEM-04 | Empty state         | no loans → `No loans found.`                                                     |
| MEM-05 | No officer actions  | member cannot see borrow/return/officer nav actions                              |

#### Officer: books

| ID    | Journey                     | Steps / contract                                                                                             |
| ----- | --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| OB-01 | Books list                  | `/officer/library/books` shows seeded books, category, price, fine price                                     |
| OB-02 | Create book                 | `Create book` with title, author, category, stock → row appears; stock available equals total                |
| OB-03 | Create validation           | empty title/author/stock or bad year/pages → inline errors; no request                                       |
| OB-04 | Edit book                   | edit title/author/price → table reflects change after refetch                                                |
| OB-05 | Update stock success        | change total to a higher value → available increases by same delta                                           |
| OB-06 | Update stock below borrowed | borrow one copy, set total to 0 → toast `Stock total cannot be lower than borrowed copies.`; value unchanged |
| OB-07 | Archive blocked             | book with active loan → Remove → toast `Book still has active loans.`; row stays                             |
| OB-08 | Archive and restore         | book without active loans → Remove moves to Trash; Restore returns it                                        |
| OB-09 | Hard delete blocked         | book with loan history → Delete → toast; record stays                                                        |
| OB-10 | Hard delete allowed         | book without loans → Delete removes permanently                                                              |
| OB-11 | Search/filter/sort          | search title; filter category; trash tab; sort by title; pagination                                          |
| OB-12 | Cover upload                | JPEG/PNG under 3 MB → cover shown; oversized/wrong type rejected (MinIO required, P2)                        |
| OB-13 | Detail dialog               | View shows read-only metadata                                                                                |

#### Officer: categories

| ID    | Journey               | Steps / contract                                                 |
| ----- | --------------------- | ---------------------------------------------------------------- |
| OC-01 | List and create       | create category with name/description → row appears              |
| OC-02 | Validation            | empty name → inline error                                        |
| OC-03 | Edit                  | update name → row updates                                        |
| OC-04 | Archive blocked       | category with books → Remove → toast `Category still has books.` |
| OC-05 | Archive allowed       | empty category → Trash; Restore returns it                       |
| OC-06 | Hard delete blocked   | category with only trashed books → Delete → toast                |
| OC-07 | Hard delete allowed   | empty category → removed                                         |
| OC-08 | Search and pagination | search name, page next/prev                                      |

#### Officer: members

| ID    | Journey               | Steps / contract                                            |
| ----- | --------------------- | ----------------------------------------------------------- |
| OM-01 | Create member         | code + name → row appears, active badge                     |
| OM-02 | Duplicate code        | same code → API error toast, form stays                     |
| OM-03 | Edit member           | change name/phone/active → row updates                      |
| OM-04 | Archive/restore       | remove → Trash tab; restore → active tab                    |
| OM-05 | Hard delete blocked   | member with loan → Delete → toast `Member still has loans.` |
| OM-06 | Hard delete allowed   | member without loans → removed                              |
| OM-07 | Search and pagination | search name/code, page next/prev                            |

#### Officer: loans and reports

| ID    | Journey                    | Steps / contract                                                                                                         |
| ----- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| OL-01 | Borrow flow                | Borrow book → select active member, book with stock, future due date → success toast; row appears; book stock decrements |
| OL-02 | Borrow validation          | missing member/book/due date → inline errors; past due date rejected                                                     |
| OL-03 | Inactive member excluded   | inactive member not offered in member combobox                                                                           |
| OL-04 | Out-of-stock book excluded | book with `stockAvailable = 0` not offered                                                                               |
| OL-05 | Return on time             | Return → status `Returned`, stock +1, fine `0`                                                                           |
| OL-06 | Return overdue             | overdue seeded loan → fine = days × finePrice, status `Returned`                                                         |
| OL-07 | Double return guard        | returned row hides Return action; direct API second return returns 409                                                   |
| OL-08 | Loan tabs                  | All/Active/Overdue/Returned filter rows consistently                                                                     |
| OL-09 | Reports dashboard          | summary cards, top books, category badges, trend chart render from seed                                                  |
| OL-10 | Report date range          | changing range refetches and updates summary/trend                                                                       |

### 3.3 Selector contract

Prefer in this order:

1. `getByRole` with accessible name (`button`, `dialog`, `row`, `tab`, `combobox`).
2. `getByLabel` / `getByPlaceholder` for form controls.
3. `getByText` for content assertions.
4. `data-testid` only when semantic selectors are ambiguous.

Known anchors:

- Sign in: `getByLabel('Username or email')`, `getByLabel('Password')`, `getByRole('button', { name: 'Login' })`.
- Borrow dialog: `getByRole('dialog', { name: 'Borrow Book' })`, fields `Member`, `Book`, `Due date`, submit `Borrow`.
- Officer nav: links `Books`, `Categories`, `Stock`, `Members`, `Loans`.
- Confirm: `getByRole('alertdialog')`, action button by configured label.
- Toasts: `[data-sonner-toast]` filtered by text.

---

## 4. Data and Isolation

### Server units

- No database. Repositories are doubles.
- Fixed clock and timezone.
- Each test builds its own fixtures; no module-level mutable arrays.
- Prefer `beforeEach` per case over shared `beforeAll` state.

### Web E2E

- One disposable database per CI run; one schema or DB per worker if parallel mutation is needed.
- `web/e2e/support/api.ts` owns setup/cleanup. UI is used for the journey under test, not for arranging unrelated data.
- Reuse seeded `officer`/`member` for read-only journeys; create per-test records for mutations.
- Authentication state saved per role by the setup project, not by logging in at the start of every spec.
- Cleanup must tolerate already-deleted records (idempotent deletes).
- Never share a mutable record between parallel tests.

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

CI services: Postgres, Redis, MinIO. Start server with a test `.env`; serve web via `vite preview` or the dev server. Upload Playwright traces/videos on failure.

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

| Phase | Work                                                                                                                       |
| ----- | -------------------------------------------------------------------------------------------------------------------------- |
| P0    | Fill Library unit gaps: category, book boundaries, loan edges, member/report.                                              |
| P1    | Add Playwright setup/config, selector fixes, auth fixtures, and E2E for public catalog, member loans, officer books/loans. |
| P2    | E2E for officer categories, members, and reports; book cover upload with MinIO.                                            |
| P3    | Optional server DB integration suite for borrow/return row locks; keep heavy mutation tests out of mocked units.           |

---

## 8. Not Planned

- Snapshot tests of UI components.
- Testing generated TypeORM query builders line by line.
- Re-testing library/framework behavior (Axios, React Router, CASL internals).
- Asserting private methods or internal call order when the observable result already proves the contract.
- Unit plans for non-Library modules: auth, identity, access-control, storage, notification.
- Server HTTP E2E in this doc; if added later, replace the stale `server/test/app.e2e-spec.ts` first.

