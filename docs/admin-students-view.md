# Admin students view

Read this before working on the admin Students page. The page lists everyone the shop has an email for, copies the buyers' addresses for a mail app, and moves students between Subscribed and Unsubscribed. This doc records what the code can't tell you: progress, intent and why.

It relates to:
- [admin-course-view.md](admin-course-view.md), the course page whose copy button, access check and sort menu this page shares;
- [payments/refunds.md](payments/refunds.md), on un-enroll and suspension;
- [web.md](web.md), on the admin route layout;
- [style-guide.md](style-guide.md).

Run it with `/plan-create-implementation admin-students-view`, a skill that splits one milestone into commits. Then run `/next-commit admin-students-view`, a skill that builds one commit.

A few naming notes:
- The owner and the admin are the same person, the signed-in shop owner.
- "Step N" and "milestone N" name the same thing.
- The "course page" means the admin page for one course, `/admin/courses/[courseId]`.

Keep this file current **in the same commit as the work**: tick the step, and mark the next one **Next**.

## Status

Each milestone delivers one outcome. `/plan-create-implementation` splits a milestone into commit lines when it becomes the next one. Every milestone ships before launch.

A commit line's fields (*Behaviours*, *New shared pieces*, *Files*, *Needs*, *Settled*, *Done when*) follow [commit-line.md](../.claude/skills/_shared/commit-line.md); *Settled* names the rows in *Decisions* that already cover the design. A milestone's *Retro* follows [milestone-line.md](../.claude/skills/_shared/milestone-line.md).

- [x] **1a.** The API can read every customer with their latest checkout time and all their enrollments. Nothing serves it until 1c.
- [x] **1b.** The admin course answer turns stored enrollment times into API times with a helper in `enrollments/`, ready for the customer list in 1c.
- [x] **1c.** The admin's API answers `GET /v1/admin/customers` with every customer, their latest checkout time and their enrollments.
- [x] **1d.** The admin opens `/admin/students` and sees each student's name and email, "No students yet." when there are none, or the API's message when the load fails.
- [x] **1e.** The admin sees unfinished checkouts below the students, newest first, each dated in their browser's time zone, and a browser test checks the date follows that zone after hydration.
- [x] **2. The admin reaches Students and New course from an admin nav on every admin page.**
  - [x] **2a.** Developers find the site's header, footer and page-frame files in topic folders, so the new header files fit under the files-per-folder limit.
  - [x] **2b.** Every admin page shows a header with "Embodying Emptiness · Admin" as text, New course and Students links, and a Menu on phones.
  - [x] **2c.** Both headers mark the link to the page on screen with the style guide's gold current-page pill, on wide screens and in the phone menu.
- [x] **3. The admin copies the addresses of every student in good standing, by button or by hand from a popup.**
  - [x] **3a.** Developers find the copy and the access check in their own topic folders, ready for the Students page.
  - [x] **3b.** The admin sees "(Suspended)" in grey after the name of each student with a suspended enrollment.
  - [x] **3c.** After copying on the course page, the admin reads "Paste them into Bcc, not To.", and the page supplies the copy's words.
  - [x] **3d.** The admin copies every student in good standing from the Students page, with the count on the button.
  - [x] **3e.** The admin opens "Show addresses" beside Copy, on both pages, and copies by hand from a popup with the addresses already selected.
- [x] **4. The admin unsubscribes and resubscribes a student, and the copy leaves unsubscribed students out.**
  - [x] **4a.** Developers read each customer's bulk-email unsubscribe time, null until set, in the admin customer list.
  - [x] **4b.** The admin sees unsubscribed students in their own Unsubscribed section, and the Copy button leaves them out.
  - [x] **4c.** Developers find the customer id check in a shared file, ready for the customer endpoints.
  - [x] **4d.** The admin's API unsubscribes and resubscribes a customer.
  - [x] **4e.** Developers run a server action from a button through shared steps in `web/src/lib/actions/`; Un-enroll uses them.
  - [x] **4f.** Developers get mock answers for Unsubscribe and Resubscribe that, in the `rememberedStudents` scenario, change what the Students page loads next.
  - [x] **4g.** The admin unsubscribes and resubscribes a student with one click on the Students page.
- [x] **5. The admin finds a student by typing part of their name or email.**
  - [x] **5a.** Developers can ask whether a customer matches typed search text, by name or email, ignoring case and outer spaces. Not used until 5c.
  - [x] **5b.** Developers find the Students page's subscribed and unsubscribed sections in the lists folder, ready for the search.
  - [x] **5c.** The admin types in a search box above Copy, and the three lists show only matching people, with "No one matches “zzz”." when none do. Copy follows the search.
- [x] **6. The admin sees each student's course count, last enrolled date and courses, newest first.**
  - [x] **6a.** Developers format admin and shop dates from one shared file: one helper for a day ("Nov 9, 2026") and one for a date and time ("Jan 3, 2027, 9:00 AM"), so every page writes them alike.
  - [x] **6b.** The admin sees each student's course count and last enrolled date on the Students and Unsubscribed rows, stacked under the name on phones.
  - [x] **6c.** The admin opens a student's course count to see their courses, newest first, each with its day and any Suspended or Un-enrolled mark.
- [ ] **7. The admin sorts both student lists by newest enrolled, most courses, name or good standing.**
  - [ ] **7a.** Developers find the "Sort by" menu in a shared folder. It takes each page's order names, so the Students page can reuse it. *(mechanical)* **Next**
    - *Behaviours*:
      - the course page's menu reads, offers and reports its four orders as today (its test file passes unchanged).
    - *New shared pieces*: a "Sort by" menu generic over the caller's order names, taking their labels and menu order, because two pages each name four orders.
    - *Files*:
      - `web/src/features/sort-by-menu/sort-by-menu.tsx` (new; the body of today's menu)
      - [student-order-menu.tsx](../web/src/features/admin-courses/course-view/students/sort/student-order-menu.tsx) (keeps its labels and list, renders the shared menu)
    - *Settled*: [admin-course-view.md](admin-course-view.md) row "The Sort menu is shadcn's Base UI `select`".
    - *Done when*: `yarn --cwd web check:changed` passes with the course page's menu and list tests unchanged.
  - [ ] **7b.** The Students and Unsubscribed lists show the newest enrolled student first, and the page can put them in three other orders.
    - *Behaviours*:
      - Newest enrolled first orders by each student's newest enrollment, so a returning buyer rises above a newer customer.
      - students with the same newest enrollment time keep the API's order.
      - Most courses first counts every enrollment; equal counts go newest enrolled first.
      - Name A–Z compares full names in English collation: "ben" sorts with "Ben", "Élodie" among the E's; equal names go newest enrolled first.
      - Good standing first lists students with no suspended enrollment, then the rest, each group newest enrolled first.
      - the given list stays as it was.
    - *New shared pieces*: a helper giving a student's newest enrollment, because the order and the row's Last enrolled both rely on "the API lists enrollments newest first".
    - *Files*:
      - `web/src/features/admin-students/sort/` (new: the order function and its test; names distinct from the course page's `StudentOrder`)
      - [enrolled-courses/](../web/src/features/admin-students/enrolled-courses/) (the newest-enrollment helper)
      - [student-rows.tsx](../web/src/features/admin-students/lists/student-rows.tsx) (reads the helper)
      - [page.tsx](../web/src/app/admin/(signed-in)/students/page.tsx) (passes the students newest enrolled first)
      - [page.test.tsx](../web/src/app/admin/(signed-in)/students/page.test.tsx) (a returning buyer listed first; the "API's order" test renamed)
    - *Settled*: rows "One menu sorts the Students and Unsubscribed lists", "The count and Last enrolled take every enrollment", "Last enrolled and the course list read the answer's enrollment order" and "Name A–Z compares full names".
    - *Done when*: `yarn --cwd web check:changed` passes.
  - [ ] **7c.** The admin picks an order from a "Sort by" menu beside the Students heading, and both student lists follow it.
    - *Behaviours*:
      - the menu reads "Newest enrolled first" on first load and after a reload.
      - it sits beside "Students (n)" from `md`, and under it on phones.
      - picking an order reorders the Students and Unsubscribed rows; Unfinished checkouts keep newest checkout first.
      - typing a search narrows the rows and keeps the chosen order.
      - Copy and Show addresses take the shown order, so a re-sort clears an earlier Copied note.
      - with no students, no menu; with everyone unsubscribed, the menu shows and orders Unsubscribed.
    - *New shared pieces*: none.
    - *Files*:
      - `web/src/features/admin-students/sort/` (the menu with this page's four labels, and its test)
      - `web/src/features/admin-students/lists/students-overview.tsx` (new, browser-side: the heading with `studentsHeadingId`, the menu and the order state)
      - [page.tsx](../web/src/app/admin/(signed-in)/students/page.tsx) (loads and frames only)
      - [README.md](../README.md) *Status* (sorting built; "student sorting" leaves *Next*)
      - folders: `lists/` grows to 9 files, `sort/` holds 4
    - *Needs*: 7a, 7b.
    - *Settled*: rows "The search text lives in the page's browser state" and "The sort orders every student before the search narrows them"; [admin-course-view.md](admin-course-view.md) rows "The Sort menu is shadcn's Base UI `select`" and "The chosen order lives in the page's browser state".
    - *Done when*: `yarn --cwd web check:changed` passes and the milestone's journey is walked in `dev:mock`.

## Terms

- **Customer:** anyone the shop has an email for, that is, every customer row.
- **Student:** a customer with at least one enrollment, including a suspended or un-enrolled one.
- **Unfinished checkout:** a customer with no enrollment, someone who started a checkout and never paid.
- **Subscribed, Unsubscribed:** whether the admin's bulk mail may include the student.
  - Only this page sets it.
  - Course emails and the course page's copy ignore it.
- **Suspended:** an enrollment with a suspension time set, from a past dispute ([payments/refunds.md](payments/refunds.md)).
- **Un-enrolled:** an enrollment the admin revoked on the course page.
- **In good standing:** a student none of whose enrollments is suspended. An un-enroll or a course that has ended doesn't matter.
- **Search:** the box that narrows what the lists show and what Copy takes.
- **Contract:** the API's OpenAPI file, [openapi-v1.yaml](../api/openapi/openapi-v1.yaml). The database schema is [contract.prisma](../api/src/prisma/contract.prisma), named in full where meant.
- **Twin:** existing code that does a similar job, which new code shares or copies the shape of.
- **Journey (J1 to J3):** a one-sentence task the owner walks in `dev:mock` to prove a milestone.
- **Walking skeleton:** the thinnest version that runs through every layer.
- **`dev:mock`:** `yarn --cwd web dev:mock`, the web app with canned API answers ([web.md](web.md)).
- **Remembered store:** a mock's stored copy of data that actions update, so the next load shows the change. [remembered-course.ts](../web/src/mocks/handlers/admin-courses/remembered-course.ts) is the twin.
- **Mechanical:** a commit that changes where code lives but no behaviour; its tests pass unchanged.
- **Re-measure:** a command that prints a fact that changes, so no count is typed into this doc.
- **§:** a numbered section of the file named beside it, such as [style-guide.md](style-guide.md) §9.
- **low, medium, high:** after a rejected option in *Decisions*, the cost and complexity that option would have added.
- **(revisit after use):** the owner re-checks the decision once they have used the shipped page.

## Journeys

- J1 Announce a course: the admin clicks "Copy 3 addresses" and pastes into Bcc. Lee (suspended), Dana (unsubscribed) and Tal (unfinished checkout) stay out. Ben, though un-enrolled, is copied.
- J2 Dana asks to stop: the admin types "dana" in the search box and clicks Unsubscribe. She moves to Unsubscribed, and with the box cleared the Copy button's count is one lower.
- J3 Dana asks back in: the admin searches for Dana and clicks Resubscribe. She returns to the main list, and with the box cleared the count is one higher.

The finished page, desktop:

```
+--------------------------------------------------------------------------+
| Embodying Emptiness · Admin                 New course  (Students)       |  admin nav
+--------------------------------------------------------------------------+
| Students (4)                       Sort by [ Newest enrolled first ▾ ]    |
| [ Search by name or email                                      ]         |
| [ Copy 3 addresses ]  Show addresses                                     |
| Copied 3 addresses. Paste them into Bcc, not To.                         |
| Sam Ortiz          ▾ 3 courses  Last enrolled Nov 9, 2026  [ Unsubscribe ] |
|  sam@example.com     React Fundamentals · Nov 9, 2026                     |
|                      Intro to TypeScript · Oct 2, 2026                    |
|                      CSS Layout · Sep 1, 2026                             |
| Noa Levi           ▸ 1 course   Last enrolled Nov 7, 2026  [ Unsubscribe ] |
| Lee Park (Suspended) ▸ 1 course Last enrolled Oct 30, 2026 [ Unsubscribe ] |  not copied
| Ben Shaw           ▸ 1 course   Last enrolled Oct 27, 2026 [ Unsubscribe ] |  un-enrolled, copied
+--------------------------------------------------------------------------+
| Unsubscribed (1)                                                         |
| Dana Cohen         ▸ 2 courses  Last enrolled Nov 2, 2026  [ Resubscribe ] |
+--------------------------------------------------------------------------+
| Unfinished checkouts (1)                                                 |
| Started a checkout and never paid. Never copied.   (grey help)           |
| Tal Ben · tal@example.com · Nov 3, 2026                                  |
+--------------------------------------------------------------------------+
Copy: Sam, Noa, Ben (3), narrowed to the matching students while a search is on, and labelled "matching" then.
Sort menu: Newest enrolled first · Most courses first · Name A–Z · Good standing first; one order for Students and Unsubscribed. Unfinished checkouts list the newest checkout first, with its date.
Search: narrows all three lists; no match shows "No one matches “zzz”."
Empty: "No students yet.", with no Search, Sort menu, Copy button or Unsubscribed section; the Unfinished checkouts list still shows when it has anyone.
None to copy: "Copy 0 addresses" disabled, with Show addresses disabled and a "No students in good standing to copy." line.
Show addresses popup:
  +-----------------------------------------------+
  | Addresses to copy (3)                     [×] |
  | +-------------------------------------------+ |
  | | sam@example.com, noa@example.com, ben@…   | |  read-only, all selected on open
  | +-------------------------------------------+ |
  | Copy them, then paste into Bcc, not To.       |
  |                                     [ Close ] |
  +-----------------------------------------------+
No one unsubscribed or no unfinished checkout: that section hides.
Phone: the nav folds into a menu; each row wraps into a stacked card; Search and Copy are full width under the heading.
```

The words in the sketch are drafts. Each milestone's plan pass sets them by [style-guide.md](style-guide.md) §9.

Where each sketched state is built:

| State | Milestone |
|---|---|
| Student list, Unfinished checkouts list, "No students yet.", API failure | 1 |
| Admin nav, wide and phone | 2 |
| Copy button with count, Bcc note, popup, disabled and refused states, "(Suspended)" label | 3 |
| Unsubscribe, Resubscribe, Unsubscribed section | 4 |
| Search box, no-match line | 5 |
| Courses count, Last enrolled, course list | 6 |
| Sort menu | 7 |

## Mocks and commands

- To pick a scenario for `dev:mock`, edit the `scenario` constant in [server.ts](../web/src/mocks/server.ts). An endpoint with no such scenario serves its `success` answer. The constant applies to every endpoint at once, so `empty` also empties any other endpoint that has an `empty` scenario.
- Milestone 1 adds the list handler in a new `web/src/mocks/handlers/admin-students/` folder, named after its operationId. A new folder is needed because [handlers/admin-courses/](../web/src/mocks/handlers/admin-courses/) is near the 10-file limit (CLAUDE.md *Conventions*).
  - Its scenarios are `success`, `empty` and `error`.
  - `success` serves the six customers in the sketch, with Tal having no enrollment and Dana still subscribed.
  - Its fixture goes in a new `web/src/mocks/fixtures/admin-students.ts`.
- Milestone 4 does two things:
  - it marks Dana unsubscribed in that fixture;
  - it adds unsubscribe and resubscribe handlers that share a remembered store of the fixture.
- Check a commit with `yarn --cwd web check:changed` (or `api`).

## Principles

- **Phones come first.** Each row stacks into a card below `md`.
- **Bulk mail reaches only buyers who may be mailed.** Unfinished checkouts, unsubscribed students and students out of good standing stay out of the copy.
- **Unsubscribe is about bulk mail only.** Course emails and the course page's copy still reach unsubscribed students, because they need news about a course they joined.
- **No new API for sorting, searching or copying.** The list answer holds every customer and their enrollments, so the browser does all three, as on the course page.
- **The page shows the API's words on failure** ([web.md](web.md)).
- **Every date on this page shows in the admin's browser time zone.** The admin reads one zone, their own, whatever course or checkout a date belongs to. [use-visitor-time-zone.ts](../web/src/features/courses/course-time/use-visitor-time-zone.ts) is the twin: it reads the browser's zone only after hydration, so the server's HTML and the first browser render match.
- **No web login check yet.** [web.md](web.md)'s `requireAdminSession()` arrives with the login form. Until then this page, like the other admin pages, calls the API without it.

## Decisions

| Decision | Why | Rejected |
|---|---|---|
| Every customer shows on the page. A student, a customer with at least one enrollment, sits in the main list. A customer with none sits in a separate Unfinished checkouts list, newest checkout first with its date in the admin's browser time zone, which the copy, Unsubscribe and the course columns leave alone. One unpaged API answer gives each customer's latest checkout time (the newest `Payment.createdAt`, since a returning customer reuses one row) and enrollments: the course, and when the student enrolled, was un-enrolled or was suspended | The owner wants to see everyone the shop has an email for. Someone who never paid gave their email to buy, not to get news. Mailing them risks breaking consent law in the EU, UK and Canada, and their spam reports push course emails into spam. A "0 · —" row in the main list reads as broken data. One answer carries everything milestones 3 to 7 need (revisit after use) | Unfinished checkouts in the main list and the copy (consent and spam risk; low); hiding them (the owner wants to see them; low); count and last-date fields on the customer (a second contract change; low); paging (code and tests for a small list; low) |
| Unsubscribe sets a nullable `bulkEmailUnsubscribedAt` on `Customer`; Resubscribe clears it; a purchase leaves it alone | One fact, one column. Null means they never asked to stop, and the time answers "when did they ask?". The name says it covers bulk email only, reads as a past event like `revokedAt` and `suspendedAt`, and uses the page's word | `unsubscribedAt` (doesn't say which mail); `rejectsBulkEmailsAt` (present tense beside past-event siblings, and a second word for the page's Unsubscribe); a positive boolean such as `acceptsBulkMail` (loses when); a status enum plus a changed-at column (two columns); a history table of each change (a table for one admin's clicks; medium) |
| Unsubscribe covers only the Students page's copy; the course page's copy and every course email ignore it | Students still need news about a course they joined | Leaving them out everywhere (they miss course changes) |
| Unsubscribe is `POST /v1/admin/customers/{customerId}/bulk-email-unsubscription`, and Resubscribe is `DELETE` on the same address. Both answer 204 and are safe to repeat, and a repeat Unsubscribe keeps the first time | It has the same shape as un-enroll's `…/revocation`. The first time answers "when did they ask?", and a double click or retry changes nothing | PUT + DELETE (HTTP's own verb for setting a value, but a second shape beside revocation; low); PATCH the customer with a true/false body (a body schema and its errors for one flag; medium) |
| The API lets any customer unsubscribe, including one with no enrollment. Only the page limits the buttons to students | The column sits on `Customer`, and a newsletter could reuse it. A rule here needs an error code nobody would see | Refusing customers with no enrollment (a code and tests for a request the page never sends; low) |
| The Students page's copy takes the main list, which holds only subscribed students. The heading counts that list, and with everyone unsubscribed the list reads "No subscribed students." | One list decides both what shows and what copies, so the two can't disagree (revisit after use) | A filter inside the copy helper (two places to keep in step; low) |
| A failed Unsubscribe or Resubscribe shows the API's title and detail in an error box under that student's row | The admin sees whose change failed, with no dialog to hold the message (revisit after use) | One box at the top of the page (far from the click on a long list; low); a toast, a brief pop-up message (the project has none; medium) |
| One Copy button copies every subscribed student with no suspended enrollment. An un-enrolled student stays in. Its label carries the count ("Copy 3 addresses"), and the note after copying says to paste into Bcc, not To | The client asked for one way to mail everyone they can. An un-enroll ends one course, not the student's interest in the shop's news; the course page's copy still leaves them out of that course's mail. The count answers "who will this reach?" before the click. A paste into To shows every address to every student, which counts as a data breach in the EU. A suspension came from a dispute; nothing sets one today ([payments/refunds.md](payments/refunds.md)), so it reaches only old rows (revisit after use) | Two buttons, subscribed and good standing (five controls above the list on a phone; low); leaving un-enrolled students out (they miss news they still want; low); the count only after copying (the admin learns the reach too late; low) |
| After the name of a student with a suspended enrollment, the Students page shows "(Suspended)", even when another course reads Active | The admin sees why Copy leaves someone out, in the course page's access word (revisit after use) | "(Un-enrolled)" too (it no longer explains a left-out student; low); a pill like the course page's (a second look for one fact; low); no label (the count looks wrong; low) |
| Beside Copy, on the Students page and the course page, "Show addresses" opens a popup with the same addresses, comma-separated, in a read-only box selected on open, with the Bcc warning | The owner wants a way that always works, whatever the browser does with the clipboard. Selecting on open leaves one copy keystroke | Only the red refused line (the admin has no way forward; low); the box always on the page (long lists push the students down; low) |
| A search box above the lists narrows all three lists by name or email as the admin types, ignoring case, in the browser. Copy and Show addresses take only the matching students in good standing, and while a search is on the button reads "Copy 1 matching address" | J2 and J3 start from an email reply, and phones have no easy find-in-page. A count that ignores the search misled the admin while the list was narrowed. "matching" makes a search left in the box visible on the button itself (revisit after use) | Browser find only (phones lack it; low); Copy ignores the search (the count disagrees with the rows shown; low); an API search parameter (contract and tests for a small list; medium) |
| While a search is on, every heading keeps its total, a list with no match hides (the Students list shows no rows), and one line "No one matches “…”." shows when no list matches | The admin still sees how many students there are in all, while the button says how many it will reach (revisit after use) | Counts follow the search (the admin loses the totals; low); every list keeps its heading with its own no-match line (a longer page while searching; low) |
| The search text lives in the page's browser state, not the address; Unsubscribe and Resubscribe keep it, and a reload clears it | J2 and J3 click a button right after searching, and Next's refresh keeps browser state, so the person stays in view | A `?q=` in the address (a server load per keystroke, or extra code to sync the box; gives a reload-safe link nobody needs; medium) |
| A match is a name or email containing the typed text, ignoring case and outer spaces. Accents count as different letters | Buyers type their own name in one form, and the admin searches from their email reply | Folding accents ("jose" finds "José", a few lines plus tests; low); matching word starts only (misses "example.com"; low); one check shared with the time zone picker (a one-line wrapper, and that check also reads `_` as a space; low) |
| Unsubscribe and Resubscribe act on one click, with no dialog, and the page re-renders through Next's `refresh()`, as Un-enroll does in [unenroll-student.action.ts](../web/src/features/admin-courses/course-view/students/unenroll/unenroll-student.action.ts) | Each undoes the other, so a slip costs one click (revisit after use) | A confirm dialog like Un-enroll (a click per student for a reversible change; low); an Undo note where the row was (complexity for the first release; low) |
| The admin nav sits in the `(signed-in)` layout, so only admin pages show it | The web app has no admin login yet, so the public header can't tell an admin from a visitor. Reading the cookie there would make the cached home page render per request | A Students link in the public header for signed-in admins (needs the login form first and per-request public pages; high) |
| The admin and public headers share one nav row: the wordmark slot, the wide links and the phone menu. Each header owns its `<header>` and passes its own wordmark and links | A change to the frame, link style or breakpoint reaches both headers | A copied admin header (two to keep in step; low); one header with a sticky flag (a prop for one difference; low) |
| The admin header scrolls away with the page; only the public header sticks | The create and edit forms pin a notice at the top (`StickyFormNotice`) and Save at the bottom. A sticky header would cover the notice and take 56px more of a phone screen (revisit after use) | A sticky admin header with the notice below it (three pinned bars on a phone, and new scroll margins on the forms; medium) |
| The admin wordmark reads "Embodying Emptiness · Admin" as plain text, not a link | There is no admin home page. A link to Students would repeat the Students link, and a link to the shop leaves the admin with no nav back (revisit after use) | A link to Students (two links to one page; low); a link to the public home (no way back; low) |
| Both headers mark the link whose address matches the page exactly, with style guide §7's pill, on wide screens and in the phone menu | The admin sees where they are, and one link piece serves both headers. An exact match leaves the edit and course pages unmarked (revisit after use) | Admin only (two link looks; low); no mark (departs from the style guide; low); a prefix match ("/" would match every public page; low) |
| Students show as one list at every width: each row lines its fields up from `md` and stacks them on phones (revisit after use) | Four fields fit one row, so a second layout would double the markup and tests for nothing. A list keeps plain HTML with no table semantics to lose | Cards below `md` and a table from `md`, like the course page (two renders of every row; medium) |
| One menu sorts the Students and Unsubscribed lists in the browser. Newest enrolled first is the default and breaks every tie. Good standing first lists students in good standing, then everyone else (revisit after use) | The answer already holds every customer, as on the course page. One rule keeps every order predictable | API sort parameters (contract and tests for small lists; medium); a menu per list (two controls for one question; low) |
| The copy button, its Bcc note and the per-enrollment access check are shared with the course page, which passes in the button's words. The course page keeps its approved label ([admin-course-view.md](admin-course-view.md) row "The copy button reads") and gains only the Bcc note | One clipboard behaviour, one refused-copy message (that doc's row "A refused copy shows a red line"), one Bcc warning and one reading of an enrollment's access. The course page's copy row rejected the count in its button, because "active" there already says who is left out | A separate copy for the Students page (two to keep in step); the count on the course page's button too (reverses that page's approved row; low) |
| The Students page calls `await connection()` before it loads | It reads no params or cookies, so Next would build it once at deploy, the list would go stale, and the build would need the API | `force-dynamic` (the same effect through an older option; low); hiding it in the shared client ([web.md](web.md) rejects that) |
| The list answer includes enrollments in deleted courses | A paying customer stays a student. Without them, such a customer would land under Unfinished checkouts (revisit after use) | Filtering them out (the wrong list for those customers; low) |
| Each student row reads its own words, "3 courses" and "Last enrolled Nov 9, 2026", at every width, with no column header row | One set of words serves phones, wide screens and screen readers; a list has no table headers to lean on (revisit after use) | A header row from `md` plus small labels on phones, as first sketched (two label sets to keep in step, one header per list; low) |
| The count and Last enrolled take every enrollment: un-enrolled, suspended and in deleted courses | They say how much and how lately the person bought, which an un-enroll doesn't undo; it matches the *Student* term and the row on deleted courses (revisit after use) | Active enrollments only (Ben would read "0 courses" in the main list; low) |
| Last enrolled and the course list read the answer's enrollment order, which the contract promises newest first and the API's repository test pins | One place owns the order; a browser re-sort would be a second rule to keep in step | Sorting again in the browser (duplicate rule; low) |
| The course count opens the student's courses for every student, one course included. Each line reads the course name and enrolled day, plus a grey "Suspended" or "Un-enrolled" from the shared access check | One behaviour on every row, and the admin sees which course a mark belongs to (revisit after use) | The one course by name in place (two kinds of row; low); name and day only (the admin opens the course page to find the mark; low); always open (long rows on phones; low) |
| The opener is the browser's own `<details>` and `<summary>` | Keyboard use, the open or closed state for screen readers, and opening before the script loads come from the browser, with no state of ours | [base-ui Collapsible](https://base-ui.com/react/components/collapsible) (a new ui file and an animation for the same result; low); a button with our own open state (code and tests for what the browser gives; low) |
| Name A–Z compares full names, first name first as typed, in English collation (`localeCompare` with `"en"`), so case and accents sort with their letter | The shop stores one name field, "élodie" after "Zoe" reads as a bug, and a fixed language gives every browser and test one order (revisit after use) | Last name first (guessing where a surname starts; low); the browser's own language (order varies by machine; low); plain code-point order (lower-case and accented names after Z; low) |
| The sort orders every student before the search narrows them, so Copy and Show addresses take the shown order, and a re-sort clears an earlier Copied note | One order for rows and copy, and the search lists keep their code (revisit after use) | Copy in the API's order like the course page (the note survives a re-sort; an order prop through the search lists; low) |

## Step 1. The admin opens the Students page and sees every student's name and email, with unfinished checkouts in their own list

- Why here: this is the walking skeleton through the database query, contract, API, web wrapper, mock and page. Every later milestone fills in this page.
- Needs: none.
- Builds on:
  - the admin get twin: `getCourseAsAdmin` in [openapi-v1.yaml](../api/openapi/openapi-v1.yaml), the enrollment include in [admin-courses.repository.ts](../api/src/courses/repositories/admin-courses.repository.ts), and `toAdminEnrollmentResponse` in [courses.mapper.ts](../api/src/courses/courses.mapper.ts);
  - the module twin [admin-enrollments/](../api/src/admin-enrollments/) (controller, service, module);
  - `listCoursesAsAdmin` in the contract, an admin list with no paging;
  - the page twin, [the course page](../web/src/app/admin/(signed-in)/courses/[courseId]/page.tsx) (loader, `ProblemAlert`, page frame);
  - the wrapper twin [admin-courses.api.ts](../web/src/features/admin-courses/api/admin-courses.api.ts);
  - the mock twins [get-course-as-admin.ts](../web/src/mocks/handlers/admin-courses/get-course-as-admin.ts) and the [admin-courses.ts fixtures](../web/src/mocks/fixtures/admin-courses.ts);
  - the admin's browser time zone for the checkout date, from [use-visitor-time-zone.ts](../web/src/features/courses/course-time/use-visitor-time-zone.ts), with `dateOnlyFormatter` in [formatters.ts](../web/src/lib/utils/formatters.ts);
  - `Customer`, `Payment` (one per checkout attempt) and `Enrollment` in [contract.prisma](../api/src/prisma/contract.prisma). Checkout creates the customer before payment, in [checkout.repository.ts](../api/src/checkout/checkout.repository.ts).
- **Sketch:**

```
/admin/students   (no nav yet; reached by URL, like the edit page)
Students (5)                                h1
Sam Ortiz
sam@example.com          … Noa, Lee, Ben, Dana the same way
Unfinished checkouts (1)                    h2
Started a checkout and never paid.          grey help
Tal Ben · tal@example.com · Nov 3, 2026     date appears after hydration
Empty: "Students (0)" and "No students yet."   API failure: the API's message in ProblemAlert.
```

- Test data: a new fixture covering every customer case, created in 1d. It uses the finished sketch's courses and dates from the start, because milestone 6 checks them:
  - several courses, one course, suspended, and un-enrolled only;
  - Tal, with no enrollment;
  - Dana, a plain student whom milestone 4 marks unsubscribed.
  - A new handler, named after the operationId, serves the fixture with `success`, `empty` and `error`.
- Docs in the same commits:
  - 1a adds a row for the new API module to [ARCHITECTURE.md](../ARCHITECTURE.md)'s API modules table, shaped like the `enrollments/` row (`admin-enrollments/` has none to copy);
  - 1e adds the page to [README.md](../README.md)'s *Status*.
- Done when:
  - the API e2e test lists a customer with no enrollment and one with two;
  - journey in `dev:mock`:
    - open `/admin/students` with `success` → five students by name and email, and Tal under Unfinished checkouts;
    - switch to `empty` → "No students yet.";
    - switch to `error` → the API's message.
- Retro:
  - Planned 5 commits (1a to 1e); shipped 5.
  - Owner changes after using the page: not yet recorded.
  - Rule friction: none recorded.

## Step 2. The admin reaches Students and New course from an admin nav on every admin page

- Why here: it needs a page to link to (milestone 1). It is independent of milestones 3 to 7, so it can slip without blocking them.
  - Each admin page keeps its own `main` frame and width; `grep -rn 'max-w' web/src/app/admin` prints them. The layout adds only the header above it.
  - The twins are [site-header.tsx](../web/src/features/site-layout/header/site-header.tsx) and [phone-menu.tsx](../web/src/features/site-layout/header/phone-menu.tsx).
- Needs: 1.
- **Sketch:**

```
Wide, /admin/students (the header scrolls away):
| Embodying Emptiness · Admin              New course  (Students) |
| Students (5) … page as today, its own main and width …          |
Phone:
| Embodying Emptiness · Admin                               [☰]  |
Menu open (cream sheet, 48px rows):
| New course                                                [×]  |
| (Students)                                                      |
Edit or course page: neither link marked.
Public home: | Embodying Emptiness                       (Courses) |
( ) = the current-page pill (2c)
```

- Size: 3 commits (2a to 2c), split in the Status list.
- Approved row texts, written in the commit that makes each true:
  - 2b, [web.md](web.md)'s admin-routes row becomes: "Admin routes will be `app/admin/login` and `app/admin/(signed-in)/`. The `(signed-in)` layout shows the admin header, and gains logout once the login form lands" (*Why* and *Rejected* unchanged).
  - 2c, [course-page.md](course-page.md)'s row "The header shows no scroll shadow and no current-page pill" becomes: "The header shows no scroll shadow, though style guide §7 describes one" | "The wireframe draws none (revisit after use)" | "A shadow now (a browser-side piece watching scroll, about 30 lines plus tests)". The pill moves to this doc's row on marking the current page.
- Done when: journey in `dev:mock`:
  - open the create, edit, course and Students pages → each shows the nav;
  - click Students → the list;
  - at phone width, open the menu → both links.
- Retro:
  - Planned 3 commits (2a to 2c); shipped 3.
  - Owner changes after using the page: not yet recorded.
  - Rule friction: none recorded.

## Step 3. The admin copies the addresses of every student in good standing, by button or by hand from a popup

- Why here: it delivers J1 early, and milestone 4 then narrows the rule. The course page's copy button and its access check use that page's words and enrollment type today, so they become shared first.
- Needs: 1.
- **Sketch:**

```
Students (5)
[ Copy 4 addresses ]  Show addresses          phone: Copy full width, Show addresses under it
Copied 4 addresses. Paste them into Bcc, not To.
Sam Ortiz / sam@example.com
Noa Levi
Lee Park (Suspended)                          grey label; not copied
Ben Shaw                                      un-enrolled; still copied
Dana Cohen
Unfinished checkouts (1) … as in 1
Every student suspended: [ Copy 0 addresses ] (disabled)  Show addresses (disabled)
                         No students in good standing to copy.
Empty: "No students yet." with no Copy and no Show addresses
```

- Size: 5 commits (3a to 3e) in the Status list. The first planning pass (`/plan-create-overview`) said 3; changing the copy's words to props and the course page's Bcc note became their own commit (3c), so the move stays mechanical, and the label got its own slice (3b).
- Test data: milestone 1's fixture, where Lee is suspended, Ben is un-enrolled and Tal has no enrollment.
- Approved row texts, written in the commit that makes each true:
  - 3c, [admin-course-view.md](admin-course-view.md)'s row "The copy button reads" becomes: "The copy button reads "Copy active students' addresses", and its note reads "Copied all 4 active students' addresses. Paste them into Bcc, not To.", with "all" even for one" | existing *Why*, plus "The Bcc sentence comes from the copy this page shares with the Students page, because a paste into To shows every address to every student" | *Rejected* unchanged.
  - 3d, [payments/refunds.md](payments/refunds.md)'s row "Nothing sets `suspendedAt` now" becomes: "Nothing sets `suspendedAt` now. Fulfillment still refunds a suspended buyer's payment, and both admin copies leave a suspended student out; the Students page's copy reads only this column" | "The dispute handler that set it is gone. Whether to keep the column is open; removing it means changing both copies" | "Removing it without deciding".
  - 3e, [admin-course-view.md](admin-course-view.md)'s row "A refused copy shows a red line" becomes: "A refused copy shows a red line: "Couldn't copy the addresses. Your browser blocked the clipboard; click again, or use Show addresses to copy them by hand."" | "The browser rarely refuses, but the owner wants a way that always works; the popup is shared with the Students page ([admin-students-view.md](admin-students-view.md))" | "Only the red line (no way forward if the browser keeps refusing; low)".
- Done when: J1 walked in `dev:mock`, with Dana still in the copy until milestone 4:
  - the button reads "Copy 4 addresses" and copies Sam's, Noa's, Ben's and Dana's addresses;
  - only Lee shows "(Suspended)";
  - the note says Bcc, not To;
  - Show addresses opens the same addresses, already selected, on this page and on the course page;
  - the course page's note after copying also says Bcc, not To.
- Retro:
  - Planned 5 commits (3a to 3e); shipped 5.
  - Owner changes after using the page: not yet recorded.
  - Rule friction: none recorded.

## Step 4. The admin unsubscribes and resubscribes a student, and the copy leaves unsubscribed students out

- Why here: it's the page's one change to data, built on the lists (milestone 1) and the copy rule (milestone 3) it narrows.
- Needs: 1, 3.
- **Sketch:**

```
Students (4)
[ Copy 3 addresses ]  Show addresses             phone: full width
Sam Ortiz / sam@example.com                       [ Unsubscribe ]
Noa Levi                                          [ Unsubscribe ]
Lee Park (Suspended)                              [ Unsubscribe ]
Ben Shaw                                          [ Unsubscribe ]
  ┌ Couldn't … / API detail ┐   ← only after a failed click, under that row
Unsubscribed (1)                                  h2; hidden when empty
Dana Cohen / dana@example.com                     [ Resubscribe ]
Unfinished checkouts (1)  … as today, no buttons
All unsubscribed: Students (0) · "No subscribed students." · no Copy
No students:      "No students yet." · no Unsubscribed section
Phone: each row stacks; the button runs full width under the email.
```

- Size: 7 commits (4a to 4g) in the Status list. The first planning pass (`/plan-create-overview`) said 5. Sharing the customer id check (4c) and the un-enroll button's action steps (4e) each became a mechanical commit, because folding either in pushed its commit past 6 files. The Unsubscribed section and the narrower copy (4b) moved up to second, so something shows on screen early.
- Test data: 4b marks Dana unsubscribed in milestone 1's fixture; 4a only adds `null` for everyone. 4f adds the unsubscribe and resubscribe handlers and a remembered store of the fixture, served under the `rememberedStudents` scenario.
- Approved row text, written in 4b: [admin-course-view.md](admin-course-view.md)'s row "The copy button reads" adds to its *Why*: "Unsubscribed students stay in, because Unsubscribe covers only the Students page's bulk mail ([admin-students-view.md](admin-students-view.md))."
- Done when:
  - J3 then J2 walked in `dev:mock`, by scrolling, since the fixture starts with Dana unsubscribed and milestone 5 adds search;
  - an API e2e test shows a purchase leaves an unsubscribed customer unsubscribed;
  - a failed call shows the API's message.
- Retro:
  - Planned 5 commits in the overview; shipped 7 (4a to 4g).
  - Owner changes after using the page: not yet recorded.
  - Rule friction: the 6-file limit split the shared id check (4c) and the shared action steps (4e) into their own mechanical commits.

## Step 5. The admin finds a student by typing part of their name or email

- Why here: J2 and J3 start from an email reply, so the admin looks for one person. On a phone, scrolling a long list is the slowest part of both journeys.
- Needs: 1 (and 4 for the Unsubscribed list).
- Builds on:
  - the page and its lists: [page.tsx](../web/src/app/admin/(signed-in)/students/page.tsx), [customer-groups.ts](../web/src/features/admin-students/lists/customer-groups.ts), [student-rows.tsx](../web/src/features/admin-students/lists/student-rows.tsx) and [unfinished-checkout-list.tsx](../web/src/features/admin-students/lists/unfinished-checkout-list.tsx);
  - the Copy block, [copy-addresses.tsx](../web/src/features/copy-addresses/copy-addresses.tsx), which the search narrows to the matching students;
  - the time zone picker's search, [matches-time-zone-query.ts](../web/src/features/admin-courses/schedule/time-zone-picker/matches-time-zone-query.ts), the nearest twin.
- **Sketch:**

```
Students (4)                               h1, total; never follows the search
Search by name or email                    visible label (words set in 5c)
[ dana                               ]     full width on phones
[ Copy 3 addresses ]  Show addresses       "Copy 1 matching address" while a search is on
                                           (no Students rows match: nothing here)
Unsubscribed (1)                           total
Dana Cohen / dana@example.com   [ Resubscribe ]
                                           Unfinished checkouts: hidden, no match
--- "zzz" ---
Students (4) · box · Copy 3 addresses
No one matches “zzz”.
--- no students at all ---
Students (0) · No students yet. · (no box, no Copy) · Unfinished checkouts (n)
```

- Size: 3 commits (5a to 5c) in the Status list. The first planning pass (`/plan-create-overview`) said 2. Moving the two student sections out of the page became its own mechanical commit (5b), so the search commit's diff shows only new behaviour.
- Test data: milestone 1's fixture, with Dana unsubscribed from 4b. The browser test uses 4f's remembered store. No new fixture.
- Done when: journey in `dev:mock` with `success`:
  - type "dana" → only Dana, in Unsubscribed;
  - type "TAL@" → only Tal, under Unfinished checkouts;
  - type "zzz" → the no-match line;
  - clear the box → every list;
  - the Copy button reads "Copy 3 addresses" with the box empty, "Copy 1 matching address" for "sam", and hides for "dana".
- Retro:
  - Planned 3 commits (5a to 5c); shipped 3.
  - Owner changes after using the page: not yet recorded.
  - Rule friction: none recorded.

## Step 6. The admin sees each student's course count, last enrolled date and courses, newest first

- Why here: the sort in milestone 7 orders by the count and date this milestone shows. It uses data the list answer carries from milestone 1, so it is web only.
- Needs: 1.
- Builds on:
  - the rows, [student-rows.tsx](../web/src/features/admin-students/lists/student-rows.tsx), shared by the Students and Unsubscribed lists;
  - the checkout date's browser-zone pattern in [unfinished-checkout-list.tsx](../web/src/features/admin-students/lists/unfinished-checkout-list.tsx), with [use-visitor-time-zone.ts](../web/src/features/courses/course-time/use-visitor-time-zone.ts);
  - the access word from [student-access.ts](../web/src/features/student-access/student-access.ts);
  - the contract's `AdminCustomer.enrollments`, newest first, pinned by the repository's integration test "gives every enrollment with its course and its three times".
- Size: 3 commits (6a to 6c) in the Status list. The first planning pass said 2; sharing the date format became its own mechanical commit (6a), because the format is copied in two files today and 6b would add a third.
- Test data: milestone 1's fixture, which already has Sam's three courses, Lee's suspended and Ben's un-enrolled enrollment. No new fixture.
- Done when: journey in `dev:mock` with `success`:
  - open `/admin/students` → Sam reads "3 courses" and "Last enrolled Nov 9, 2026", and Lee "1 course" and "Last enrolled Oct 30, 2026";
  - open Sam's count → his three courses, newest first;
  - open Lee's → "Suspended" in grey after the day;
  - narrow to phone width → each row stacks, with the count and date under the name.
- Retro:
  - Planned 3 commits (6a to 6c); shipped 3.
  - Owner changes after using the page: not yet recorded.
  - Rule friction: none recorded.

## Step 7. The admin sorts both student lists by newest enrolled, most courses, name or good standing

- Why here: two of its four orders read milestone 6's count and date, so the admin sees why a row sits where it does. Good standing first reads milestone 3's check. The course page's sort menu names that page's four orders today, so it becomes shared first.
- Needs: 1, 3, 6 (and 4 for the Unsubscribed list).
- Builds on:
  - the course page's menu and order, [student-order-menu.tsx](../web/src/features/admin-courses/course-view/students/sort/student-order-menu.tsx) and [students-in-order.ts](../web/src/features/admin-courses/course-view/students/sort/students-in-order.ts), whose rank-then-newest shape the Students page copies;
  - the page and its lists, [page.tsx](../web/src/app/admin/(signed-in)/students/page.tsx) and [searchable-student-lists.tsx](../web/src/features/admin-students/search/searchable-student-lists.tsx);
  - the good standing check, [student-standing.ts](../web/src/features/admin-students/standing/student-standing.ts);
  - the newest enrollment read in [student-rows.tsx](../web/src/features/admin-students/lists/student-rows.tsx).
- **Sketch:**

```
Students (4)                       Sort by [ Newest enrolled first ▾ ]
Search by name or email
[                                    ]
[ Copy 3 addresses ]  Show addresses
Sam · Noa · Lee (Suspended) · Ben
Unsubscribed (1)  — same order
Dana
Unfinished checkouts (1) — newest checkout first, always
Menu: Newest enrolled first · Most courses first · Name A–Z · Good standing first
Name A–Z: Ben · Lee · Noa · Sam     Good standing first: Sam · Noa · Ben · Lee
Phone: heading, then "Sort by" and the menu on the next line.
Empty: "Students (0)", "No students yet.", no menu, no box, no Copy.
```

- Size: 3 commits (7a to 7c) in the Status list, as the overview planned.
- Test data: milestone 1's fixture, unchanged. Only Sam has more than one course, so in `dev:mock` Most courses first looks like the default; the order function's unit tests prove the difference with their own customers.
- Design notes *(temporary)*:
  - The order state lives in a new browser-side overview, which owns the h1 so the menu sits beside it. The page keeps the load, `connection()` and the frame.
  - The overview sorts all students once, before the search lists split them, so the search code stays as is.
  - The rank-then-newest comparer is written again, not shared with the course page: the shared part is one `||` expression over different types.
  - No new browser test:
    - jsdom drives Base UI's select, as the course page's tests do;
    - the course page's spec already proves the shared menu fits a 400px phone;
    - Next keeps browser state through `refresh()` ([use-router docs](../web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md)), which the search spec already shows for this page.
- Flow *(temporary)*:

```
Admin opens /admin/students
└── page loads customers, splits students / unfinished        existing (1d)
    └── overview: heading + menu, order = newest              7c (default from 7b)
        ├── no students → "No students yet.", no menu          existing, 7c
        └── students put in the chosen order                   7b
            └── search lists filter, order kept                existing (5c)
                ├── Students rows + Copy, shown order          existing, 7c wiring
                ├── Unsubscribed rows                          existing
                └── Unfinished checkouts, newest checkout      existing (1e)
Admin picks an order                                           7a (shared), 7c
└── lists re-render; Unsubscribe's refresh keeps it; reload resets
```

- Done when: journey in `dev:mock` with `success`:
  - open `/admin/students` → Sam first;
  - pick Most courses first → Sam (3) first, then the rest newest enrolled first;
  - pick Name A–Z → Ben, Lee, Noa, Sam;
  - pick Good standing first → Lee last;
  - Unfinished checkouts keep their order throughout;
  - Unsubscribe Sam → the chosen order stays;
  - reload → back to Newest enrolled first.

## Open questions

- None.

## Out of scope

- The admin login form and logout. The nav has no Sign out until the login form lands.
- An admin course list.
- Sending bulk email from the server, a newsletter, and an unsubscribe link in emails ([future-milestones.md](future-milestones.md) *Newsletter signup*).
- A CSV export. The client sends from a mail app, not a mail service.
- Copying unfinished-checkout addresses.
- An Undo note after Unsubscribe.
- Filters by status or course.
- Showing unsubscribed status on the course page.
- Splitting the copy into batches for a mail app's recipient limit. Revisit when the list nears the app's per-message limit.
