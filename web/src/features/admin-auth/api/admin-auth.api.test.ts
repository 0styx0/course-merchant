import { http, HttpResponse } from "msw";
import { redirect } from "next/navigation";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";
import {
  createAdminSessionInvalidCredentials,
  createAdminSessionUrl,
} from "@/mocks/handlers/admin-auth/create-admin-session";
import {
  deleteCurrentAdminSessionNoProblemBody,
  deleteCurrentAdminSessionSuccess,
  deleteCurrentAdminSessionUnauthorized,
  deleteCurrentAdminSessionUrl,
} from "@/mocks/handlers/admin-auth/delete-current-admin-session";
import { ApiAnswerWithoutProblemError } from "@/lib/api/to-result";
import {
  createAdminSession,
  deleteCurrentAdminSession,
} from "./admin-auth.api";

// A 401 would redirect through this; the test proves the call leaves it alone.
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

describe("createAdminSession", () => {
  it("sends the email and password exactly as typed", async () => {
    let sentBody: unknown;
    server.use(
      http.post(createAdminSessionUrl, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(
          { token: "t", absoluteExpiresAt: "2030-01-01T00:00:00.000Z" },
          { status: 201 },
        );
      }),
    );

    await createAdminSession(" Ada@Example.com ", " Pa ss ");

    expect(sentBody).toEqual({
      email: " Ada@Example.com ",
      password: " Pa ss ",
    });
  });

  it("returns the API's problem as a failure", async () => {
    server.use(createAdminSessionInvalidCredentials);

    await expect(createAdminSession("ada@example.com", "x")).resolves.toEqual({
      state: "failure",
      error: {
        title: "Invalid credentials",
        detail: "The email or password is wrong.",
        code: "INVALID_CREDENTIALS",
      },
    });
  });
});

describe("deleteCurrentAdminSession", () => {
  it("sends a DELETE with the token as a Bearer header", async () => {
    let sentRequest: Request | undefined;
    server.use(
      http.delete(deleteCurrentAdminSessionUrl, ({ request }) => {
        sentRequest = request;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await deleteCurrentAdminSession({ token: "tok" });

    expect(sentRequest?.method).toBe("DELETE");
    expect(sentRequest?.headers.get("Authorization")).toBe("Bearer tok");
  });

  it("returns a success for a 204", async () => {
    server.use(deleteCurrentAdminSessionSuccess);

    await expect(deleteCurrentAdminSession({ token: "tok" })).resolves.toEqual({
      state: "success",
      data: undefined,
    });
  });

  it("returns UNAUTHORIZED as a failure and leaves the redirect to the caller", async () => {
    server.use(deleteCurrentAdminSessionUnauthorized);

    await expect(
      deleteCurrentAdminSession({ token: "tok" }),
    ).resolves.toMatchObject({
      state: "failure",
      error: { code: "UNAUTHORIZED" },
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("throws when the API answers an error with no problem body", async () => {
    server.use(deleteCurrentAdminSessionNoProblemBody);

    await expect(deleteCurrentAdminSession({ token: "tok" })).rejects.toThrow(
      ApiAnswerWithoutProblemError,
    );
  });
});
