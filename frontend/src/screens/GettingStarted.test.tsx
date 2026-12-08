import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import Screen from "./GettingStarted";

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/getting-started"]}>
      <Routes>
        <Route path="/getting-started" element={<Screen />} />
        <Route path="/inventory" element={<div data-testid="inventory-stub" />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GettingStarted screen", () => {
  it("[AC-029] shows short guidance on adding, viewing, editing and removing items", () => {
    renderScreen();

    expect(screen.getByTestId("getting-started-title")).toHaveTextContent("Getting started");
    expect(screen.getByTestId("add-an-item-card")).toHaveTextContent("Add an item");
    expect(screen.getByTestId("view-your-list-card")).toHaveTextContent("View your list");
    expect(screen.getByTestId("edit-an-item-card")).toHaveTextContent("Edit an item");
    expect(screen.getByTestId("remove-an-item-card")).toHaveTextContent("Remove an item");
  });

  it("[AC-029] sends the user back to My kitchen", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByTestId("go-to-my-kitchen-btn"));

    expect(await screen.findByTestId("inventory-stub")).toBeInTheDocument();
  });
});
