import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SortByMenu } from "./sort-by-menu";

type FruitOrder = "apples" | "pears" | "plums";

const fruitOrderLabels: Record<FruitOrder, string> = {
  apples: "Apples first",
  pears: "Pears first",
  plums: "Plums first",
};

const fruitMenuOrder: FruitOrder[] = ["plums", "apples", "pears"];

const sortByMenu = () => screen.getByRole("combobox", { name: "Sort by" });

describe("SortByMenu", () => {
  it("shows the caller's label for the chosen order in the trigger", () => {
    render(
      <SortByMenu
        order="pears"
        onOrderChange={vi.fn()}
        orderLabels={fruitOrderLabels}
        menuOrder={fruitMenuOrder}
      />,
    );

    expect(sortByMenu()).toHaveTextContent("Pears first");
  });

  it("lists the caller's orders in the given menu order and reports the pick", async () => {
    const onOrderChange = vi.fn();
    const user = userEvent.setup();
    render(
      <SortByMenu
        order="apples"
        onOrderChange={onOrderChange}
        orderLabels={fruitOrderLabels}
        menuOrder={fruitMenuOrder}
      />,
    );

    await user.click(sortByMenu());
    const optionNames = (await screen.findAllByRole("option")).map(
      (option) => option.textContent,
    );
    await user.click(
      await screen.findByRole("option", { name: "Plums first" }),
    );

    expect(optionNames).toEqual(["Plums first", "Apples first", "Pears first"]);
    expect(onOrderChange).toHaveBeenCalledWith("plums");
  });
});
