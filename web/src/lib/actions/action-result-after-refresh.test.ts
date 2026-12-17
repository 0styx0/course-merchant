import { refresh } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ProblemDetails } from "@/lib/types";

import { actionResultAfterRefresh } from "./action-result-after-refresh";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const apiProblem: ProblemDetails = {
  title: "Not found",
  detail: "No such student.",
  code: "NOT_FOUND",
};

describe("actionResultAfterRefresh", () => {
  beforeEach(() => {
    vi.mocked(refresh).mockClear();
  });

  it("refreshes the page and returns success when the API succeeded", () => {
    const result = actionResultAfterRefresh({ state: "success", data: {} });

    expect(refresh).toHaveBeenCalledOnce();
    expect(result).toEqual({ state: "success", data: null });
  });

  it("passes the API problem through without refreshing when the API failed", () => {
    const result = actionResultAfterRefresh({
      state: "failure",
      error: apiProblem,
    });

    expect(refresh).not.toHaveBeenCalled();
    expect(result).toEqual({ state: "failure", error: apiProblem });
  });
});
