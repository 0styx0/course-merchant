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

- [ ] **1. The admin signs in.** The admin opens the login page, enters email and password, and lands on the new-course page. A wrong password or a lockout shows the API's message.
  - [ ] **1a.** The Next server can sign the admin in. It sends the email and password to the API, keeps the token in the login cookie, and sends the admin to New course. Not used yet; 1b's form calls it. **Next**
    - *Behaviours*:
      - a 201 sets `__Host-admin_session` with `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, and `Max-Age` equal to the whole seconds from the request time to `absoluteExpiresAt`;
      - a 201 then redirects to `/admin/courses/new`, and the returned state never holds the token;
      - a 401 returns `Invalid credentials` / `The email or password is wrong.` and the typed email, and sets no cookie;
      - a 429 returns the lockout title and detail and the typed email, and sets no cookie;
      - a 400 returns its title and detail and the typed email, with no field errors;
      - a network error, a timeout or an answer with no problem body returns `Can't reach the server` / `Type your password again and try in a moment.` and the email, and logs the error. The test captures the log and checks it never holds the password;
      - a missing field or an uploaded file reads as "", so the API answers 400;
      - the wrapper sends the email and password as typed.
    - *New shared pieces*:
      - the cookie's name and options, because milestone 2 reads the cookie and milestone 3 deletes it with the same options.
    - *Files*:
      - `web/src/features/admin-auth/api/admin-auth.api.ts` (twin of [start-checkout.api.ts](../web/src/features/checkout/start-checkout/start-checkout.api.ts))
      - `web/src/features/admin-auth/session-cookie/admin-session-cookie.ts`
      - `web/src/features/admin-auth/sign-in/sign-in.action.ts` (twin of [start-checkout.action.ts](../web/src/features/checkout/start-checkout/start-checkout.action.ts))
      - `web/src/mocks/handlers/admin-auth/create-admin-session.ts` (the five scenarios in Step 1's *Test data*; the action's tests use them)
      - [server.ts](../web/src/mocks/server.ts) (registers `createAdminSession`)
      - [ARCHITECTURE.md](../ARCHITECTURE.md) (a `features/admin-auth/` row)
    - *Settled*: [auth.md](auth.md) *Follow-ups*, and the Decisions rows on where sign-in lands and on `useActionState`.
    - *Done when*: `yarn --cwd web check:changed` passes, with unit tests for the wrapper, the cookie options and every action branch.
  - [ ] **1b.** The admin can open `/admin/login`, sign in and land on New course. A refusal shows the API's message on the page.
    - *Behaviours*:
      - the page renders its own `<main>` with the wordmark header (no links, no ☰), the heading `Sign in.`, Email, Password and `Sign in →`;
      - a refusal shows `ProblemAlert` above the fields, keeps the email and empties the password;
      - while it waits, the button reads `Signing in…` with `aria-busy`, and a second press sends nothing, because each try counts toward the API's limit of 5;
      - the fields use `autoComplete` `username` and `current-password`, and the form has `noValidate`;
      - the page reads no cookie, so a stale one can't loop it to an admin page;
      - the signed-in admin pages still show New course and Students in the header and the phone sheet.
    - *New shared pieces*: none
    - *Files*:
      - `web/src/app/admin/login/page.tsx` (title `Sign in`, `robots: { index: false }`)
      - `web/src/features/admin-auth/sign-in/sign-in-form.tsx` (shadcn `Field`, `Input` and `Button`; form twin [enroll-form.tsx](../web/src/features/checkout/enroll-button/enroll-form.tsx))
      - [header-nav.tsx](../web/src/features/site-layout/header/header-nav.tsx) (draws ☰ only when there are links)
      - [admin-header.tsx](../web/src/features/site-layout/header/admin-header.tsx) (takes its links as a prop)
      - [layout.tsx](../web/src/app/admin/(signed-in)/layout.tsx) (passes New course and Students)
      - [style-guide.md](style-guide.md) section 9 (rows `Admin login submit` → `Sign in →` and `Loading (admin login)` → `Signing in…`)
    - *Settled*: the Decisions rows on the login header, the kept email and the shadcn pieces.
    - *Done when*: unit tests for the form, the page and the header pass, and the `dev:mock` journey in Step 1's *Done when* shows each screen.
  - [ ] **1c.** A browser test signs in through the form, and the docs stop saying the web has no login.
    - *Behaviours*:
      - the test fills the form, lands on `/admin/courses/new`, and finds the cookie with `httpOnly`, `Secure` and `SameSite=Lax`.
    - *New shared pieces*: none
    - *Files*:
      - `web/tests/browser/admin-auth/sign-in.spec.ts` (new folder)
      - [ARCHITECTURE.md](../ARCHITECTURE.md) (the `app/` row gains the login route)
      - [course-page.md](course-page.md) (drops "the web app has no login form yet")
      - [admin-students-view.md](admin-students-view.md) (the nav row's *Why* becomes "Reading the cookie in the public header would make the cached home page render per request"; the owner OKed this text at plan time)
    - *Done when*: `yarn --cwd web test:browser` passes, and milestone 1 is ticked.
- [ ] **2. Every admin page needs a sign-in.** Admin pages, actions and the image route send the admin's login to the API. A signed-out or expired admin lands on the login page.
- [ ] **3. The admin signs out.** Sign out in the admin nav ends the login on every server and returns the admin to the login page.
- [ ] **4. The admin returns to the page they came from.** After signing in from a redirect, the admin lands on the page they asked for, never on another site.

## Terms

- **Token:** the random string the API returns at sign-in (`createAdminSession` in [openapi-v1.yaml](../api/openapi/openapi-v1.yaml)). The web keeps it in the `__Host-admin_session` cookie and sends it as `Authorization: Bearer <token>` on each admin call.
- **Sign-in check:** `requireAdminSession()`, which [web.md](web.md)'s principles name and milestone 2 writes. It sends an admin with no cookie to the login page.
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

## Step 1. The admin signs in

- Sketch *(temporary)*, at phone width:
  ```
  /admin/login (outside the signed-in layout; the page renders its own <main>)
  ┌──────────────────────────────┐
  │ Embodying Emptiness · Admin  │  wordmark only: no links, no ☰
  ├──────────────────────────────┤
  │ Sign in.                     │
  │ ┌ API title + detail ──────┐ │ ← only after a refused try
  │ └──────────────────────────┘ │
  │ Email                        │
  │ [ada@example.com___________] │ ← kept after a refusal
  │ Password                     │
  │ [__________________________] │ ← always empty after a try
  │ [ Sign in →               ]  │ → /admin/courses/new
  └──────────────────────────────┘
  ```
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
- Folders *(temporary)*: `web/src/features/admin-auth/` starts with `api/`, `session-cookie/` and `sign-in/`, so milestone 2's sign-in check lands next to the cookie it reads.
- Failure table *(temporary)*:

| Actor | Abuse or failure | What the system does | Test that pins it |
|---|---|---|---|
| Admin | wrong password | API 401, its message shown, no cookie | 1a action |
| Attacker | guesses passwords | API 429 after 5 tries, lockout shown | 1a action |
| Admin | presses twice | the second press sends nothing | 1b form |
| Admin | API down or slow | fixed words, email kept, error logged without the password | 1a action |
| Attacker | posts the action with files or no fields | each reads as "", API 400 | 1a action |
| Script on the page | reads the token | `httpOnly` cookie; the returned state holds no token | 1a action, 1c browser |
| Admin | two tabs sign in at once | the last answer's cookie wins; the other session ends after 24 h unused | none (the API's cleanup) |
| Admin | stale cookie, opens the login page | the form shows; the page reads no cookie | 1b page |

- Flow *(temporary)*:

```
Admin opens /admin/login → form, no cookie read           1b
Admin presses Sign in
├── already waiting → nothing sent                        1b
└── form posts to the action                              1b
    action reads email + password ("" for a non-string)   1a
    action calls POST /admin/sessions                     1a
    ├── throws → error logged, fixed words + email        1a
    │     form: alert, email kept, password empty         1b
    ├── 400 / 401 / 429 / 500 → API words + email         1a
    │     form: alert, email kept, password empty         1b
    └── 201 → cookie set → redirect to New course         1a
          New course page                          existing
```

## Step 2. Every admin page needs a sign-in

- Sketch: the screens stay the same. A signed-out admin who opens any admin page sees milestone 1's login page.
- Why here: it needs milestone 1's login page as its redirect target. Milestones 3 and 4 build on the call that adds the token.
- Needs: 1.
- Size: 4 to 5 commits:
  - the browser tests get a cookie-setting helper, before any page checks the sign-in;
  - the admin calls send the token from the cookie, and the sign-in check lands;
  - the pages call the check with their own address, and a 401 sends the admin to `/admin/login?next=<address>`. The login page ignores `next` until milestone 4;
  - the actions and the image route call the check. The route answers a signed-out request with 401, not a redirect, because the browser loads it as an image;
  - a test that every admin page and action calls the check, modelled on the API's [route-protection.spec.ts](../api/src/test/e2e/auth/route-protection.spec.ts).
  - Twins: the wrappers in [admin-courses.api.ts](../web/src/features/admin-courses/api/admin-courses.api.ts) and [admin-students.api.ts](../web/src/features/admin-students/api/admin-students.api.ts), the admin actions, the admin pages and the image route (see *Re-measure*).
- Risk:
  - each wrapper has to get the token without shared module state ([auth.md](auth.md));
  - an action knows no page address, so a 401 inside one redirects to the login page without `next`.
- Test data:
  - an `unauthorized` (401) scenario for `listCustomersAsAdmin` and one admin action's handler, added in the pages commit;
  - the other handlers stay as they are, since mocks ignore the token.
- Done when:
  - unit tests check each kind of admin call: a wrapper sends `Authorization: Bearer <token>`, a check with no cookie redirects without calling the API, and a 401 redirects;
  - the coverage test lists every admin page and action;
  - every admin browser spec passes with the cookie helper;
  - one browser test opens Students with no cookie and lands on the login page;
  - journey in `dev:mock`:
    - in a fresh browser profile, open `/admin/students`, which shows the login page;
    - sign in, which shows the New course page;
    - open Students, which shows the list.
- Re-measure, in order: the admin API calls, the server actions, the admin pages and routes, and the browser specs that open admin pages.

`grep -rnE 'api\.(GET|POST|PUT|DELETE)\("/admin' web/src | grep -v test`

`grep -rl '"use server"' web/src | grep -v test`

`find web/src/app/admin -name page.tsx -o -name route.ts`

`grep -rl "/admin/" web/tests/browser`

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

- Milestone 1:
  - [admin-students-view.md](admin-students-view.md)'s row on where the admin nav sits gives "the web app has no admin login yet" as a reason. Drop that clause and keep the cached-home reason. This is a Decision row, so the owner OKs the text;
  - [course-page.md](course-page.md)'s note that "the web app has no login form yet";
  - [style-guide.md](style-guide.md) section 9 gains the login button's words (a Decision row);
  - [ARCHITECTURE.md](../ARCHITECTURE.md)'s `app/` row gains the login route.
- Milestone 2:
  - the "until the web login lands" notes in [course-edit.md](course-edit.md), [course-creation.md](course-creation.md) and [admin-students-view.md](admin-students-view.md);
  - [ARCHITECTURE.md](../ARCHITECTURE.md)'s *Admin login* section gains the cookie and the redirect.
- Milestone 3: [style-guide.md](style-guide.md) section 9 gains Sign out, and the [web.md](web.md) row on admin routes no longer says logout is still to come.
- Milestone 4: the [README.md](../README.md) *Status* moves the login form to built, and [courses.md](courses.md)'s web admin line drops "no login form".

## Open questions

Each sits with the milestone that answers it; none blocks the split.

- 2, can wait: how each wrapper gets the token, either a per-call client that reads the cookie or a token argument.
- 2, can wait: whether a 401 inside an action also deletes the cookie ([auth.md](auth.md) says it may). Either way it redirects.
- 4, can wait: whether an action's 401 takes `next` from the request's `Referer`, which names the page for a same-site action.

## Out of scope

- The admin course list page. It's an entry in [future-milestones.md](future-milestones.md), to build right after this area. Once it exists, sign-in lands there.
- "Log out everywhere" and password change through the API ([auth.md](auth.md) follow-ups).
- Re-hashing passwords on login.
- A Students link in the public header for a signed-in admin.
