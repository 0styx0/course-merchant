import { HttpResponse } from "msw";
import { refresh } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { draftedAdminCourse } from "@/mocks/fixtures/admin-courses";
import {
  updateCourseError,
  updateCourseSuccess,
  updateCourseUrl,
  updateCourseValidationFailed,
} from "@/mocks/handlers/admin-courses/update-course";
import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import { defineActionLoginRedirectTests } from "@/test/sign-in/define-action-login-redirect-tests";

import {
  captureBody,
  courseId,
  loadedPrices,
  loadedSchedule,
  validValues,
} from "./save-edited-details.action.fixtures";
import { saveEditedDetailsAction } from "./save-edited-details.action";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// `defineActionLoginRedirectTests` makes it throw, as the real `redirect` does to stop the action.
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const TOKEN = "secret-admin-token";

describe("saveEditedDetailsAction", () => {
  beforeEach(() => {
    vi.mocked(refresh).mockClear();
    stubAdminLoginCookie(TOKEN);
    server.use(updateCourseSuccess);
  });

  it("refreshes the page once after the API stores the course", async () => {
    await saveEditedDetailsAction(
      courseId,
      validValues,
      loadedSchedule,
      loadedPrices,
    );

    expect(refresh).toHaveBeenCalledOnce();
  });

  it("refreshes nothing when the API refuses the course", async () => {
    server.use(updateCourseValidationFailed);

    const result = await saveEditedDetailsAction(
      courseId,
      validValues,
      loadedSchedule,
      loadedPrices,
    );

    expect(result).toMatchObject({ state: "failure" });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes nothing when the course id or values fail the check", async () => {
    const badIdResult = await saveEditedDetailsAction(
      "not-a-uuid",
      validValues,
      loadedSchedule,
      loadedPrices,
    );
    const badValuesResult = await saveEditedDetailsAction(
      courseId,
      { ...validValues, name: "  " },
      loadedSchedule,
      loadedPrices,
    );

    expect(badIdResult).toMatchObject({ state: "failure" });
    expect(badValuesResult).toMatchObject({ state: "failure" });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("sends the checked values to the course's id", async () => {
    const sent = captureBody();

    await expect(
      saveEditedDetailsAction(
        courseId,
        validValues,
        loadedSchedule,
        loadedPrices,
      ),
    ).resolves.toEqual({ state: "success", data: { courseId } });

    expect(sent.id).toBe(courseId);
    expect(sent.body).toEqual({
      name: "React Fundamentals",
      summary: "Learn React.",
      description: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Hi" }] },
        ],
      },
      contentUrl: "https://example.com/course",
      status: "published",
      schedule: {
        startTime: "2020-01-01T14:00:00Z",
        endTime: "2020-01-01T22:00:00Z",
        timeZone: "America/New_York",
      },
      prices: loadedPrices.inEffect,
    });
  });

  it("sends the status from the values", async () => {
    const sent = captureBody();

    await saveEditedDetailsAction(
      courseId,
      { ...validValues, status: "archived" },
      loadedSchedule,
      loadedPrices,
    );

    expect(sent.body).toMatchObject({ status: "archived" });
  });

  it("refuses a status the API doesn't know without calling the API", async () => {
    const sent = captureBody();

    const result = await saveEditedDetailsAction(
      courseId,
      // @ts-expect-error a caller can send any value to a Server Action
      { ...validValues, status: "hidden" },
      loadedSchedule,
      loadedPrices,
    );

    expect(sent.calls).toBe(0);
    expect(result).toMatchObject({
      state: "failure",
      error: { fieldErrors: [{ path: "status" }] },
    });
  });

  it("refuses an invalid course id without calling the API", async () => {
    const sent = captureBody();

    const result = await saveEditedDetailsAction(
      "not-a-uuid",
      validValues,
      loadedSchedule,
      loadedPrices,
    );

    expect(sent.calls).toBe(0);
    expect(result).toEqual({
      state: "failure",
      error: {
        problem: {
          title: "Validation failed",
          detail: "The course id is not valid.",
          code: "VALIDATION_FAILED",
        },
        fieldErrors: [],
      },
    });
  });

  it("refuses invalid values without calling the API", async () => {
    const sent = captureBody();

    const result = await saveEditedDetailsAction(
      courseId,
      { ...validValues, name: "  " },
      loadedSchedule,
      loadedPrices,
    );

    expect(sent.calls).toBe(0);
    expect(result).toMatchObject({
      state: "failure",
      error: {
        problem: { code: "VALIDATION_FAILED" },
        fieldErrors: [{ path: "name", message: "Enter a course name." }],
      },
    });
  });

  it("maps the API's field errors to form paths", async () => {
    server.use(updateCourseValidationFailed);

    await expect(
      saveEditedDetailsAction(
        courseId,
        validValues,
        loadedSchedule,
        loadedPrices,
      ),
    ).resolves.toMatchObject({
      state: "failure",
      error: {
        problem: { code: "VALIDATION_FAILED" },
        fieldErrors: [
          {
            path: "schedule.endTimeOfDay",
            message: "End time must be after start time.",
          },
        ],
      },
    });
  });

  it("returns the API's own title and detail for a server error", async () => {
    server.use(updateCourseError);

    await expect(
      saveEditedDetailsAction(
        courseId,
        validValues,
        loadedSchedule,
        loadedPrices,
      ),
    ).resolves.toEqual({
      state: "failure",
      error: {
        problem: {
          title: "Internal server error",
          detail:
            "We couldn't save this course right now. Please try again later.",
          code: "INTERNAL_SERVER_ERROR",
        },
        fieldErrors: [],
      },
    });
  });
});

describe("saveEditedDetailsAction sign-in check", () => {
  beforeEach(() => vi.mocked(refresh).mockClear());

  defineActionLoginRedirectTests({
    apiRequest: {
      method: "put",
      url: updateCourseUrl,
      makeSuccessResponse: () => HttpResponse.json(draftedAdminCourse),
    },
    callAction: () =>
      saveEditedDetailsAction(
        courseId,
        validValues,
        loadedSchedule,
        loadedPrices,
      ),
    callActionWithJunkInput: () =>
      saveEditedDetailsAction(
        "not-a-uuid",
        { ...validValues, name: "  " },
        loadedSchedule,
        loadedPrices,
      ),
    expectAfterUnauthorizedRedirect: () =>
      expect(refresh).not.toHaveBeenCalled(),
  });
});
