import { getCourseAsAdminHandlers } from "@/mocks/handlers/admin-courses/get-course-as-admin";
import { updateCourseHandlers } from "@/mocks/handlers/admin-courses/update-course";
import { listCustomersAsAdminHandlers } from "@/mocks/handlers/admin-students/list-customers-as-admin";
import { unsubscribeCustomerFromBulkEmailHandlers } from "@/mocks/handlers/admin-students/unsubscribe-customer-from-bulk-email";
import msw from "next/experimental/testmode/playwright/msw.js";
import { openFormPage } from "../admin-courses/open-form-page";
import { makeAdminLoginStorageState } from "./admin-login-storage-state";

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

test.describe("with a login cookie the API no longer accepts", () => {
  test.use({
    storageState: makeAdminLoginStorageState(),
    mswHandlers: [[listCustomersAsAdminHandlers.success], { scope: "test" }],
  });

  // jsdom can't run a Server Action, so only a browser shows its redirect
  // reach the router while the button shows none of its "threw" words.
  // Resubscribe and Un-enroll run through the same hook, so one button stands
  // for all three.
  test("pressing Unsubscribe lands on the login page with no error words", async ({
    page,
    msw,
  }) => {
    msw.use(unsubscribeCustomerFromBulkEmailHandlers.unauthorized);
    await page.goto("/admin/students");

    await page.getByRole("button", { name: "Unsubscribe Sam Ortiz" }).click();

    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(
      page.getByText(/Couldn't unsubscribe|didn't reach the server/),
    ).toHaveCount(0);
  });
});

test.describe("saving a course with a login cookie the API no longer accepts", () => {
  test.use({ storageState: makeAdminLoginStorageState() });

  // jsdom can't run a Server Action, so only a browser shows the save
  // action's redirect reach the router and open the login page. The unit tests
  // in use-save-edited-course.test.ts and create-course-form.image-upload.test.tsx
  // show the form adds no error words. Create, retry and upload redirect the
  // same way, so the edit page's save stands for all of them.
  test("pressing Save changes with an expired login lands on the login page", async ({
    page,
    msw,
  }) => {
    msw.use(
      getCourseAsAdminHandlers.success,
      updateCourseHandlers.unauthorized,
    );
    await openFormPage(
      page,
      "/admin/courses/3f0c1c1e-8f4e-4c3e-9a57-0d6a4f0b9a11/edit",
    );

    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByLabel("Email")).toBeVisible();
  });
});
