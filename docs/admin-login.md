# Admin login (web)

Read this before working on the web side of admin login: the login page, the session cookie, the check on admin pages, actions and routes, sign-out, and the return to the page the admin asked for. It records what the code can't tell you: progress, intent and why.

It relates to:
- [auth.md](auth.md), the API side: sessions, tokens, the login limit and the guard;
- [web.md](web.md), on the admin routes, the cookie name and the rule that only the Next server calls the API;
- [style-guide.md](style-guide.md), for the page's words and look.

Run it with `/plan-create-implementation admin-login`, a skill that splits one milestone into commits. Then run `/next-commit admin-login`, a skill that builds one commit.

A few naming notes:
- The owner and the admin are the same person, the shop owner.
- "Step N" and "milestone N" name the same thing.

Keep this file current **in the same commit as the work**: tick the step, and mark the next one **Next**.

## Status

Each milestone delivers one outcome. `/plan-create-implementation` splits a milestone into commit lines when it becomes the next one. Auth is a high-risk area ([project.md](../.claude/skills/_shared/project.md)), so each milestone's plan has a failure table ([architecture-checklist.md](../.claude/skills/plan-create-implementation/architecture-checklist.md) *Failure paths*: each way a step can be abused or fail, what the system does, and the test that pins it), and every commit gets `/security-review`.

- [x] **1. The admin signs in.** The admin opens the login page, enters email and password, and lands on the new-course page. A wrong password or a lockout shows the API's message.
  - [x] **1a.** The Next server can sign the admin in: it sends the email and password to the API, keeps the token in the login cookie, and sends the admin to New course. Nothing calls it yet; 1b's form will.
  - [x] **1b.** The admin can open `/admin/login`, sign in and land on New course. A refusal shows the API's message on the page.
  - [x] **1c.** A browser test signs in through the form and finds the protected login cookie, and the docs stop saying the web has no login.
- [ ] **2. Every admin page needs a sign-in.** Admin pages, actions and the image route send the admin's login to the API. A signed-out or expired admin lands on the login page.
  - [ ] **2a.** The login page says "The server had a problem" when the API answers an error without giving a reason. It keeps "Can't reach the server" for a network failure or timeout. **Next**
    - *Behaviours*:
      - an error with no problem body (a 500 with an empty body) shows "The server had a problem" / "It answered without saying what went wrong. Type your password again and try in a moment."
      - a network error or timeout still shows "Can't reach the server" / "Type your password again and try in a moment."
      - both keep the email, empty the password and log the error (the test captures `console.error`)
      - other `toResult` callers still throw, with the status and path in the message
    - *New shared pieces*: an error class that `toResult` throws for an answer with no problem body, so a caller can tell it apart from a network error
    - *Files*:
      - [to-result.ts](../web/src/lib/api/to-result.ts)
      - [sign-in.action.ts](../web/src/features/admin-auth/sign-in/sign-in.action.ts)
      - [create-admin-session.ts](../web/src/mocks/handlers/admin-auth/create-admin-session.ts) (new scenario `noProblemBody`)
      - this doc's state table (a row for the new words)
    - *Settled*: the decision row on the "server had a problem" words
    - *Done when*: `yarn --cwd web check:changed` passes, and the `noProblemBody` scenario in `dev:mock` shows the new words
  - [ ] **2b.** The admin browser specs start with a login cookie, so they keep passing once pages check the sign-in. *(mechanical)*
    - *Behaviours*: none in the app. Each spec that opens an admin page has the cookie before its first visit.
    - *New shared pieces*: a browser-test helper that sets the cookie (`Secure`, `httpOnly`, `Lax`) on the test's browser
    - *Files*:
      - a new helper in `web/tests/browser/admin-auth/` (well under the folder limit)
      - the admin specs that open an admin page: `course-view`, `create-course`, `create-then-publish`, `edit-course`, `field-border-contrast`, `admin-header`, `controls`, `description-look` and `students-page` (one import or one call each)
    - *Done when*: the browser suite passes with the same test count
  - [ ] **2c.** The Students page needs a sign-in. It sends the admin's token, and a signed-out or expired admin lands on the login page.
    - *Behaviours*:
      - no cookie, or an empty one → redirect to `/admin/login?next=%2Fadmin%2Fstudents`, with no API request
      - with a cookie, the list request carries `Authorization: Bearer <token>`
      - API 401 `UNAUTHORIZED` → the same redirect
      - another problem still shows in the page's alert; an answer with no problem body still throws
      - the rendered page contains no token text
    - *New shared pieces*:
      - `readSignedInAdmin(pageAddress?)`: the signed-in admin, or undefined. Pages and actions use it through the check; the image route uses it directly
      - `requireAdminSession(pageAddress?)`, built on it, which redirects when there is no cookie. Every page and action calls it
      - `toAdminResult(answer, signedInAdmin)`: `toResult` plus the 401 redirect. Every admin wrapper uses it except the image wrapper
      - a unit-test helper that gives `cookies()` a login cookie or none
      - a mock `unauthorizedResponse()`, plus an `unauthorized` scenario on `listCustomersAsAdmin`
    - *Files*:
      - [admin-session-cookie.ts](../web/src/features/admin-auth/session-cookie/admin-session-cookie.ts) (reads the token)
      - a new `web/src/features/admin-auth/sign-in-check/` folder, holding the check and `toAdminResult`, with tests
      - [admin-students.api.ts](../web/src/features/admin-students/api/admin-students.api.ts) (the list call only)
      - `web/src/app/admin/(signed-in)/students/page.tsx`
      - mocks: a new `handlers/admin-auth/unauthorized-response.ts`, and [list-customers-as-admin.ts](../web/src/mocks/handlers/admin-students/list-customers-as-admin.ts)
      - a test helper in [src/test/](../web/src/test/) (still under the folder limit)
      - a new browser spec `web/tests/browser/admin-auth/sign-in-check.spec.ts`: Students with no cookie lands on login
    - *Needs*: 2b
    - *Settled*: the decision rows on the sign-in check
    - *Done when*: the tests pass, and in a fresh `dev:mock` profile `/admin/students` shows the login page
  - [ ] **2d.** New course, the course view and the edit page need a sign-in, and the course image answers 401 to a signed-out request.
    - *Behaviours*:
      - no cookie redirects with the page's address as `next`: `/admin/courses/new`, `/admin/courses/<id>` or `/admin/courses/<id>/edit`
        - edit drops `?saved=draft`, so a return never shows "Saved as a draft" again
      - with a cookie, New course renders with no API request
      - with a cookie, the course read sends the token; a 401 redirects; an unknown course still shows 404
      - image route: no cookie → an empty 401 with no API request
      - image route: API `UNAUTHORIZED` → 401, not 502; its other answers are unchanged
    - *New shared pieces*: none
    - *Files*:
      - `web/src/app/admin/(signed-in)/courses/new/page.tsx`
      - `web/src/app/admin/(signed-in)/courses/[courseId]/page.tsx`
      - `web/src/app/admin/(signed-in)/courses/[courseId]/edit/page.tsx`
      - [get-admin-course-or-not-found.ts](../web/src/features/admin-courses/api/get-admin-course-or-not-found.ts)
      - [admin-courses.api.ts](../web/src/features/admin-courses/api/admin-courses.api.ts) (the get and image calls)
      - `web/src/app/admin/(signed-in)/courses/[courseId]/image/route.ts`
    - *Needs*: 2c
    - *Settled*: the decision rows on the sign-in check and the image route
    - *Done when*: the tests pass, and `dev:mock` with no cookie shows the login page for each of the three pages
  - [ ] **2e.** Unsubscribe, Resubscribe and Un-enroll need a sign-in. A signed-out or expired admin lands on the login page and never sees the "couldn't reach" words.
    - *Behaviours*:
      - no cookie → redirect to `/admin/login` before the id check, with no API request
      - each call sends the token; API 401 → redirect to `/admin/login`, and the cookie stays
      - the action-run hook recognises Next's redirect and shows no fixed words, while the router navigates
      - other refusals and throws behave as today; checkout doesn't use this hook
    - *New shared pieces*: `isNextNavigationThrow(error)`, built on [`unstable_rethrow`](../web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/unstable_rethrow.md). The 2e and 2f hooks use it
    - *Files*:
      - [bulk-email-subscription.action.ts](../web/src/features/admin-students/subscription/bulk-email-subscription.action.ts)
      - [unenroll-student.action.ts](../web/src/features/admin-courses/course-view/students/unenroll/unenroll-student.action.ts)
      - [admin-students.api.ts](../web/src/features/admin-students/api/admin-students.api.ts) and [admin-courses.api.ts](../web/src/features/admin-courses/api/admin-courses.api.ts) (the three calls)
      - [use-server-action-run.ts](../web/src/lib/actions/use-server-action-run.ts), plus the new helper in `web/src/lib/actions/` (still under the folder limit)
      - mock: an `unauthorized` scenario on unsubscribe
      - a browser test in `sign-in-check.spec.ts`: press Unsubscribe → login page
    - *Needs*: 2c
    - *Settled*: the decision rows on the sign-in check and on a 401 inside an action
    - *Done when*: the tests pass, and the browser test shows the login page with no "couldn't reach" words
  - [ ] **2f.** Saving a new or edited course and uploading its image need a sign-in, and a 401 lands on the login page.
    - *Behaviours*:
      - create, retry-draft, save-edited and upload follow 2e's rules, with the check before the form schema
      - the save-steps hook recognises the redirect and shows no thrown-step words
    - *New shared pieces*: none
    - *Files*:
      - [create-course.action.ts](../web/src/features/admin-courses/save-course/create/create-course.action.ts)
      - [retry-draft-save.action.ts](../web/src/features/admin-courses/save-course/create/retry-draft-save.action.ts)
      - [save-edited-details.action.ts](../web/src/features/admin-courses/save-course/edit/save-edited-details.action.ts)
      - [upload-course-image.action.ts](../web/src/features/admin-courses/save-course/upload-image/upload-course-image.action.ts)
      - [admin-courses.api.ts](../web/src/features/admin-courses/api/admin-courses.api.ts) (the create, update and upload calls)
      - [use-save-steps.ts](../web/src/features/admin-courses/course-form/hooks/use-save-steps.ts)
    - *Needs*: 2e
    - *Settled*: the decision rows on the sign-in check and on a 401 inside an action
    - *Done when*: the tests pass, and each action called with no cookie redirects to login
  - [ ] **2g.** A test proves that every admin page, action and route checks the sign-in, and the docs stop saying admin calls carry no token.
    - *Behaviours*:
      - it finds each `page.tsx` and `route.ts` under `app/admin/(signed-in)`, and each `*.action.ts` under `features/admin-*` (with `import.meta.glob`)
      - it calls each export with no cookie and junk arguments: pages and actions redirect to login, the route answers 401, and MSW sees no request
      - the sign-in action sits on an exempt list; the test fails when an exempt entry no longer exists or a known entry goes missing
    - *New shared pieces*: none
    - *Files*:
      - a new test in `sign-in-check/`
      - [course-edit.md](course-edit.md), [course-creation.md](course-creation.md) and [admin-students-view.md](admin-students-view.md) (the "until the web login lands" notes)
      - [ARCHITECTURE.md](../ARCHITECTURE.md) *Admin login*
      - this doc's ticks and *Retro*
    - *Needs*: 2f
    - *Settled*: the decision row on the coverage test
    - *Done when*: the whole suite passes, and the *Done when* journey of step 2 walks in `dev:mock`
- [ ] **3. The admin signs out.** Sign out in the admin nav ends the login on every server and returns the admin to the login page.
- [ ] **4. The admin returns to the page they came from.** After signing in from a redirect, the admin lands on the page they asked for, never on another site.

## Terms

- **Token:** the random string the API returns at sign-in (`createAdminSession` in [openapi-v1.yaml](../api/openapi/openapi-v1.yaml)). The web keeps it in the `__Host-admin_session` cookie and sends it as `Authorization: Bearer <token>` on each admin call.
- **Sign-in check:** `requireAdminSession()`, which [web.md](web.md)'s principles name and milestone 2 writes. It sends an admin with no cookie to the login page.
- **Signed-in admin:** what the sign-in check returns: the token from the cookie and the page's own address. Wrappers take it as their first argument.
- **Navigation throw:** the error Next throws for `redirect()` or `notFound()`. Next catches it to change the page, so code that catches every throw must let it pass.
- **Exempt list:** the entries the coverage test deliberately skips.
- **`next` address:** the page the admin asked for, carried in the login page's address (`/admin/login?next=/admin/students`) so that sign-in can return there.
- **Open redirect:** a sign-in page that follows any `next` address, so another site can send people to sign in here and then bounce them on to itself.
- **Twin code:** existing code that the new code must match or share, such as a sibling wrapper.
- **Journey:** one sentence of something the admin does from start to finish. *Walking* a journey means clicking through it in `dev:mock`.
- **Re-measure:** a command that recounts a fact which changes as the code grows. The doc gives commands instead of typed counts.
- **Must-have / nice-to-have:** a must-have is behaviour the owner requires from this area; a nice-to-have is one the owner accepted but that can be dropped without breaking the rest.
- **The split:** dividing a milestone into commits, done by `/plan-create-implementation`. A question *blocks the split* when its answer changes which commits exist; otherwise it *can wait*.
- **Wordmark:** the site name at the left of the header, `SITE_NAME` in [site-name.ts](../web/src/lib/site-config/site-name.ts).
- **Scenario:** the name of the canned answer an MSW mock serves; see *Mocks and commands*.

## Journeys

1. The admin signs in and lands on the new-course page. Works after milestone 1.
2. The admin's login has expired. They open Students, get sent to the login page, sign in, and land back on Students. The redirect works after milestone 2, the return after milestone 4.
3. The admin types a wrong password and sees the API's message. After too many tries, they see the lockout message. Works after milestone 1.

The finished flow, at phone width. Milestone 1 decides the login page's header and words.

```
/admin/login                          any signed-in admin page
┌──────────────────────────────┐      ┌──────────────────────────────┐
│ Embodying Emptiness · Admin  │      │ Embodying Emptiness · Admin ☰│
├──────────────────────────────┤      │  ┌ sheet ────────────────┐   │
│ <heading, milestone 1>       │      │  │ New course            │   │
│                              │      │  │ Students              │   │
│ Email                        │      │  │ Sign out              │   │
│ [__________________________] │      │  └───────────────────────┘   │
│ Password                     │      ├──────────────────────────────┤
│ [__________________________] │      │ <the page>                   │
│ ┌ API's title + detail ────┐ │      └──────────────────────────────┘
│ └──────────────────────────┘ │
│ [ <button, milestone 1> ]    │
└──────────────────────────────┘
```

The login page has no empty state, since a form is never empty. Its other states:

| State | Built in |
|---|---|
| The form, before a try | 1 |
| The API's message after a wrong password (401) | 1 |
| The API's message after a lockout (429) | 1 |
| The API's message after a bad input (400) | 1 |
| Fixed words when the API can't be reached | 1 |
| Signed out, sent here from an admin page | 2 |
| Back on the asked-for page after signing in | 4 |

## Mocks and commands

- `yarn dev:mock` serves the web app with MSW mocks instead of the API. Run it from the repo root:

`yarn --cwd web dev:mock`

- To pick a scenario, set `const scenario` in [server.ts](../web/src/mocks/server.ts). An endpoint without that scenario serves `success`.
- The mocks ignore the `Authorization` header. Unit tests check that each admin call sends it.
- Browser tests set the cookie directly, and one browser test signs in through the form.
- New handler files, named after their operationIds:
  - `web/src/mocks/handlers/admin-auth/create-admin-session.ts` (milestone 1): `success`, `invalidCredentials`, `tooManyAttempts`, `validationFailed`, `unreachable`;
  - `web/src/mocks/handlers/admin-auth/delete-current-admin-session.ts` (milestone 3): `success`, `unauthorized`;
  - an `unauthorized` scenario for `listCustomersAsAdmin` and one admin action's handler (milestone 2).
- To check a commit:

`yarn --cwd web check:changed`

- To run the browser tests:

`yarn --cwd web test:browser`

## Principles

- **The API decides who is signed in.** The web reads the cookie only for two jobs: to send the token, and to send an admin with no cookie to the login page. A 401 from the API also sends the admin to the login page.
- **Browser scripts can never read the token.** It lives in an `httpOnly` cookie, and only server code reads it.
- **Every admin page, action and route handler checks the sign-in** ([web.md](web.md)'s principles), including pages that fetch nothing.
- **The page shows the API's error words as written.** A 400 shows its title and detail, with no field errors, since the form has two fields.
- **Phone first.** The form fits a phone width before desktop.
- **The API checks the input.** The form sends the email and password as typed, with no check in the browser first.

## Decisions

| Decision | Why | Rejected |
|---|---|---|
| After signing in, the admin lands on the new-course page until an admin course list exists | There is no admin course list yet, and New course is the first link in the admin nav (revisit after use) | The Students page (a list, but not the course home); building the course list in this area (the owner put it out of scope) |
| Each admin page passes its own address to the sign-in check, and a redirect to login carries it as `next` | Next 16 server code can't read the current address. An expired login still sends its cookie, so the page that gets the API's 401 must know its own address anyway | A `proxy.ts` copying the address into a header (reverses web.md's "No `proxy.ts`" row, needs about 15 lines in a new file that runs before every admin request, and still needs the page's check); the `Referer` header (it names the page before, not the one asked for) |
| Login follows `next` only when it is a path under `/admin/` other than the login page; anything else lands on New course | Blocks an open redirect, a link that signs you in here and then bounces you on to another site | Any same-site path (the shop pages need no login); no `next` at all (loses journey 2) |
| Mocks ignore the `Authorization` header. Unit tests check that each admin call sends it, browser tests set the cookie directly, and one browser test signs in through the form | Keeps the admin specs as fast as today while the security cases stay tested where they're cheap | Every browser spec signing in through the form (slower, and the owner turned down the overhead); MSW handlers that refuse a missing token (every unit and browser test has to set one) |
| The login form posts through `useActionState`, and the action sets the cookie, then calls `redirect()` outside its `try` | `useServerActionRun` catches every throw, and `redirect()` works by throwing ([redirect.md](../web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/redirect.md)). A form action lets Next follow it, as the enroll form does for Stripe | `useServerActionRun` plus `router.push` after a success (needs scripts and a second round trip; low) |
| The login page shows the admin wordmark with no links (revisit after use) | Every admin link needs a sign-in. "· Admin" tells the owner where they are | The admin nav (its links bounce back to login; none); the public header (shop links; low) |
| After a refused try the email stays and the password empties | Retyping the email is friction. Keeping the password would send it back to the browser | Keep both (password in page state; low); keep neither (more typing; none) |
| The login form builds its fields and button from shadcn's `Field`, `Input` and `Button` | Login has no field messages, hints or retry words, so the checkout's pieces would bring unused props and checkout names | Moving `CheckoutTextField` and `SendButton` to `components/form/` with generic props (a refactor commit, and that folder is at 10 files; medium) |
| `requireAdminSession(pageAddress?)` returns the signed-in admin (token and page address). Every admin wrapper takes it first and, through `toAdminResult`, redirects to login on `UNAUTHORIZED` | TypeScript refuses an admin call that skipped the check, and the 401 redirect knows the page's address from one place | Each wrapper reads the cookie itself (a skipped check compiles, and every call site repeats the redirect; low) |
| A 401 inside an action redirects to `/admin/login` and keeps the cookie | Milestone 3 builds the delete with matching options. The next sign-in replaces a stale cookie, and the login page never redirects on a cookie, so nothing loops | Deleting it now (builds milestone 3's helper early; low) |
| The image route answers 401 when there is no cookie or the API answers `UNAUTHORIZED` | The browser loads it as an image, so a redirect would fetch the login page's HTML as a picture | Redirect (same broken image, plus a login page render; none) |
| An API error with no problem body shows "The server had a problem. It answered without saying what went wrong…" on the login page, apart from "Can't reach the server" (revisit after use) | The owner can tell an API bug from a network outage | One message for both (today's; none) |
| The coverage test imports every admin page, route and action by glob and calls each with no cookie; the sign-in action sits on an exempt list | The list can't drift, and it proves the check runs before validation, like the API's `route-protection.spec.ts` | Searching the source text for `requireAdminSession(` (passes when the call sits after validation; low) |

## Step 1. The admin signs in

- Why here: the other milestones all need the cookie this one sets. Milestone 2 redirects to this page, and milestone 3 deletes this cookie.
- Needs: none.
- Builds on:
  - [auth.md](auth.md) *Follow-ups*: the cookie options, and the rule that the login page never redirects just because a cookie exists;
  - [web.md](web.md) rows: the admin routes `app/admin/login`, the `__Host-admin_session` cookie, only Next calls the API, and a feature folder appears when its code lands (`admin-auth/`);
  - `createAdminSession` in [openapi-v1.yaml](../api/openapi/openapi-v1.yaml);
  - the form pieces: [problem-alert.tsx](../web/src/components/problem-alert.tsx) and shadcn's `Field`, `Input` and `Button` in [components/ui/](../web/src/components/ui/);
  - the mocks: [problem-response.ts](../web/src/mocks/problem-response.ts) and the scenario map in [server.ts](../web/src/mocks/server.ts).
- Twin code: the checkout's [start-checkout.api.ts](../web/src/features/checkout/start-checkout/start-checkout.api.ts) and [start-checkout.action.ts](../web/src/features/checkout/start-checkout/start-checkout.action.ts) (a wrapper, and an action that catches throws and redirects outside its `try`), the form in [enroll-form.tsx](../web/src/features/checkout/enroll-button/enroll-form.tsx) (`useActionState`, values kept from the returned state), and a mock handler file named after its operationId, like [start-checkout.ts](../web/src/mocks/handlers/checkout/start-checkout.ts).
- Libraries: none new. Auth.js (next-auth) and iron-session would each manage sessions in the web app, but the API already owns sessions. The web only stores an opaque token, using Next's `cookies()` and openapi-fetch's per-request headers, which this repo already uses.
- Size: 3 commits, all in `web/` (1a to 1c in *Status*):
  - the server side: the sign-in call, its mock handlers, the cookie and the action;
  - the page, the form and the header with no links;
  - the browser test through the form, and the leftover docs.
- Risk: a `__Host-` cookie on `http://localhost` in `dev:mock`. web.md says Chromium accepts it; the Firefox walk in *Done when* checks Firefox.
- Test data: the new file `web/src/mocks/handlers/admin-auth/create-admin-session.ts`, created in the first commit. Its scenarios:
  - `success`, which returns a token and an end time 7 days after the request. A fixed date would pass, and then the browser would drop the cookie;
  - `invalidCredentials`, a 401;
  - `tooManyAttempts`, a 429 with `Retry-After: 900`;
  - `validationFailed`, a 400;
  - `unreachable`, a network error through `HttpResponse.error()`, as in [get-checkout-status.ts](../web/src/mocks/handlers/checkout/get-checkout-status.ts).
- Done when:
  - unit tests check the cookie's options: `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, and a `Max-Age` taken from `absoluteExpiresAt`;
  - unit tests check that the action never returns the token to the browser, that each refusal shows the API's title and detail (a 400 too, with no field errors), and that `unreachable` shows the fixed words;
  - one browser test signs in through the form, lands on `/admin/courses/new`, and finds the cookie set;
  - journey in `dev:mock`:
    - open `/admin/login`, type any email and password, and press the button, which shows the New course page;
    - set `scenario` to `invalidCredentials` and try again, which shows the API's message on the login page;
    - set it to `tooManyAttempts`, which shows the lockout message;
    - walk the first step again in Firefox, which shows the New course page with the cookie set.
- *Retro*:
  - Planned 3 commits in the overview and the plan; shipped 3 (1a to 1c).
  - The owner's changes after using the page: not yet recorded.
  - Rule friction: none recorded.

## Step 2. Every admin page needs a sign-in

- Sketch: the screens stay the same. A signed-out admin who opens any admin page sees milestone 1's login page. The login page gains one state, built in 2a:
  ```
  /admin/login
  ┌ The server had a problem ─────────────────┐
  │ It answered without saying what went      │
  │ wrong. Type your password again and try   │
  │ in a moment.                              │
  └───────────────────────────────────────────┘
  Email    [owner@example.com ]   (kept)
  Password [                  ]   (emptied)
  ```
- Why here: it needs milestone 1's login page as its redirect target. Milestones 3 and 4 build on the call that adds the token.
- Needs: 1.
- Builds on:
  - [auth.md](auth.md) *Follow-ups*: the token goes in `Authorization` on each call, never through shared module state, and a 401 while a page renders only redirects;
  - [web.md](web.md) rows: every admin read and action calls `requireAdminSession()`, and there is no `proxy.ts`;
  - the wrappers in [admin-courses.api.ts](../web/src/features/admin-courses/api/admin-courses.api.ts) and [admin-students.api.ts](../web/src/features/admin-students/api/admin-students.api.ts), the admin actions, the admin pages and the image route;
  - the API's [route-protection.spec.ts](../api/src/test/e2e/auth/route-protection.spec.ts), which the coverage test in 2g models;
  - `UNAUTHORIZED` in [openapi-v1.yaml](../api/openapi/openapi-v1.yaml): the problem code for a missing, expired or unknown token.
- Size: 7 commits, all in `web/` (2a to 2g in *Status*), against the overview's 4 to 5:
  - the owner added the login-words commit (2a);
  - every wrapper's signature changes, so pages and actions split into groups under the 6-file cap.
- Risk: Next navigates and then rejects a called action's promise when the action redirects. This is read from Next's source, not run. The unit test and the browser test in 2e show it.
- Test data:
  - an `unauthorized` (401) scenario for `listCustomersAsAdmin` (2c) and for unsubscribe (2e), both built on one `unauthorizedResponse()`;
  - a `noProblemBody` scenario for `createAdminSession` (2a);
  - the other handlers stay as they are, since mocks ignore the token.
- Done when:
  - unit tests check each kind of admin call: a wrapper sends `Authorization: Bearer <token>`, a check with no cookie redirects without calling the API, and a 401 redirects;
  - the coverage test lists every admin page, action and route;
  - every admin browser spec passes with the cookie helper;
  - one browser test opens Students with no cookie and lands on the login page;
  - journey in `dev:mock`:
    - in a fresh browser profile, open `/admin/students`, which shows the login page;
    - sign in, which shows the New course page;
    - open Students, which shows the list.

### Design notes *(temporary)*

- Boundaries: the check, `toAdminResult` and the cookie read live in `features/admin-auth/`. The wrappers import them, and `lib/api/` stays free of login code.
- Token safety:
  - the signed-in admin stays in server code, and no client component prop receives it (pinned by the 2c page test);
  - actions read the cookie themselves, and never take a token from the browser.
- Pages redirect from `toAdminResult`, the way `getAdminCourseOrNotFound` calls `notFound()`. No server-side `try` wraps an admin wrapper.
- Client hooks:
  - Next 16 navigates, then rejects the called action's promise with the redirect ([server-action-reducer.js](../web/node_modules/next/dist/client/components/router-reducer/reducers/server-action-reducer.js));
  - `use-save-steps` runs from `handleSubmit`, outside a transition, so rethrowing there would become an unhandled rejection;
  - both hooks therefore stop quietly on a Next navigation throw.
- Edge cases:
  - `cookies()` makes New course render per request;
  - an empty cookie value counts as no cookie.

### Failure table *(temporary)*

| Actor | Abuse or failure | What the system does | Test that pins it |
|---|---|---|---|
| Visitor | opens an admin page with no cookie | redirects to login, no API call | 2c, 2d unit; 2c browser |
| Admin | expired or revoked token | API 401 → login with `next` | 2c, 2d unit |
| Attacker | calls an action directly with no cookie | redirects before validation or any API call | 2e, 2f unit; 2g |
| Admin | token expires mid-action | 401 → login, cookie kept, no "threw" words | 2e browser; 2e, 2f unit |
| Visitor | requests an image with no cookie | 401, no API call | 2d unit |
| Admin | wrong password (401 `INVALID_CREDENTIALS`) | shows the API's words, no redirect (sign-in keeps `toResult`) | existing sign-in tests |
| Page | passes the token to the browser | prevented: the token is never in a client prop | 2c page test |
| API | down or slow | as today: admin pages throw, login shows fixed words | existing; 2a |

### Flow *(temporary)*

```
Admin opens an admin page
├── requireAdminSession(own address)                     2c (other pages 2d)
│   ├── no cookie or empty → /admin/login?next=…, no API request   2c
│   └── signed-in admin (token + address)
│       ├── New course: renders, no API request          2d
│       └── wrapper sends Bearer token                   2c / 2d
│           ├── 2xx → page                               existing
│           ├── 401 UNAUTHORIZED → /admin/login?next=…   2c (toAdminResult)
│           └── other problem / no answer → as today     existing
Browser loads a course image
├── readSignedInAdmin: none → 401, no API request        2d
└── token sent: UNAUTHORIZED → 401; image/404/502 as today   2d
Admin presses an action button
├── requireAdminSession() first: none → /admin/login     2e / 2f
└── token sent: 401 → /admin/login, cookie kept          2e / 2f
    └── client hook shows no "threw" words; router navigates   2e / 2f
Admin presses Sign in
├── problem body → API's words                           existing
├── error, no problem body → "The server had a problem"  2a
└── network/timeout → "Can't reach the server"           existing
```

## Step 3. The admin signs out

- Sketch:
  ```
  desktop: Embodying Emptiness · Admin    New course   Students   [Sign out]
  phone:   the sheet lists New course, Students, Sign out
  ```
- Why here: it needs milestone 1's cookie options and milestone 2's call that adds the token. It's a must-have, so it comes before the nice-to-have.
- Needs: 1, 2.
- Size: 2 to 3 commits:
  - the sign-out call, its mock handlers and the action;
  - the button in the nav and the phone sheet, with a browser test.
  - Twins: [admin-header.tsx](../web/src/features/site-layout/header/admin-header.tsx) and [phone-menu.tsx](../web/src/features/site-layout/header/phone-menu.tsx).
- Risk: deleting by name alone drops `Secure`, and browsers then ignore it for a `__Host-` name ([auth.md](auth.md)). Sign-out has to delete the cookie with the same options it was set with.
- Test data: a new `web/src/mocks/handlers/admin-auth/delete-current-admin-session.ts`, with `success` (204) and `unauthorized` (401). A 401 still deletes the cookie and goes to login.
- Done when:
  - a unit test checks that the cookie is deleted with the same options;
  - a browser test presses Sign out, lands on the login page, and finds the cookie gone;
  - journey in `dev:mock`:
    - sign in, then press Sign out, which shows the login page;
    - open `/admin/students`, which shows the login page.

## Step 4. The admin returns to the page they came from

- Sketch: the screens stay the same. After signing in from a redirect, the admin lands on the page they asked for.
- Why here: it's the one nice-to-have, so the map still holds if it's dropped. It needs milestone 2's redirects.
- Needs: 2.
- Size: 2 commits, both on the login side, because milestone 2 already sends the address:
  - the check that accepts or refuses a `next` address, with its open-redirect cases;
  - the login page passes `next` through the form, the action follows it, and a browser test covers journey 2.
- Risk: an open redirect. Only `/admin/` addresses pass the check.
- Test data: milestone 2's `unauthorized` scenario.
- Done when:
  - unit tests check the `next` address: one starting with `/admin/` passes; `//evil.example`, `https://…`, `/admin/login` itself and `/\evil` fall back to New course;
  - journey in `dev:mock`:
    - sign out, then open `/admin/students`, which shows the login page;
    - sign in, which shows the Students page.

## Docs to update as milestones ship

Other docs still describe the web without a login. Each milestone updates these in its own commits:

- Milestone 2:
  - the "until the web login lands" notes in [course-edit.md](course-edit.md), [course-creation.md](course-creation.md) and [admin-students-view.md](admin-students-view.md);
  - [ARCHITECTURE.md](../ARCHITECTURE.md)'s *Admin login* section gains the cookie and the redirect.
- Milestone 3: [style-guide.md](style-guide.md) section 9 gains Sign out, and the [web.md](web.md) row on admin routes no longer says logout is still to come.
- Milestone 4: the [README.md](../README.md) *Status* moves the login form to built, and [courses.md](courses.md)'s web admin line drops "no login form".

## Open questions

Each sits with the milestone that answers it; none blocks the split.

- 4, can wait: whether an action's 401 takes `next` from the request's `Referer`, which names the page for a same-site action.

## Out of scope

- The admin course list page. It's an entry in [future-milestones.md](future-milestones.md), to build right after this area. Once it exists, sign-in lands there.
- "Log out everywhere" and password change through the API ([auth.md](auth.md) follow-ups).
- Re-hashing passwords on login.
- A Students link in the public header for a signed-in admin.
