import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearSessionToken, getSessionToken, setSessionToken } from "@/lib/api";

const get = vi.fn();
vi.mock("@/api/client", () => ({
  api: { GET: (...args: unknown[]) => get(...args) },
}));

import Screen from "./Inventory";

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/inventory"]}>
      <Routes>
        <Route path="/inventory" element={<Screen />} />
        <Route path="/sign-in" element={<div data-testid="sign-in-stub" />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Inventory screen", () => {
  afterEach(() => {
    get.mockReset();
    clearSessionToken();
  });

  it("[AC-016] shows each item's name and its note/category when one was entered", async () => {
    get.mockResolvedValue({
      data: {
        items: [
          { id: crypto.randomUUID(), name: "Olive oil", note: "Pantry, 500ml bottle" },
          { id: crypto.randomUUID(), name: "Tinned tomatoes", note: null },
        ],
      },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    expect(await screen.findByTestId("12-items-list")).toBeInTheDocument();
    expect(screen.getByText("Olive oil")).toBeInTheDocument();
    expect(screen.getByText("Pantry, 500ml bottle")).toBeInTheDocument();
    expect(screen.getByText("Tinned tomatoes")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/items");
    expect(screen.queryByTestId("no-items-yet-add-your-first-item-empty")).not.toBeInTheDocument();
  });

  it("[AC-017] shows the empty-state message inviting the user to add their first item", async () => {
    get.mockResolvedValue({
      data: { items: [] },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    expect(await screen.findByTestId("no-items-yet-add-your-first-item-empty")).toHaveTextContent(
      "No items yet. Add your first item.",
    );
    expect(screen.queryByTestId("12-items-list")).not.toBeInTheDocument();
  });

  it("renders the title and the add item and getting-started controls", async () => {
    get.mockResolvedValue({
      data: { items: [] },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(screen.getByTestId("my-kitchen-title")).toHaveTextContent("My kitchen");
    expect(screen.getByTestId("add-item-btn")).toBeInTheDocument();
    expect(screen.getByTestId("new-here-read-the-getting-started-n-link")).toBeInTheDocument();
  });

  it("shows a generic error message when the list fails to load", async () => {
    get.mockResolvedValue({
      data: undefined,
      error: { message: "boom" },
      response: { status: 500 },
    });
    renderScreen();

    expect(
      await screen.findByText("Something went wrong on our end. Try again in a moment."),
    ).toBeInTheDocument();
  });

  it("[AC-012] redirects to Sign in and clears the session once it has expired (401 on load)", async () => {
    setSessionToken(crypto.randomUUID());
    get.mockResolvedValue({
      data: undefined,
      error: { message: "expired" },
      response: { status: 401 },
    });

    renderScreen();

    expect(await screen.findByTestId("sign-in-stub")).toBeInTheDocument();
    expect(getSessionToken()).toBeNull();
  });
});
