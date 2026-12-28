import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { connection } from "next/server";
import { http, HttpResponse } from "msw";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { adminCustomers } from "@/mocks/fixtures/admin-students";
import type { AdminCustomer } from "@/lib/types";
import { listCustomersAsAdminHandlers } from "@/mocks/handlers/admin-students/list-customers-as-admin";
import { MOCK_API_BASE_URL } from "@/mocks/mock-api";
import { ApiAnswerWithoutProblemError } from "@/lib/api/to-result";
import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "@/test/sign-in/stub-redirect-to-throw";
import AdminStudentsPage, { metadata } from "./page";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

// `connection()` throws outside a Next request, so the test only watches the call.
vi.mock("next/server", () => ({ connection: vi.fn() }));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// `stubRedirectToThrow` makes it throw, as the real `redirect` does to stop the page.
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const LOGIN_ADDRESS = "/admin/login?next=%2Fadmin%2Fstudents";
const TOKEN = "secret-admin-token";

// A student row's opened courses are list items too, so read only the list's
// own rows.
function rowTextsOf(list: HTMLElement) {
  return within(list)
    .getAllByRole("listitem")
    .filter((row) => row.parentElement === list)
    .map((row) => row.textContent);
}

function answerWithCustomers(customers: readonly AdminCustomer[]) {
  server.use(
    http.get(`${MOCK_API_BASE_URL}/v1/admin/customers`, () =>
      HttpResponse.json({ customers }),
    ),
  );
}

async function renderPage() {
  return render(await AdminStudentsPage());
}

describe("AdminStudentsPage", () => {
  beforeEach(() => {
    stubRedirectToThrow();
    stubAdminLoginCookie(TOKEN);
  });

  it("names the tab Students and asks search engines not to index the page", () => {
    expect(metadata).toEqual({ title: "Students", robots: { index: false } });
  });

  it("counts the subscribed students and lists each name over its email, newest enrolled first", async () => {
    // Reversed, so the page's own sort decides the order.
    answerWithCustomers(adminCustomers.toReversed());

    await renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Students (4)" }),
    ).toBeInTheDocument();
    const studentList = screen.getByRole("list", { name: "Students (4)" });
    expect(rowTextsOf(studentList)).toEqual([
      "Sam Ortizsam@example.com3 coursesReact FundamentalsNov 10, 2026Intro to TypeScriptOct 3, 2026CSS LayoutSep 2, 2026Last enrolled Nov 10, 2026Unsubscribe",
      "Noa Levinoa@example.com1 courseReact FundamentalsNov 7, 2026Last enrolled Nov 7, 2026Unsubscribe",
      "Lee Park (Suspended)lee@example.com1 courseIntro to TypeScriptOct 31, 2026 · SuspendedLast enrolled Oct 31, 2026Unsubscribe",
      "Ben Shawben@example.com1 courseCSS LayoutOct 28, 2026 · Un-enrolledLast enrolled Oct 28, 2026Unsubscribe",
    ]);
    expect(within(studentList).queryByText("Tal Ben")).not.toBeInTheDocument();
  });

  it("orders students by their newest enrollment, so a returning buyer lists first", async () => {
    const [sam, noa] = adminCustomers;
    const returningNoa = {
      ...noa,
      enrollments: [
        { ...noa.enrollments[0], enrolledAt: "2026-11-20T10:05:00Z" },
        { ...noa.enrollments[0], enrolledAt: "2026-08-01T10:05:00Z" },
      ],
    };
    const unsubscribedSam = {
      ...sam,
      bulkEmailUnsubscribedAt: "2026-11-21T09:00:00Z",
    };
    const unsubscribedNoa = {
      ...returningNoa,
      bulkEmailUnsubscribedAt: "2026-11-21T09:00:00Z",
    };
    answerWithCustomers([sam, returningNoa, unsubscribedSam, unsubscribedNoa]);

    await renderPage();

    const studentList = screen.getByRole("list", { name: "Students (2)" });
    expect(rowTextsOf(studentList).map((row) => row?.slice(0, 8))).toEqual([
      "Noa Levi",
      "Sam Orti",
    ]);
    const unsubscribedList = screen.getByRole("list", {
      name: "Unsubscribed (2)",
    });
    expect(rowTextsOf(unsubscribedList).map((row) => row?.slice(0, 8))).toEqual(
      ["Noa Levi", "Sam Orti"],
    );
  });

  it("labels only the student with a suspended enrollment, in grey", async () => {
    server.use(listCustomersAsAdminHandlers.success);

    await renderPage();

    const studentList = screen.getByRole("list", { name: "Students (4)" });
    const labels = within(studentList).getAllByText("(Suspended)");
    expect(labels).toHaveLength(1);
    expect(labels[0].closest("li")).toHaveTextContent(/^Lee Park/);
    expect(labels[0]).toHaveClass("text-muted-foreground");
  });

  it("lists the unsubscribed students in their own section", async () => {
    server.use(listCustomersAsAdminHandlers.success);

    await renderPage();

    expect(
      screen.getByRole("heading", { level: 2, name: "Unsubscribed (1)" }),
    ).toBeInTheDocument();
    const unsubscribedList = screen.getByRole("list", {
      name: "Unsubscribed (1)",
    });
    expect(rowTextsOf(unsubscribedList)).toEqual([
      "Dana Cohendana@example.com2 coursesReact FundamentalsNov 2, 2026CSS LayoutSep 15, 2026Last enrolled Nov 2, 2026Resubscribe",
    ]);
  });

  it("labels a suspended student in the Unsubscribed section", async () => {
    answerWithCustomers(
      adminCustomers.map((customer) =>
        customer.name === "Lee Park"
          ? { ...customer, bulkEmailUnsubscribedAt: "2026-11-06T09:00:00Z" }
          : customer,
      ),
    );

    await renderPage();

    const unsubscribedList = screen.getByRole("list", {
      name: "Unsubscribed (2)",
    });
    expect(rowTextsOf(unsubscribedList)).toEqual([
      "Dana Cohendana@example.com2 coursesReact FundamentalsNov 2, 2026CSS LayoutSep 15, 2026Last enrolled Nov 2, 2026Resubscribe",
      "Lee Park (Suspended)lee@example.com1 courseIntro to TypeScriptOct 31, 2026 · SuspendedLast enrolled Oct 31, 2026Resubscribe",
    ]);
  });

  it("hides the Unsubscribed section when nobody has unsubscribed", async () => {
    answerWithCustomers(
      adminCustomers.map((customer) => ({
        ...customer,
        bulkEmailUnsubscribedAt: null,
      })),
    );

    await renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Students (5)" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /^Unsubscribed/ }),
    ).not.toBeInTheDocument();
  });

  it("lists everyone under Unsubscribed and offers no copy when all have unsubscribed", async () => {
    answerWithCustomers(
      adminCustomers
        .filter((customer) => customer.enrollments.length > 0)
        .map((customer) => ({
          ...customer,
          bulkEmailUnsubscribedAt: "2026-11-06T09:00:00Z",
        })),
    );

    await renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Students (0)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("No subscribed students.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Copy/ })).toBeNull();
    expect(
      rowTextsOf(screen.getByRole("list", { name: "Unsubscribed (5)" })),
    ).toEqual([
      "Sam Ortizsam@example.com3 coursesReact FundamentalsNov 10, 2026Intro to TypeScriptOct 3, 2026CSS LayoutSep 2, 2026Last enrolled Nov 10, 2026Resubscribe",
      "Noa Levinoa@example.com1 courseReact FundamentalsNov 7, 2026Last enrolled Nov 7, 2026Resubscribe",
      "Dana Cohendana@example.com2 coursesReact FundamentalsNov 2, 2026CSS LayoutSep 15, 2026Last enrolled Nov 2, 2026Resubscribe",
      "Lee Park (Suspended)lee@example.com1 courseIntro to TypeScriptOct 31, 2026 · SuspendedLast enrolled Oct 31, 2026Resubscribe",
      "Ben Shawben@example.com1 courseCSS LayoutOct 28, 2026 · Un-enrolledLast enrolled Oct 28, 2026Resubscribe",
    ]);
  });

  it("keeps an unsubscribed customer who never paid under Unfinished checkouts", async () => {
    answerWithCustomers(
      adminCustomers.map((customer) => ({
        ...customer,
        bulkEmailUnsubscribedAt: "2026-11-06T09:00:00Z",
      })),
    );

    await renderPage();

    expect(
      within(screen.getByRole("list", { name: "Unfinished checkouts (1)" }))
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["Tal Ben · tal@example.com · Nov 4, 2026"]);
    expect(
      within(
        screen.getByRole("list", { name: "Unsubscribed (5)" }),
      ).queryByText("Tal Ben"),
    ).not.toBeInTheDocument();
  });

  it("lists the customers who never paid under the students, dated in the browser's zone", async () => {
    server.use(listCustomersAsAdminHandlers.success);

    await renderPage();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Unfinished checkouts (1)",
      }),
    ).toBeInTheDocument();
    const unfinishedList = screen.getByRole("list", {
      name: "Unfinished checkouts (1)",
    });
    // Tal's 2026-11-03T16:00:00Z is Nov 4 in Pacific/Chatham, the test zone.
    expect(
      within(unfinishedList)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["Tal Ben · tal@example.com · Nov 4, 2026"]);
  });

  it("hides the unfinished checkouts when every customer is a student", async () => {
    answerWithCustomers(
      adminCustomers.filter((customer) => customer.enrollments.length > 0),
    );

    await renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Students (4)" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /^Unfinished checkouts/ }),
    ).not.toBeInTheDocument();
  });

  it("shows the unfinished checkouts below No students yet, newest checkout first", async () => {
    const tal = adminCustomers.filter(
      (customer) => customer.enrollments.length === 0,
    );
    const olderCheckout = {
      ...tal[0],
      id: "9a7c1e3b-5d80-4fc6-8b79-1c3e5a7b9db7",
      name: "Moe Gold",
      email: "moe@example.com",
      latestCheckoutStartedAt: "2026-10-01T09:00:00Z",
      bulkEmailUnsubscribedAt: null,
    };
    answerWithCustomers([olderCheckout, ...tal]);

    await renderPage();

    expect(screen.getByText("No students yet.")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /^Unsubscribed/ }),
    ).not.toBeInTheDocument();
    const unfinishedList = screen.getByRole("list", {
      name: "Unfinished checkouts (2)",
    });
    expect(
      within(unfinishedList)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      "Tal Ben · tal@example.com · Nov 4, 2026",
      "Moe Gold · moe@example.com · Oct 1, 2026",
    ]);
  });

  it("waits for a request before loading, so the list is never built at deploy", async () => {
    server.use(listCustomersAsAdminHandlers.success);

    await renderPage();

    expect(connection).toHaveBeenCalledOnce();
  });

  it("says no students yet when nobody has enrolled", async () => {
    server.use(listCustomersAsAdminHandlers.empty);

    await renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Students (0)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("No students yet.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });

  it("shows the API's title and detail when the load fails", async () => {
    server.use(listCustomersAsAdminHandlers.error);

    await renderPage();

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Internal server error");
    expect(alert).toHaveTextContent(
      "We couldn't load the students right now. Please try again later.",
    );
  });

  describe("sign-in check", () => {
    function countListRequests() {
      const requestHeaders: Headers[] = [];
      server.use(
        http.get(`${MOCK_API_BASE_URL}/v1/admin/customers`, ({ request }) => {
          requestHeaders.push(request.headers);
          return HttpResponse.json({ customers: [] });
        }),
      );
      return requestHeaders;
    }

    it("sends a signed-out admin to the login page, with no API request", async () => {
      stubAdminLoginCookie();
      const requestHeaders = countListRequests();

      await expect(AdminStudentsPage()).rejects.toThrow(REDIRECT_SENTINEL);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(LOGIN_ADDRESS);
      expect(requestHeaders).toHaveLength(0);
    });

    it("treats an empty login cookie as signed out", async () => {
      stubAdminLoginCookie("");
      const requestHeaders = countListRequests();

      await expect(AdminStudentsPage()).rejects.toThrow(REDIRECT_SENTINEL);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(LOGIN_ADDRESS);
      expect(requestHeaders).toHaveLength(0);
    });

    it("sends the token from the login cookie to the API", async () => {
      const requestHeaders = countListRequests();

      await renderPage();

      expect(requestHeaders).toHaveLength(1);
      expect(requestHeaders[0].get("Authorization")).toBe(`Bearer ${TOKEN}`);
    });

    it("sends the admin to the login page when the API answers UNAUTHORIZED", async () => {
      server.use(listCustomersAsAdminHandlers.unauthorized);

      await expect(AdminStudentsPage()).rejects.toThrow(REDIRECT_SENTINEL);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(LOGIN_ADDRESS);
    });

    it("fails the page when the API answers an error with no problem body", async () => {
      server.use(
        http.get(
          `${MOCK_API_BASE_URL}/v1/admin/customers`,
          () => new HttpResponse("boom", { status: 500 }),
        ),
      );

      await expect(AdminStudentsPage()).rejects.toBeInstanceOf(
        ApiAnswerWithoutProblemError,
      );
      expect(redirect).not.toHaveBeenCalled();
    });

    it("leaves the token out of the rendered HTML", async () => {
      server.use(listCustomersAsAdminHandlers.success);

      const { container } = await renderPage();

      expect(container.innerHTML).not.toContain(TOKEN);
    });
  });

  describe("copying addresses", () => {
    const suspendedEverywhere = adminCustomers
      .filter((customer) => customer.enrollments.length > 0)
      .map((customer) => ({
        ...customer,
        enrollments: customer.enrollments.map((enrollment) => ({
          ...enrollment,
          suspendedAt: "2026-11-05T09:00:00Z",
        })),
      }));

    it("counts the subscribed students in good standing on the button", async () => {
      server.use(listCustomersAsAdminHandlers.success);

      await renderPage();

      expect(
        screen.getByRole("button", { name: "Copy 3 addresses" }),
      ).toBeEnabled();
    });

    it("says address, not addresses, for one student", async () => {
      answerWithCustomers(adminCustomers.slice(0, 1));

      await renderPage();

      expect(
        screen.getByRole("button", { name: "Copy 1 address" }),
      ).toBeInTheDocument();
    });

    it("copies Sam's, Noa's and Ben's addresses, leaving out unsubscribed Dana, then says to paste them into Bcc", async () => {
      server.use(listCustomersAsAdminHandlers.success);
      const user = userEvent.setup();
      await renderPage();

      await user.click(
        screen.getByRole("button", { name: "Copy 3 addresses" }),
      );

      await expect(navigator.clipboard.readText()).resolves.toBe(
        "sam@example.com, noa@example.com, ben@example.com",
      );
      expect(
        screen.getByText("Copied 3 addresses. Paste them into Bcc, not To."),
      ).toBeVisible();
    });

    it("says it copied 1 address, to paste it into Bcc, for one student", async () => {
      answerWithCustomers(adminCustomers.slice(0, 1));
      const user = userEvent.setup();
      await renderPage();

      await user.click(screen.getByRole("button", { name: "Copy 1 address" }));

      expect(
        screen.getByText("Copied 1 address. Paste it into Bcc, not To."),
      ).toBeVisible();
    });

    it("disables the button and says why when every student is suspended", async () => {
      answerWithCustomers(suspendedEverywhere);

      await renderPage();

      expect(
        screen.getByRole("button", { name: "Copy 0 addresses" }),
      ).toBeDisabled();
      expect(
        screen.getByText("No students in good standing to copy."),
      ).toBeVisible();
    });

    it("clears the Copied note when the addresses change", async () => {
      server.use(listCustomersAsAdminHandlers.success);
      const user = userEvent.setup();
      const { rerender } = await renderPage();
      await user.click(
        screen.getByRole("button", { name: "Copy 3 addresses" }),
      );
      answerWithCustomers(adminCustomers.slice(0, 2));

      rerender(await AdminStudentsPage());

      expect(
        screen.getByRole("button", { name: "Copy 2 addresses" }),
      ).toBeInTheDocument();
      expect(screen.queryByText(/^Copied/)).not.toBeInTheDocument();
    });

    it("shows no copy button when there are no students", async () => {
      server.use(listCustomersAsAdminHandlers.empty);

      await renderPage();

      expect(screen.getByText("No students yet.")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("shows the red line when the browser refuses the copy", async () => {
      server.use(listCustomersAsAdminHandlers.success);
      const user = userEvent.setup();
      await renderPage();
      vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
        new Error("blocked"),
      );

      await user.click(
        screen.getByRole("button", { name: "Copy 3 addresses" }),
      );

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Couldn't copy the addresses.",
      );
    });
  });
});
