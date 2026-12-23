import msw from "next/experimental/testmode/playwright/msw.js";

const { test, expect } = msw;

// jsdom follows no redirect, so only a real browser shows a signed-out admin
// sent through the Next server to the login page, with the asked-for page in
// the address.

test("opening Students with no login cookie lands on the login page", async ({
  page,
}) => {
  await page.goto("/admin/students");

  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fstudents$/);
  await expect(page.getByLabel("Email")).toBeVisible();
});
