import { listCustomersAsAdminHandlers } from "@/mocks/handlers/admin-students/list-customers-as-admin";
import { makeRememberedCustomers } from "@/mocks/handlers/admin-students/remembered-customers";
import { makeRememberedListHandler } from "@/mocks/handlers/admin-students/list-customers-as-admin";
import { makeRememberedUnsubscribeHandler } from "@/mocks/handlers/admin-students/unsubscribe-customer-from-bulk-email";
import { makeRememberedResubscribeHandler } from "@/mocks/handlers/admin-students/resubscribe-customer-to-bulk-email";
import msw from "next/experimental/testmode/playwright/msw.js";
import { makeAdminLoginStorageState } from "../admin-auth/admin-login-storage-state";

const { test, expect } = msw;

test.use({
  storageState: makeAdminLoginStorageState(),
  timezoneId: "Pacific/Auckland",
  mswHandlers: [[listCustomersAsAdminHandlers.success], { scope: "test" }],
});

// Unit tests can't show a real server render hydrating in a browser zone that
// differs from UTC: the date appears only after hydration, and a mismatch only
// warns in the console.
test("dates an unfinished checkout in the admin's own day, with no hydration warning", async ({
  page,
}) => {
  const hydrationWarnings: string[] = [];
  page.on("console", (message) => {
    if (/hydrat/i.test(message.text())) {
      hydrationWarnings.push(message.text());
    }
  });

  await page.goto("/admin/students");

  // Tal's checkout started 2026-11-03 16:00 UTC: Nov 4 in Auckland.
  await expect(
    page.getByRole("listitem").filter({ hasText: "Tal Ben" }),
  ).toHaveText("Tal Ben · tal@example.com · Nov 4, 2026");
  expect(hydrationWarnings).toEqual([]);
});

// jsdom can't run a Server Action or Next's refresh, so only a browser shows the row move after the click.
test("moves Sam to Unsubscribed and drops the Copy count after Unsubscribe", async ({
  page,
  msw,
}) => {
  const store = makeRememberedCustomers();
  msw.use(
    makeRememberedListHandler(store),
    makeRememberedUnsubscribeHandler(store),
  );
  await page.goto("/admin/students");
  await expect(
    page.getByRole("button", { name: "Copy 3 addresses" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Unsubscribe Sam Ortiz" }).click();

  await expect(
    page.getByRole("button", { name: "Resubscribe Sam Ortiz" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Copy 2 addresses" }),
  ).toBeVisible();
});

// jsdom can't run a Server Action or Next's refresh, so only a browser shows the search text survive the reload that moves Dana.
test("keeps the typed search and lists Dana under Students after Resubscribe", async ({
  page,
  msw,
}) => {
  const store = makeRememberedCustomers();
  msw.use(
    makeRememberedListHandler(store),
    makeRememberedUnsubscribeHandler(store),
    makeRememberedResubscribeHandler(store),
  );
  await page.goto("/admin/students");
  // Tal's checkout date appears only after hydration, so typing now reaches React.
  await expect(
    page.getByRole("listitem").filter({ hasText: "Tal Ben" }),
  ).toContainText("2026");
  const searchBox = page.getByLabel("Search by name or email");
  await searchBox.fill("dana");
  await expect(page.getByRole("button", { name: /^Copy/ })).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Students (4)" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Resubscribe Dana Cohen" }).click();

  await expect(
    page.getByRole("heading", { name: "Students (5)" }),
  ).toBeVisible();
  await expect(searchBox).toHaveValue("dana");
  await expect(
    page.getByRole("button", { name: "Copy 1 matching address" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: "Students (5)" })
      .getByText("Dana Cohen", { exact: true }),
  ).toBeVisible();
});

// jsdom doesn't toggle a <details> from the keyboard; the browser does.
test("opens and closes a student's course count from the keyboard", async ({
  page,
}) => {
  await page.goto("/admin/students");
  const samsRow = page.getByRole("listitem").filter({ hasText: "Sam Ortiz" });
  const samsFirstCourse = samsRow.getByText(/^React Fundamentals/);

  await samsRow.getByText("3 courses", { exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(samsFirstCourse).toBeVisible();

  await page.keyboard.press("Space");
  await expect(samsFirstCourse).toBeHidden();
});
