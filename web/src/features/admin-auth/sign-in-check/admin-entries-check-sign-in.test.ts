import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "@/test/sign-in/stub-redirect-to-throw";

// The `server-only` package throws outside a React Server Component build
vi.mock("server-only", () => ({}));

// `connection()` throws outside a Next request, so the test only watches the call.
vi.mock("next/server", () => ({ connection: vi.fn() }));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// `stubRedirectToThrow` makes it throw, as the real `redirect` does to stop the page.
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

type EntryModule = Record<string, unknown>;

// Next's types for `import.meta.glob` call every eager module `unknown`.
function entriesOfEagerModules(eagerModules: Record<string, unknown>) {
  return Object.entries(eagerModules) as [string, EntryModule][];
}

const pageAndRouteModules = entriesOfEagerModules(
  import.meta.glob("/src/app/admin/**/{page.tsx,route.ts}", { eager: true }),
);

const actionModules = entriesOfEagerModules(
  import.meta.glob("/src/features/admin-*/**/*.action.ts", { eager: true }),
);

/** The login page and the sign-in action must work with no login cookie, so the test skips them. */
const EXEMPT_ENTRY_PATHS = [
  "/src/app/admin/login/page.tsx",
  "/src/features/admin-auth/sign-in/sign-in.action.ts",
];

/** Every entry that exists today. A rename that drops one from the glob fails the test. */
const KNOWN_ENTRY_PATHS = [
  "/src/app/admin/(signed-in)/students/page.tsx",
  "/src/app/admin/(signed-in)/courses/new/page.tsx",
  "/src/app/admin/(signed-in)/courses/[courseId]/page.tsx",
  "/src/app/admin/(signed-in)/courses/[courseId]/edit/page.tsx",
  "/src/app/admin/(signed-in)/courses/[courseId]/image/route.ts",
  "/src/features/admin-courses/course-view/students/unenroll/unenroll-student.action.ts",
  "/src/features/admin-courses/save-course/create/create-course.action.ts",
  "/src/features/admin-courses/save-course/create/retry-draft-save.action.ts",
  "/src/features/admin-courses/save-course/edit/save-edited-details.action.ts",
  "/src/features/admin-courses/save-course/upload-image/upload-course-image.action.ts",
  "/src/features/admin-students/subscription/bulk-email-subscription.action.ts",
  "/src/features/admin-auth/sign-out/sign-out.action.ts",
];

const JUNK_COURSE_ID = "junk";

function makePageArguments() {
  return [
    {
      params: Promise.resolve({ courseId: JUNK_COURSE_ID }),
      searchParams: Promise.resolve({}),
    },
  ];
}

function makeRouteArguments() {
  return [
    new Request("http://localhost/junk"),
    { params: Promise.resolve({ courseId: JUNK_COURSE_ID }) },
  ];
}

function makeActionArguments() {
  return ["junk", "junk", "junk"];
}

function exportedFunctionsOf(entryModule: EntryModule) {
  return Object.values(entryModule).filter(
    (exported): exported is (...callArguments: unknown[]) => unknown =>
      typeof exported === "function",
  );
}

function callEveryExportedFunction(
  entryModule: EntryModule,
  callArguments: unknown[],
) {
  return exportedFunctionsOf(entryModule).map((exportedFunction) =>
    exportedFunction(...callArguments),
  );
}

function entriesWithoutExempt(entries: [string, EntryModule][]) {
  return entries.filter(([path]) => !EXEMPT_ENTRY_PATHS.includes(path));
}

async function expectEveryCallRedirectsToLogin(
  entryCalls: unknown[],
  expectedLoginAddress: RegExp,
) {
  for (const entryCall of entryCalls) {
    await expect(entryCall).rejects.toThrow(REDIRECT_SENTINEL);
  }
  expect(redirect).toHaveBeenCalledTimes(entryCalls.length);
  for (const [loginAddress] of vi.mocked(redirect).mock.calls) {
    expect(loginAddress).toMatch(expectedLoginAddress);
  }
}

const apiRequestsSeen = vi.fn();

describe("every admin page, action and route checks the sign-in first", () => {
  beforeEach(() => {
    stubRedirectToThrow();
    stubAdminLoginCookie();
    apiRequestsSeen.mockClear();
    server.events.on("request:start", apiRequestsSeen);
  });

  afterEach(() => {
    server.events.removeListener("request:start", apiRequestsSeen);
  });

  it("finds every known admin entry, and every exempt entry still exists", () => {
    const foundPaths = [...pageAndRouteModules, ...actionModules].map(
      ([path]) => path,
    );
    const expectedPaths = [...KNOWN_ENTRY_PATHS, ...EXEMPT_ENTRY_PATHS];

    // The list names each missing path in the failure message.
    expect(expectedPaths.filter((path) => !foundPaths.includes(path))).toEqual(
      [],
    );
  });

  it.each(
    entriesWithoutExempt(pageAndRouteModules).filter(([path]) =>
      path.endsWith("/page.tsx"),
    ),
  )(
    "%s redirects a caller with no login cookie to login",
    async (_path, entryModule) => {
      const entryCalls = callEveryExportedFunction(
        entryModule,
        makePageArguments(),
      );

      await expectEveryCallRedirectsToLogin(
        entryCalls,
        /^\/admin\/login\?next=/,
      );
      expect(apiRequestsSeen).not.toHaveBeenCalled();
    },
  );

  it.each(
    entriesWithoutExempt(pageAndRouteModules).filter(([path]) =>
      path.endsWith("/route.ts"),
    ),
  )(
    "%s answers a caller with no login cookie with 401",
    async (_path, entryModule) => {
      const entryCalls = callEveryExportedFunction(
        entryModule,
        makeRouteArguments(),
      );

      for (const entryCall of entryCalls) {
        expect(await entryCall).toMatchObject({ status: 401 });
      }
      expect(apiRequestsSeen).not.toHaveBeenCalled();
    },
  );

  it.each(entriesWithoutExempt(actionModules))(
    "%s redirects a caller with no login cookie to login",
    async (_path, entryModule) => {
      const entryCalls = callEveryExportedFunction(
        entryModule,
        makeActionArguments(),
      );

      await expectEveryCallRedirectsToLogin(entryCalls, /^\/admin\/login$/);
      expect(apiRequestsSeen).not.toHaveBeenCalled();
    },
  );
});
