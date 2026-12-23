import "server-only";

import { api } from "@/lib/api/client";
import { toResult } from "@/lib/api/to-result";
import type { AdminSession, ProblemDetails, Result } from "@/lib/types";

export type CreateAdminSessionResult = Result<AdminSession, ProblemDetails>;

/** Sends the email and password as typed; the API trims and lowercases the email. */
export async function createAdminSession(
  email: string,
  password: string,
): Promise<CreateAdminSessionResult> {
  return toResult(
    await api.POST("/admin/sessions", { body: { email, password } }),
  );
}
