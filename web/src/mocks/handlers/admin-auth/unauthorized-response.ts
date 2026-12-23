import type { operations } from "@/lib/api/generated";
import { problemResponse } from "../../problem-response";

type UnauthorizedResponse =
  operations["listCustomersAsAdmin"]["responses"][401]["content"]["application/problem+json"];

/** The answer an admin endpoint gives (typed from the Students list) when the login token is missing, wrong or expired. */
export function unauthorizedResponse() {
  const body = {
    title: "Unauthorized",
    detail: "Authentication is required.",
    code: "UNAUTHORIZED",
  } satisfies UnauthorizedResponse;

  return problemResponse(401, body);
}
