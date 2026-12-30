import { http, HttpResponse } from "msw";
import { MOCK_API_BASE_URL } from "../../mock-api";
import { unauthorizedResponse } from "./unauthorized-response";

export const deleteCurrentAdminSessionUrl = `${MOCK_API_BASE_URL}/v1/admin/sessions/current`;

export const deleteCurrentAdminSessionSuccess = http.delete(
  deleteCurrentAdminSessionUrl,
  () => new HttpResponse(null, { status: 204 }),
);

export const deleteCurrentAdminSessionUnauthorized = http.delete(
  deleteCurrentAdminSessionUrl,
  () => unauthorizedResponse(),
);

export const deleteCurrentAdminSessionNoProblemBody = http.delete(
  deleteCurrentAdminSessionUrl,
  () => new HttpResponse(null, { status: 500 }),
);

export const deleteCurrentAdminSessionUnreachable = http.delete(
  deleteCurrentAdminSessionUrl,
  () => HttpResponse.error(),
);

export const deleteCurrentAdminSessionHandlers = {
  // `success` is the name `dev:mock` falls back to for every endpoint.
  success: deleteCurrentAdminSessionSuccess,
  unauthorized: deleteCurrentAdminSessionUnauthorized,
  noProblemBody: deleteCurrentAdminSessionNoProblemBody,
  unreachable: deleteCurrentAdminSessionUnreachable,
};
