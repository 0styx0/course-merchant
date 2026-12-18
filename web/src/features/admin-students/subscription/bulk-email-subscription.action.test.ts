import { http } from "msw";
import { refresh } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { bulkEmailUnsubscriptionUrl } from "@/mocks/handlers/admin-students/unsubscribe-customer-from-bulk-email";
import { resubscribeCustomerToBulkEmailHandlers } from "@/mocks/handlers/admin-students/resubscribe-customer-to-bulk-email";
import { unsubscribeCustomerFromBulkEmailHandlers } from "@/mocks/handlers/admin-students/unsubscribe-customer-from-bulk-email";
import { problemResponse } from "@/mocks/problem-response";
import { server } from "@/mocks/server";

import {
  resubscribeToBulkEmailAction,
  unsubscribeFromBulkEmailAction,
} from "./bulk-email-subscription.action";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const customerId = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const expectedPath = `/v1/admin/customers/${customerId}/bulk-email-unsubscription`;

const invalidIdFailure = {
  state: "failure",
  error: {
    title: "Validation failed",
    detail: "The student id is not valid.",
    code: "VALIDATION_FAILED",
  },
};

type Direction = {
  name: string;
  run: (
    customerId: string,
  ) => ReturnType<typeof unsubscribeFromBulkEmailAction>;
  method: "post" | "delete";
  handlers: typeof unsubscribeCustomerFromBulkEmailHandlers;
};

const directions: Direction[] = [
  {
    name: "unsubscribeFromBulkEmailAction",
    run: unsubscribeFromBulkEmailAction,
    method: "post",
    handlers: unsubscribeCustomerFromBulkEmailHandlers,
  },
  {
    name: "resubscribeToBulkEmailAction",
    run: resubscribeToBulkEmailAction,
    method: "delete",
    handlers: resubscribeCustomerToBulkEmailHandlers,
  },
];

function captureRequests(direction: Direction) {
  const sent = { urls: [] as string[] };
  server.use(
    http[direction.method](bulkEmailUnsubscriptionUrl, ({ request }) => {
      sent.urls.push(new URL(request.url).pathname);
      return new Response(null, { status: 204 });
    }),
  );
  return sent;
}

beforeEach(() => {
  vi.mocked(refresh).mockClear();
});

describe.each(directions)("$name", (direction) => {
  it("sends its request to the bulk-email-unsubscription address, refreshes once and succeeds", async () => {
    const sent = captureRequests(direction);

    await expect(direction.run(customerId)).resolves.toEqual({
      state: "success",
      data: null,
    });

    expect(sent.urls).toEqual([expectedPath]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("refuses a malformed id without a request or a refresh", async () => {
    const sent = captureRequests(direction);

    await expect(direction.run("not-a-uuid")).resolves.toEqual(
      invalidIdFailure,
    );

    expect(sent.urls).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns the API's title and detail for an unknown customer, without a refresh", async () => {
    server.use(direction.handlers.notFound);

    await expect(direction.run(customerId)).resolves.toEqual({
      state: "failure",
      error: {
        title: "Customer not found",
        detail: `No customer exists with ID ${customerId}.`,
        code: "CUSTOMER_NOT_FOUND",
      },
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns the API's title and detail for a server error, without a refresh", async () => {
    // Words found nowhere in the app, so only a pass-through can return them.
    const serverProblem = {
      title: "Server error seen only in this test",
      detail: "Detail seen only in this test.",
      code: "INTERNAL_SERVER_ERROR",
    };
    server.use(
      http[direction.method](bulkEmailUnsubscriptionUrl, () =>
        problemResponse(500, serverProblem),
      ),
    );

    await expect(direction.run(customerId)).resolves.toEqual({
      state: "failure",
      error: serverProblem,
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});
