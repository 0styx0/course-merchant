import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
} from "@nestjs/common";

import { ApiException } from "@/common/errors/api.exception.js";
import { ErrorCodeEnrollment } from "@/common/errors/error-codes.js";
import { parseCustomerIdPipe } from "@/common/validation/parse-customer-id-pipe.js";
import type { ListAdminCustomersResponse } from "types.js";
import {
  AdminCustomersService,
  type BulkEmailSubscriptionOutcome,
} from "./admin-customers.service.js";

@Controller({
  path: "admin/customers",
  version: "1",
})
export class AdminCustomersController {
  constructor(
    @Inject(AdminCustomersService)
    private readonly adminCustomersService: AdminCustomersService,
  ) {}

  @Get()
  listCustomers(): Promise<ListAdminCustomersResponse> {
    return this.adminCustomersService.listCustomers();
  }

  @Post(":customerId/bulk-email-unsubscription")
  @HttpCode(204)
  async unsubscribeCustomerFromBulkEmail(
    @Param("customerId", parseCustomerIdPipe) customerId: string,
  ): Promise<void> {
    const outcome =
      await this.adminCustomersService.unsubscribeFromBulkEmail(customerId);

    throwWhenCustomerNotFound(outcome, customerId);
  }

  @Delete(":customerId/bulk-email-unsubscription")
  @HttpCode(204)
  async resubscribeCustomerToBulkEmail(
    @Param("customerId", parseCustomerIdPipe) customerId: string,
  ): Promise<void> {
    const outcome =
      await this.adminCustomersService.resubscribeToBulkEmail(customerId);

    throwWhenCustomerNotFound(outcome, customerId);
  }
}

function throwWhenCustomerNotFound(
  outcome: BulkEmailSubscriptionOutcome,
  customerId: string,
): void {
  if (outcome === "not_found") {
    throw new ApiException(ErrorCodeEnrollment.CUSTOMER_NOT_FOUND, {
      detail: `No customer exists with ID ${customerId}.`,
    });
  }
}
