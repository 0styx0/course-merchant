import { createAdminSessionSuccess } from "@/mocks/handlers/admin-auth/create-admin-session";
import msw from "next/experimental/testmode/playwright/msw.js";

const { test, expect } = msw;

test.use({
  mswHandlers: [[createAdminSessionSuccess], { scope: "test" }],
});

// jsdom keeps no cookie jar and follows no redirect, so only a real browser
// shows the login cookie arriving with its protections and the admin landing
// on New course. The name repeats ADMIN_SESSION_COOKIE_NAME, which imports
// `next/headers` and so can't load in a spec.
const ADMIN_SESSION_COOKIE_NAME = "__Host-admin_session";

test("signing in through the form lands on New course and sets a protected login cookie", async ({
  page,
}) => {
  await page.goto("/admin/login");

  await page.getByLabel("Email").fill("owner@example.com");
  await page.getByLabel("Password").fill("correct horse battery staple");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/admin\/courses\/new$/);
  await expect(
    page.getByRole("heading", { name: "New course", level: 1 }),
  ).toBeVisible();

  const cookies = await page.context().cookies();
  const loginCookie = cookies.find(
    (cookie) => cookie.name === ADMIN_SESSION_COOKIE_NAME,
  );
  expect(loginCookie).toMatchObject({
    value: "mock-admin-session-token",
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
  });
  expect(loginCookie?.expires).toBeGreaterThan(Date.now() / 1000);
});
