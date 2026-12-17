import { ErrorCodeEnrollment } from "@/common/errors/error-codes.js";
import { ParseGuidPipe } from "@/common/validation/parse-guid.pipe.js";

export const parseCustomerIdPipe = new ParseGuidPipe(
  ErrorCodeEnrollment.INVALID_CUSTOMER_ID,
  "customer",
);
