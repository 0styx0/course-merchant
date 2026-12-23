import { act, renderHook, waitFor } from "@testing-library/react";
import { redirect } from "next/navigation";
import { describe, expect, it, vi } from "vitest";

import type { ProblemDetails, Result } from "@/lib/types";

import { useServerActionRun } from "./use-server-action-run";

const threwProblem = { title: "Threw", detail: "Check your connection." };
const apiProblem: ProblemDetails = {
  title: "Not found",
  detail: "No such student.",
  code: "NOT_FOUND",
};
const success: Result<unknown, ProblemDetails> = {
  state: "success",
  data: null,
};
const failure: Result<unknown, ProblemDetails> = {
  state: "failure",
  error: apiProblem,
};

describe("useServerActionRun", () => {
  it("calls onSuccess and stops pending when the action succeeds", async () => {
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useServerActionRun(threwProblem));

    await act(async () =>
      result.current.runServerAction(async () => success, onSuccess),
    );

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(result.current.problem).toBeNull();
  });

  it("succeeds with no onSuccess given", async () => {
    const { result } = renderHook(() => useServerActionRun(threwProblem));

    await act(async () => result.current.runServerAction(async () => success));

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.problem).toBeNull();
  });

  it("sets the API problem when the action fails", async () => {
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useServerActionRun(threwProblem));

    await act(async () =>
      result.current.runServerAction(async () => failure, onSuccess),
    );

    await waitFor(() => expect(result.current.problem).toEqual(apiProblem));
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("sets the fixed threw problem when the action throws", async () => {
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useServerActionRun(threwProblem));

    await act(async () =>
      result.current.runServerAction(async () => {
        throw new Error("offline");
      }, onSuccess),
    );

    await waitFor(() => expect(result.current.problem).toEqual(threwProblem));
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("shows no problem and skips onSuccess when the action redirects, so the router navigates", async () => {
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useServerActionRun(threwProblem));

    await act(async () =>
      result.current.runServerAction(async () => {
        redirect("/admin/login");
      }, onSuccess),
    );

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.problem).toBeNull();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("is pending with no old problem while a new run waits", async () => {
    const { result } = renderHook(() => useServerActionRun(threwProblem));
    await act(async () =>
      result.current.runServerAction(async () => failure, vi.fn()),
    );
    await waitFor(() => expect(result.current.problem).toEqual(apiProblem));
    let answer: (value: Result<unknown, ProblemDetails>) => void = () => {};
    const heldAction = () =>
      new Promise<Result<unknown, ProblemDetails>>(
        (resolve) => (answer = resolve),
      );

    await act(async () => result.current.runServerAction(heldAction, vi.fn()));

    expect(result.current.isPending).toBe(true);
    expect(result.current.problem).toBeNull();
    await act(async () => answer(success));
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it("clears the problem on clearProblem", async () => {
    const { result } = renderHook(() => useServerActionRun(threwProblem));
    await act(async () =>
      result.current.runServerAction(async () => failure, vi.fn()),
    );
    await waitFor(() => expect(result.current.problem).toEqual(apiProblem));

    act(() => result.current.clearProblem());

    expect(result.current.problem).toBeNull();
  });
});
