import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { bearer, logInAsAdmin } from "@/test/admin-fixtures.js";
import { createCourseOnSale, createCustomer } from "@/test/course-fixtures.js";
import { instant } from "@/test/test-helpers.js";
import type { ListAdminCustomersResponse } from "types.js";
import {
  createE2eApp,
  httpServer,
  type TypedResponse,
} from "../e2e-helpers.js";

const UNKNOWN_ID = "123e4567-e89b-12d3-a456-426614174000";

describe("/v1/admin/customers/:customerId/bulk-email-unsubscription (e2e)", () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await createE2eApp();
  });

  beforeEach(async () => {
    token = await logInAsAdmin(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const unsubscribe = (customerId: string) =>
    request(httpServer(app))
      .post(`/v1/admin/customers/${customerId}/bulk-email-unsubscription`)
      .set("Authorization", bearer(token));

  const resubscribe = (customerId: string) =>
    request(httpServer(app))
      .delete(`/v1/admin/customers/${customerId}/bulk-email-unsubscription`)
      .set("Authorization", bearer(token));

  async function listedCustomer(customerId: string) {
    const response: TypedResponse<ListAdminCustomersResponse> = await request(
      httpServer(app),
    )
      .get("/v1/admin/customers")
      .set("Authorization", bearer(token))
      .expect(200);

    return response.body.customers.find(
      (customer) => customer.id === customerId,
    );
  }

  async function listedUnsubscribedAt(customerId: string) {
    return (await listedCustomer(customerId))?.bulkEmailUnsubscribedAt;
  }

  describe("POST", () => {
    it("unsubscribes a customer with no enrollment and the list shows the time", async () => {
      const customer = await createCustomer({});

      await unsubscribe(customer.id).expect(204);

      expect(await listedUnsubscribedAt(customer.id)).toMatch(
        /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/,
      );
    });

    it("answers a repeat call with 204 and keeps the first time", async () => {
      const customer = await createCustomer({});
      await unsubscribe(customer.id).expect(204);
      const first = await listedUnsubscribedAt(customer.id);

      await unsubscribe(customer.id).expect(204);

      expect(await listedUnsubscribedAt(customer.id)).toBe(first);
    });

    it("leaves the time in place when the customer enrolls in a free course", async () => {
      const { course } = await createCourseOnSale(0);
      const customer = await createCustomer({
        email: "ada@example.com",
        bulkEmailUnsubscribedAt: instant("2026-11-01T12:00:00Z"),
      });

      await request(httpServer(app))
        .post("/v1/checkout-sessions")
        .send({
          courseId: course.id,
          customer: { name: "Ada Lovelace", email: "ada@example.com" },
        })
        .expect(200);

      expect(await listedCustomer(customer.id)).toMatchObject({
        bulkEmailUnsubscribedAt: "2026-11-01T12:00:00Z",
        enrollments: [{ course: { id: course.id } }],
      });
    });
  });

  describe("DELETE", () => {
    it("resubscribes a customer and the list shows no time", async () => {
      const customer = await createCustomer({
        bulkEmailUnsubscribedAt: instant("2026-11-01T12:00:00Z"),
      });

      await resubscribe(customer.id).expect(204);

      expect(await listedUnsubscribedAt(customer.id)).toBeNull();
    });

    it("answers 204 for a customer who never unsubscribed and changes nothing", async () => {
      const customer = await createCustomer({});

      await resubscribe(customer.id).expect(204);

      expect(await listedUnsubscribedAt(customer.id)).toBeNull();
    });
  });

  describe.each([
    ["POST", unsubscribe],
    ["DELETE", resubscribe],
  ])("%s", (_verb, sendRequest) => {
    it("answers 404 CUSTOMER_NOT_FOUND for an unknown customer", async () => {
      const response = await sendRequest(UNKNOWN_ID).expect(404);

      expect(response.body).toEqual({
        title: "Customer not found",
        detail: `No customer exists with ID ${UNKNOWN_ID}.`,
        code: "CUSTOMER_NOT_FOUND",
      });
    });

    it("answers 400 INVALID_CUSTOMER_ID for a malformed id", async () => {
      const response = await sendRequest("not-a-uuid").expect(400);

      expect(response.body).toMatchObject({
        title: "Invalid customer ID",
        code: "INVALID_CUSTOMER_ID",
        detail: "'not-a-uuid' is not a valid customer identifier.",
      });
    });
  });

  it.each(["post", "delete"] as const)(
    "answers 401 to %s without a token",
    async (verb) => {
      await request(httpServer(app))
        [verb](`/v1/admin/customers/${UNKNOWN_ID}/bulk-email-unsubscription`)
        .expect(401);
    },
  );
});
