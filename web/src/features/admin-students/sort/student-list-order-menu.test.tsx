import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { StudentListOrderMenu } from "./student-list-order-menu";

const sortByMenu = () => screen.getByRole("combobox", { name: "Sort by" });

describe("StudentListOrderMenu", () => {
  it("shows the chosen order's label on first render", () => {
    render(<StudentListOrderMenu order="name" onOrderChange={vi.fn()} />);

    expect(sortByMenu()).toHaveTextContent("Name A–Z");
  });

  it("lists the four orders in menu order", async () => {
    const user = userEvent.setup();
    render(<StudentListOrderMenu order="newest" onOrderChange={vi.fn()} />);

    await user.click(sortByMenu());
    const optionNames = (await screen.findAllByRole("option")).map(
      (option) => option.textContent,
    );

    expect(optionNames).toEqual([
      "Newest enrolled first",
      "Most courses first",
      "Name A–Z",
      "Good standing first",
    ]);
  });

  // Each pick starts from another order, so the menu reports a change.
  it.each([
    ["Newest enrolled first", "newest", "name"],
    ["Most courses first", "most-courses", "newest"],
    ["Name A–Z", "name", "newest"],
    ["Good standing first", "good-standing", "newest"],
  ] as const)(
    "reports %s as the order %s",
    async (label, order, startOrder) => {
      const onOrderChange = vi.fn();
      const user = userEvent.setup();
      render(
        <StudentListOrderMenu
          order={startOrder}
          onOrderChange={onOrderChange}
        />,
      );

      await user.click(sortByMenu());
      await user.click(await screen.findByRole("option", { name: label }));

      expect(onOrderChange).toHaveBeenCalledWith(order);
    },
  );
});
