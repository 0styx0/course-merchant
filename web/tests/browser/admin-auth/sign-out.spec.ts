import { ADMIN_SESSION_COOKIE_NAME } from "@/features/admin-auth/session-cookie/admin-session-cookie-name";
import { createAdminSessionSuccess } from "@/mocks/handlers/admin-auth/create-admin-session";
import { deleteCurrentAdminSessionHandlers } from "@/mocks/handlers/admin-auth/delete-current-admin-session";
import msw from "next/experimental/testmode/playwright/msw.js";
import type { Page } from "@playwright/test";

const { test, expect } = msw;

test.use({
  viewport: { width: 400, height: 800 },
  mswHandlers: [
    [createAdminSessionSuccess, deleteCurrentAdminSessionHandlers.success],
    { scope: "test" },
  ],
});

// jsdom keeps no cookie jar and follows no redirect, so only a real browser
// shows the login cookie leaving the browser (it goes only when the delete
// repeats the options the cookie was set with) and the admin landing on the
// login page. The spec signs in through the form so the cookie comes from the
// real sign-in code, not a hand-built copy of its options. That the action
// calls the API to end the login is covered by sign-out.action.test.ts.

async function signInThroughForm(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("owner@example.com");
  await page.getByLabel("Password").fill("correct horse battery staple");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/new$/);
}

async function readLoginCookie(page: Page) {
  const cookies = await page.context().cookies();
  return cookies.find((cookie) => cookie.name === ADMIN_SESSION_COOKIE_NAME);
}

test("pressing Sign out in the phone sheet removes the login cookie and keeps Students behind the login page", async ({
  page,
}) => {
  await signInThroughForm(page);
  expect(await readLoginCookie(page)).toBeDefined();

  await page.getByRole("button", { name: "Menu" }).click();
  await page
    .getByRole("dialog", { name: "Menu" })
    .getByRole("button", { name: "Sign out" })
    .click();

  await expect(page).toHaveURL(/\/admin\/login$/);
  expect(await readLoginCookie(page)).toBeUndefined();

  await page.goto("/admin/students");

  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fstudents$/);
});
