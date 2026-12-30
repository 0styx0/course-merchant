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
- [x] **2. Every admin page needs a sign-in.** Admin pages, actions and the image route send the admin's login to the API. A signed-out or expired admin lands on the login page.
  - [x] **2a.** The login page says "The server had a problem" when the API answers an error without giving a reason, and keeps "Can't reach the server" for a network failure or timeout.
  - [x] **2b.** The admin browser specs start with a login cookie, so they keep passing once pages check the sign-in.
  - [x] **2c.** The Students page needs a sign-in. It sends the admin's token, and a signed-out or expired admin lands on the login page.
  - [x] **2d.** New course, the course view and the edit page need a sign-in, and the course image answers 401 to a signed-out request.
  - [x] **2e.** Unsubscribe, Resubscribe and Un-enroll need a sign-in. A signed-out or expired admin lands on the login page and never sees the "couldn't reach" words.
  - [x] **2f.** Saving a new or edited course and uploading its image need a sign-in. A signed-out or expired admin lands on the login page and sees no error words.
  - [x] **2g.** A test proves that every admin page, action and route checks the sign-in, and the docs stop saying admin calls carry no token.
- [ ] **3. The admin signs out.** Sign out in the admin nav ends the login on every server and returns the admin to the login page.
  - [ ] **3a.** The Next server can sign the admin out: it tells the API to end the login, deletes the login cookie with the options it was set with, and sends the admin to the login page. Nothing calls it yet; 3b's button will. **Next**
    - *Behaviours*:
      - the sign-out call sends `Authorization: Bearer <token>` from the cookie to `DELETE /v1/admin/sessions/current`;
      - a 204 deletes the cookie, then redirects to `/admin/login`;
      - a 401 (`UNAUTHORIZED`, the login already ended) deletes the cookie and redirects, logging nothing;
      - a 500 with a problem body, an answer with no problem body and a network error each delete the cookie and redirect, and log one `console.error` (tests capture it) that never holds the token;
      - no cookie or an empty cookie redirects to `/admin/login` with no API request and no delete;
      - the cookie delete passes the name with `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/` (the same fixed options the save uses);
      - the delete runs before the redirect;
      - the coverage test finds the sign-out action, and it passes the no-cookie check.
    - *New shared pieces*: none (the cookie delete sits beside the save in the cookie file).
    - *Files*:
      - [admin-auth.api.ts](../web/src/features/admin-auth/api/admin-auth.api.ts) (adds `deleteCurrentAdminSession`: headers from `makeAuthorizationHeaders`, answer through `toResult`, not `toResultOrLogin`, because a 401 must delete the cookie first)
      - [admin-session-cookie.ts](../web/src/features/admin-auth/session-cookie/admin-session-cookie.ts) (adds the delete, spreading the save's fixed options)
      - `web/src/features/admin-auth/sign-out/sign-out.action.ts` (new folder; the action catches a throw and logs it, apart from sign-in's catch, which turns a throw into form words)
      - `web/src/mocks/handlers/admin-auth/delete-current-admin-session.ts` (scenarios like its sibling: `success` 204, `unauthorized` through `unauthorizedResponse()`, `noProblemBody`, `unreachable`; folder 2 → 3; the 500-with-problem test uses an inline `server.use`)
      - [server.ts](../web/src/mocks/server.ts) (registers the endpoint)
      - [admin-entries-check-sign-in.test.ts](../web/src/features/admin-auth/sign-in-check/admin-entries-check-sign-in.test.ts) (adds the action to `KNOWN_ENTRY_PATHS`)
      - [ARCHITECTURE.md](../ARCHITECTURE.md) (the `features/admin-auth/` row names signing out)
    - *Settled*: the decision rows on sign-out and the rows "A Server Action reads the cookie itself", "`requireAdminSession(pageAddress?)` returns the signed-in admin" and "An empty cookie value counts as no cookie".
    - *Done when*: `yarn --cwd web check:changed` passes.
  - [ ] **3b.** The admin sees Sign out after Students in the desktop nav and at the end of the phone sheet; pressing it signs them out and shows the login page.
    - *Behaviours*:
      - the button reads `Sign out`, and `Signing out…` with a spinner and `aria-busy` while the action runs (not disabled, as Sign in);
      - pressing it calls the sign-out action through a form, so it works before scripts load;
      - desktop: it sits after Students, at least 44px tall (the button's own `min-h-11`), inside a `HeaderNav` wrapper that hides it below `md`;
      - phone: it is the last item in the sheet, inside a `PhoneMenu` row at least 48px tall like the sheet links;
      - the public header gets no Sign out (it passes no control);
      - the button takes no props, so no token reaches the browser.
    - *New shared pieces*: an optional control slot on `HeaderNav` and `PhoneMenu`, shown after the links (the admin header passes the button; the public header passes nothing).
    - *Files*:
      - `web/src/features/admin-auth/sign-out/sign-out-button.tsx` (client component, `useFormStatus`; folder 2 → 4 with tests)
      - [header-nav.tsx](../web/src/features/site-layout/header/header-nav.tsx)
      - [phone-menu.tsx](../web/src/features/site-layout/header/phone-menu.tsx)
      - [admin-header.tsx](../web/src/features/site-layout/header/admin-header.tsx)
      - [layout.tsx](../web/src/app/admin/(signed-in)/layout.tsx) (passes `<SignOutButton />`)
      - [style-guide.md](style-guide.md) §9 (`Sign out` and `Signing out…` rows) and [ARCHITECTURE.md](../ARCHITECTURE.md) (the `app/` row's admin header)
      - no new file in `site-layout/header/`, which is near the folder limit
    - *Needs*: 3a.
    - *Done when*: `yarn --cwd web check:changed` passes; the button shows in `dev:mock` at 400 px and at desktop.
  - [ ] **3c.** A browser test signs out through the phone sheet and finds the cookie gone, and the docs stop saying sign-out is to come.
    - *Behaviours*:
      - at phone width with the login cookie, open Students, open the menu and press Sign out: the address is `/admin/login` and the cookie is gone;
      - opening `/admin/students` afterwards lands on the login page.
    - *New shared pieces*: none.
    - *Files*:
      - `web/tests/browser/admin-auth/sign-out.spec.ts` (folder 3 → 4)
      - [web.md](web.md) (the admin routes row), [auth.md](auth.md) (the web-side line), [README.md](../README.md) *Status*, and this file (tick, *Retro*)
    - *Needs*: 3b.
    - *Done when*: `yarn --cwd web test:browser` passes; the journey in *Step 3* walks.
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
- **Router Cache:** Next's in-browser store of pages already visited. Next's glossary says `cookies.delete` in a Server Action clears it.
- **Control slot:** an optional element that `HeaderNav` and `PhoneMenu` draw after their links. The admin header fills it with Sign out.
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
| Fixed words when the API answers without saying why | 2a |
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
| `requireAdminSession(pageAddress?)` returns the signed-in admin (token and page address). Every admin wrapper takes it first and, through `toResultOrLogin`, redirects to login on `UNAUTHORIZED` | TypeScript refuses an admin call that skipped the check, and the 401 redirect knows the page's address from one place | Each wrapper reads the cookie itself (a skipped check compiles, and every call site repeats the redirect; low) |
| A 401 inside an action redirects to `/admin/login` and keeps the cookie | Milestone 3 builds the delete with matching options. The next sign-in replaces a stale cookie, and the login page never redirects on a cookie, so nothing loops | Deleting it now (builds milestone 3's helper early; low) |
| The image route answers 401 when there is no cookie or the API answers `UNAUTHORIZED` | The browser loads it as an image, so a redirect would fetch the login page's HTML as a picture | Redirect (same broken image, plus a login page render; none) |
| An API error with no problem body shows "The server had a problem. It answered without saying what went wrong…" on the login page, apart from "Can't reach the server" (revisit after use) | The owner can tell an API bug from a network outage | One message for both (today's; none) |
| The coverage test imports every admin page, route and action by glob and calls each with no cookie; the login page and the sign-in action sit on an exempt list | The list can't drift, and it proves the check runs before validation, like the API's `route-protection.spec.ts` | Searching the source text for `requireAdminSession(` (passes when the call sits after validation; low) |
| Login code (the check, `toResultOrLogin`, the cookie read) lives in `features/admin-auth/`, and `lib/api/` stays free of login code | The API client stays usable by public pages, and login changes touch one folder | Putting the check in `lib/api/` (every public call would carry login code) |
| A Server Action reads the cookie itself and never takes a token from the browser; the signed-in admin never goes into a client component's props | A token passed from the browser could be forged, and a prop would reach the browser | Passing the token as an action argument (low) |
| The client save and un-enroll hooks stop quietly on a Next navigation throw | Next 16 navigates, then rejects the action's promise with the redirect, so rethrowing would become an unhandled rejection | Rethrowing (unhandled rejection) |
| An empty cookie value counts as no cookie | An empty token would send a useless Bearer header and get a 401 anyway | Treating it as signed in (one wasted API call) |
| Sign-out deletes the cookie and lands on login whatever the API answers; a failure other than 401 is logged on the server | The admin pressed Sign out to leave this device, and a down API must not trap them signed in | Keep the cookie and show an error in the nav (an error state in the nav and the sheet; medium); forget it and warn on the login page (a new login-page state and address flag; low) |
| Sign out is a form button that posts a Server Action, never a link | A link can fire on Next's prefetch, and a GET can be fired by another site's image tag | A route handler at `/admin/sign-out` behind a link (prefetch or a cross-site GET signs the admin out; low) |
| The signed-in layout passes the Sign out button to the admin header as an element; `HeaderNav` and `PhoneMenu` show an optional control after their links | `site-layout/` stays free of login code, and the public header keeps its shape | The admin header importing the button (site-layout depends on admin-auth; none) |
| The button reads `Sign out`, then `Signing out…` with a spinner, not disabled, shaped like the nav pills with an outline border (revisit after use) | It matches Sign in's pending words, and the border tells an action from a link | No pending words (a slow API looks like a dead button; none); a filled button (louder than the page's own actions; none) |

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
- Risk: Next navigates and then rejects a called action's promise when the action redirects. The 2e browser test shows it running.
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

- *Retro*:
  - Planned 7 commits in the plan (2a to 2g); shipped 7.
  - The owner's changes after using the pages: not yet recorded.
  - Rule friction: none recorded.

## Step 3. The admin signs out

- Sketch:
  ```
  desktop (md and up)
  ┌──────────────────────────────────────────────────────────────────┐
  │ Embodying Emptiness · Admin    New course   Students  (Sign out) │
  └──────────────────────────────────────────────────────────────────┘
    (Sign out) = a button shaped like the nav pills, outline border

  phone (below md)                        while it runs
  ┌──────────────────────────────┐        ┌───────────────────────┐
  │ Embodying Emptiness · Admin ☰│        │ New course            │
  │  ┌ sheet ────────────────┐   │        │ Students              │
  │  │ New course            │   │        │ (◌ Signing out…)      │
  │  │ Students              │   │        └───────────────────────┘
  │  │ (Sign out)            │   │
  │  └───────────────────────┘   │
  └──────────────────────────────┘
  ```
  The nav has no empty state: it always holds its links.
- Why here: it needs milestone 1's cookie options and milestone 2's call that adds the token. It's a must-have, so it comes before the nice-to-have.
- Needs: 1, 2.
- Builds on:
  - [auth.md](auth.md): `DELETE /v1/admin/sessions/current` deletes the session row, so the token fails on every server; deleting a `__Host-` cookie by name alone drops `Secure`;
  - `deleteCurrentAdminSession` in [openapi-v1.yaml](../api/openapi/openapi-v1.yaml): 204, 401 `UNAUTHORIZED` or 500;
  - the cookie options and the cookie read in [admin-session-cookie.ts](../web/src/features/admin-auth/session-cookie/admin-session-cookie.ts), and `makeAuthorizationHeaders` in [signed-in-admin.ts](../web/src/features/admin-auth/sign-in-check/signed-in-admin.ts);
  - Next's [cookies](../web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md) page: `delete` can take the options object, and a delete in a Server Action clears the Router Cache ([glossary](../web/node_modules/next/dist/docs/01-app/04-glossary.md));
  - the twins: [sign-in.action.ts](../web/src/features/admin-auth/sign-in/sign-in.action.ts) (an action that redirects outside its `try`), [sign-in-form.tsx](../web/src/features/admin-auth/sign-in/sign-in-form.tsx) (the pending words), [admin-header.tsx](../web/src/features/site-layout/header/admin-header.tsx) and [phone-menu.tsx](../web/src/features/site-layout/header/phone-menu.tsx).
- Size: 3 commits, all in `web/` (3a to 3c in *Status*), within the overview's 2 to 3:
  - the server side: the API call, the cookie delete, the mock handlers and the action;
  - the button in the desktop nav and the phone sheet;
  - the browser test and the leftover docs.
- Risk: deleting by name alone drops `Secure`, and browsers then ignore it for a `__Host-` name ([auth.md](auth.md)). Sign-out has to delete the cookie with the same options it was set with. The 3c browser test checks that the cookie really goes.
- Test data: a new `web/src/mocks/handlers/admin-auth/delete-current-admin-session.ts`, built in 3a, with `success` (204), `unauthorized` (401), `noProblemBody` and `unreachable`. A 401 still deletes the cookie and goes to login.
- Done when:
  - a unit test checks that the cookie is deleted with the same options;
  - a browser test presses Sign out, lands on the login page, and finds the cookie gone;
  - journey in `dev:mock`:
    - sign in, then press Sign out in the desktop nav, which shows the login page;
    - sign in again, then press Sign out in the phone sheet at 400 px, which shows the login page;
    - open `/admin/students`, which shows the login page.
- Design notes *(temporary)*:
  - `signOutAction` takes no arguments and reads the cookie itself, through `requireAdminSession()` (no page address, so an action with no cookie goes to the plain login page).
  - The action catches a throw from the API call and logs it, then goes on to delete the cookie. Sign-in's catch turns a throw into form words, a different job.
  - The delete runs in the action, before `redirect()`, which sits outside any `try`.
  - A Server Action's cookie delete clears Next's Router Cache, so Back after signing out can't show a stored admin page.
  - The logged error never holds the token.
  - `HeaderNav` wraps the control in a `hidden md:flex` container; `PhoneMenu` puts it in a row at least 48px tall. The button owns only its `min-h-11` and its look.
- Flow *(temporary)*:
  ```
  Admin presses Sign out (nav or sheet)                         3b
  └── signOutAction                                             3a
      ├── requireAdminSession()                                 existing (2c)
      │   └── no cookie / empty → /admin/login; no request, no delete
      ├── DELETE /v1/admin/sessions/current with Bearer token   3a
      │   ├── 204 → login ended on every server
      │   ├── 401 → login had already ended; nothing logged
      │   └── 500 problem / no problem body / network error
      │       → console.error on the server; the token stays valid on
      │         the API until it expires
      ├── delete the cookie with the save's fixed options       3a
      └── redirect("/admin/login") outside any try              3a
          └── login page, cookie gone, Router Cache cleared     3c (browser)
  ```
- Failure table *(temporary)* (auth is high-risk):

  | Actor | Abuse or failure | What the system does | Test that pins it |
  |---|---|---|---|
  | Admin | Presses twice before the first answer | Second call gets 401, deletes, redirects | 3a 401 case |
  | Admin | Presses again after the first finished | Cookie gone, so redirect with no request | 3a no-cookie case |
  | API | Down, slow or 500 | Forgets the login here, logs, goes to login | 3a failure cases |
  | API | Login already expired | 401 → delete, login page | 3a 401 case |
  | Browser | Ignores a delete without `Secure` | Delete passes the save's options | 3a cookie test, 3c browser test |
  | Other site | Forged POST to sign the admin out | Next's action Origin check and `SameSite=Lax` block it | Next's own check; none of ours |
  | Caller | Calls the action with no cookie | Redirect, no API request | 3a, coverage test |
  | Admin | Presses Back after signing out | Router Cache cleared by the cookie delete; any click hits the sign-in check | none (browser memory) |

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

Other docs still describe the web without a sign-out. Each milestone updates these in its own commits:

- Milestone 3:
  - 3a: [ARCHITECTURE.md](../ARCHITECTURE.md)'s `features/admin-auth/` row names signing out.
  - 3b: [style-guide.md](style-guide.md) section 9 gains `Sign out` and `Signing out…`, and ARCHITECTURE.md's `app/` row names the Sign out button in the admin header.
  - 3c: the [web.md](web.md) row on admin routes no longer says logout is still to come, the [auth.md](auth.md) web-side line says sign-out is built, and the [README.md](../README.md) *Status* names Sign out.
- Milestone 4: the [README.md](../README.md) *Status* moves the login form to built, and [courses.md](courses.md)'s web admin line drops "no login form".

## Open questions

Each sits with the milestone that answers it; none blocks the split.

- 4, can wait: whether an action's 401 takes `next` from the request's `Referer`, which names the page for a same-site action.

## Out of scope

- The admin course list page. It's an entry in [future-milestones.md](future-milestones.md), to build right after this area. Once it exists, sign-in lands there.
- "Log out everywhere" and password change through the API ([auth.md](auth.md) follow-ups).
- Re-hashing passwords on login.
- A Students link in the public header for a signed-in admin.
