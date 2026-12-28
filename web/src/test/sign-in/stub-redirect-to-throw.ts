import { redirect } from "next/navigation";
import { vi } from "vitest";

/** The error message of the `redirect` stub, so a test can wait for the page to stop. */
export const REDIRECT_SENTINEL = "redirect stopped the page";

/**
 * Makes `redirect` throw, as the real one does to stop a page. The calling
 * test file mocks `next/navigation` with `redirect: vi.fn()`.
 */
export function stubRedirectToThrow() {
  vi.mocked(redirect).mockClear();
  vi.mocked(redirect).mockImplementation(() => {
    throw new Error(REDIRECT_SENTINEL);
  });
}
