import { describe, expect, it, vi } from "vitest";

import { AdminCustomersController } from "@/admin-customers/admin-customers.controller.js";
import {
  AdminCustomersService,
  type BulkEmailSubscriptionOutcome,
} from "@/admin-customers/admin-customers.service.js";
import { ApiException } from "@/common/errors/api.exception.js";
import { ErrorCode } from "@/common/errors/error-codes.js";
import { asDependency, type MockMethods } from "@/test/test-helpers.js";
import type { ListAdminCustomersResponse } from "types.js";

describe("AdminCustomersController", () => {
  it("answers with the customers the service lists", async () => {
    const answer: ListAdminCustomersResponse = {
      customers: [
        {
          id: "8b0e1f5c-0000-4000-8000-000000000001",
          name: "Ada Lovelace",
          email: "ada@example.com",
          latestCheckoutStartedAt: null,
          bulkEmailUnsubscribedAt: null,
          enrollments: [],
        },
      ],
    };
    const service: MockMethods<AdminCustomersService, "listCustomers"> = {
      listCustomers: vi
        .fn<AdminCustomersService["listCustomers"]>()
        .mockResolvedValue(answer),
    };
    const controller = new AdminCustomersController(asDependency(service));

    await expect(controller.listCustomers()).resolves.toBe(answer);
  });

  describe("bulk email subscription", () => {
    const customerId = "8b0e1f5c-0000-4000-8000-000000000002";

    function makeController(outcome: BulkEmailSubscriptionOutcome) {
      const service: MockMethods<
        AdminCustomersService,
        "unsubscribeFromBulkEmail" | "resubscribeToBulkEmail"
      > = {
        unsubscribeFromBulkEmail: vi
          .fn<AdminCustomersService["unsubscribeFromBulkEmail"]>()
          .mockResolvedValue(outcome),
        resubscribeToBulkEmail: vi
          .fn<AdminCustomersService["resubscribeToBulkEmail"]>()
          .mockResolvedValue(outcome),
      };

      return {
        service,
        controller: new AdminCustomersController(asDependency(service)),
      };
    }

    it("resolves with nothing after unsubscribing a customer", async () => {
      const { controller, service } = makeController("updated");

      await expect(
        controller.unsubscribeCustomerFromBulkEmail(customerId),
      ).resolves.toBeUndefined();
      expect(service.unsubscribeFromBulkEmail).toHaveBeenCalledWith(customerId);
    });

    it("resolves with nothing after resubscribing a customer", async () => {
      const { controller, service } = makeController("updated");

      await expect(
        controller.resubscribeCustomerToBulkEmail(customerId),
      ).resolves.toBeUndefined();
      expect(service.resubscribeToBulkEmail).toHaveBeenCalledWith(customerId);
    });

    it.each([
      "unsubscribeCustomerFromBulkEmail",
      "resubscribeCustomerToBulkEmail",
    ] as const)(
      "%s throws CUSTOMER_NOT_FOUND naming the id when no customer exists",
      async (method) => {
        const { controller } = makeController("not_found");

        const thrown = await controller[method](customerId).catch(
          (error: unknown) => error,
        );

        expect(thrown).toBeInstanceOf(ApiException);
        expect(thrown).toMatchObject({
          code: ErrorCode.CUSTOMER_NOT_FOUND,
          detail: `No customer exists with ID ${customerId}.`,
        });
      },
    );
  });
});
