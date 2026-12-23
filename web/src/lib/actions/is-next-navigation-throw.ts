import { unstable_rethrow } from "next/navigation";

/**
 * Whether `error` is the throw Next uses to navigate (`redirect()`,
 * `notFound()`), so a catch can let the router act instead of showing an error.
 */
export function isNextNavigationThrow(error: unknown): boolean {
  // Next offers no public "is this a redirect" check, only `unstable_rethrow`,
  // which rethrows Next's own throws and returns for any other value.
  try {
    unstable_rethrow(error);
  } catch {
    return true;
  }
  return false;
}
