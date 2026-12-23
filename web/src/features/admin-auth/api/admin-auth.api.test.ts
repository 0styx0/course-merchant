import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";
import {
  createAdminSessionInvalidCredentials,
  createAdminSessionUrl,
} from "@/mocks/handlers/admin-auth/create-admin-session";
import { createAdminSession } from "./admin-auth.api";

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
