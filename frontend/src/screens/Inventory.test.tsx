import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearSessionToken, getSessionToken, setSessionToken } from "@/lib/api";

const get = vi.fn();
const post = vi.fn();
const put = vi.fn();
const del = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => get(...args),
    POST: (...args: unknown[]) => post(...args),
    PUT: (...args: unknown[]) => put(...args),
    DELETE: (...args: unknown[]) => del(...args),
  },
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
    post.mockReset();
    put.mockReset();
    del.mockReset();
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

  it("[AC-026] the add-item modal scrolls its own content instead of overflowing the phone screen", async () => {
    const user = userEvent.setup();
    get.mockResolvedValue({ data: { items: [] }, error: undefined, response: { status: 200 } });
    renderScreen();

    await screen.findByTestId("no-items-yet-add-your-first-item-empty");
    await user.click(screen.getByTestId("add-item-btn"));

    const modal = await screen.findByTestId("add-item-modal");
    const card = modal.firstElementChild as HTMLElement;
    expect(card.className).toContain("max-h-[90vh]");
    expect(card.className).toContain("overflow-y-auto");
    // The buttons stack full-width on a phone and sit side by side once there is room,
    // keeping every control reachable one-handed without horizontal scrolling.
    const cancel = screen.getByTestId("cancel-btn");
    expect(cancel.className).toContain("w-full");
    expect(cancel.className).toContain("sm:w-auto");
  });

  it("[AC-026] the edit-item modal's remove, cancel and save controls stack for one-handed phone use", async () => {
    const user = userEvent.setup();
    get.mockResolvedValue({
      data: { items: [{ id: crypto.randomUUID(), name: "Olive oil", note: null }] },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    await user.click(await screen.findByText("Olive oil"));
    const modal = await screen.findByTestId("edit-item-modal");
    const card = modal.firstElementChild as HTMLElement;
    expect(card.className).toContain("overflow-y-auto");
    expect(screen.getByTestId("remove-item-btn").className).toContain("w-full");
    expect(screen.getByTestId("save-changes-btn").className).toContain("sm:w-auto");
  });

  it("[AC-030] points a brand-new user with an empty inventory to the getting-started notes", async () => {
    get.mockResolvedValue({
      data: { items: [] },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    expect(await screen.findByTestId("no-items-yet-add-your-first-item-empty")).toHaveTextContent(
      "No items yet. Add your first item.",
    );
    expect(screen.getByTestId("new-here-read-the-getting-started-n-link")).toHaveTextContent(
      "New here? Read the getting-started notes",
    );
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

  it("[AC-018] saves a new item by name and shows it in the list", async () => {
    const user = userEvent.setup();
    get.mockResolvedValue({
      data: { items: [] },
      error: undefined,
      response: { status: 200 },
    });
    const created = { id: crypto.randomUUID(), name: "Olive oil", note: null };
    post.mockResolvedValue({ data: created, error: undefined, response: { status: 201 } });

    renderScreen();

    await screen.findByTestId("no-items-yet-add-your-first-item-empty");
    await user.click(screen.getByTestId("add-item-btn"));
    expect(await screen.findByTestId("add-item-modal")).toBeInTheDocument();

    await user.type(screen.getByTestId("name-input"), "Olive oil");
    await user.click(screen.getByTestId("save-item-btn"));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith("/items", { body: { name: "Olive oil", note: null } }),
    );
    expect(await screen.findByText("Olive oil")).toBeInTheDocument();
    expect(screen.queryByTestId("add-item-modal")).not.toBeInTheDocument();
  });

  it("[AC-019] saves a new item with its optional note/category and shows both in the list", async () => {
    const user = userEvent.setup();
    get.mockResolvedValue({
      data: { items: [] },
      error: undefined,
      response: { status: 200 },
    });
    const created = { id: crypto.randomUUID(), name: "Olive oil", note: "Pantry, 500ml bottle" };
    post.mockResolvedValue({ data: created, error: undefined, response: { status: 201 } });

    renderScreen();

    await screen.findByTestId("no-items-yet-add-your-first-item-empty");
    await user.click(screen.getByTestId("add-item-btn"));
    await user.type(screen.getByTestId("name-input"), "Olive oil");
    await user.type(screen.getByTestId("note-category-optional-input"), "Pantry, 500ml bottle");
    await user.click(screen.getByTestId("save-item-btn"));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith("/items", {
        body: { name: "Olive oil", note: "Pantry, 500ml bottle" },
      }),
    );
    expect(await screen.findByText("Olive oil")).toBeInTheDocument();
    expect(screen.getByText("Pantry, 500ml bottle")).toBeInTheDocument();
  });

  it("[AC-020] shows the name-required message and does not save when submitted blank", async () => {
    const user = userEvent.setup();
    get.mockResolvedValue({
      data: { items: [] },
      error: undefined,
      response: { status: 200 },
    });

    renderScreen();

    await screen.findByTestId("no-items-yet-add-your-first-item-empty");
    await user.click(screen.getByTestId("add-item-btn"));
    await user.click(screen.getByTestId("save-item-btn"));

    expect(await screen.findByText("A name is required")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    expect(screen.getByTestId("add-item-modal")).toBeInTheDocument();
  });

  it("[AC-021] saves the changed name and note/category and shows them in the list", async () => {
    const user = userEvent.setup();
    const itemId = crypto.randomUUID();
    get.mockResolvedValue({
      data: { items: [{ id: itemId, name: "Olive oil", note: "Pantry, 500ml bottle" }] },
      error: undefined,
      response: { status: 200 },
    });
    const updated = { id: itemId, name: "Extra virgin olive oil", note: "Fridge door" };
    put.mockResolvedValue({ data: updated, error: undefined, response: { status: 200 } });

    renderScreen();

    await user.click(await screen.findByText("Olive oil"));
    expect(await screen.findByTestId("edit-item-modal")).toBeInTheDocument();

    await user.clear(screen.getByTestId("name-input-2"));
    await user.type(screen.getByTestId("name-input-2"), "Extra virgin olive oil");
    await user.clear(screen.getByTestId("note-category-optional-input-2"));
    await user.type(screen.getByTestId("note-category-optional-input-2"), "Fridge door");
    await user.click(screen.getByTestId("save-changes-btn"));

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith("/items/{item_id}", {
        params: { path: { item_id: itemId } },
        body: { name: "Extra virgin olive oil", note: "Fridge door" },
      }),
    );
    expect(await screen.findByText("Extra virgin olive oil")).toBeInTheDocument();
    expect(screen.getByText("Fridge door")).toBeInTheDocument();
    expect(screen.queryByTestId("edit-item-modal")).not.toBeInTheDocument();
  });

  it("[AC-022] shows the name-required message and does not save when the name is cleared", async () => {
    const user = userEvent.setup();
    const itemId = crypto.randomUUID();
    get.mockResolvedValue({
      data: { items: [{ id: itemId, name: "Olive oil", note: "Pantry, 500ml bottle" }] },
      error: undefined,
      response: { status: 200 },
    });

    renderScreen();

    await user.click(await screen.findByText("Olive oil"));
    await screen.findByTestId("edit-item-modal");

    await user.clear(screen.getByTestId("name-input-2"));
    await user.click(screen.getByTestId("save-changes-btn"));

    expect(await screen.findByText("A name is required")).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
    expect(screen.getByTestId("edit-item-modal")).toBeInTheDocument();
  });

  it("[AC-023] saves the item with no note/category when the note is cleared", async () => {
    const user = userEvent.setup();
    const itemId = crypto.randomUUID();
    get.mockResolvedValue({
      data: { items: [{ id: itemId, name: "Olive oil", note: "Pantry, 500ml bottle" }] },
      error: undefined,
      response: { status: 200 },
    });
    const updated = { id: itemId, name: "Olive oil", note: null };
    put.mockResolvedValue({ data: updated, error: undefined, response: { status: 200 } });

    renderScreen();

    await user.click(await screen.findByText("Olive oil"));
    await screen.findByTestId("edit-item-modal");

    await user.clear(screen.getByTestId("note-category-optional-input-2"));
    await user.click(screen.getByTestId("save-changes-btn"));

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith("/items/{item_id}", {
        params: { path: { item_id: itemId } },
        body: { name: "Olive oil", note: null },
      }),
    );
    expect(screen.queryByTestId("edit-item-modal")).not.toBeInTheDocument();
  });

  it("[AC-024] removes the item from the list once the removal is confirmed", async () => {
    const user = userEvent.setup();
    const itemId = crypto.randomUUID();
    get.mockResolvedValue({
      data: { items: [{ id: itemId, name: "Olive oil", note: "Pantry, 500ml bottle" }] },
      error: undefined,
      response: { status: 200 },
    });
    del.mockResolvedValue({ data: undefined, error: undefined, response: { status: 204 } });

    renderScreen();

    await user.click(await screen.findByText("Olive oil"));
    await screen.findByTestId("edit-item-modal");

    await user.click(screen.getByTestId("remove-item-btn"));
    expect(await screen.findByTestId("remove-olive-oil-modal")).toBeInTheDocument();

    await user.click(screen.getByTestId("remove-btn"));

    await waitFor(() =>
      expect(del).toHaveBeenCalledWith("/items/{item_id}", {
        params: { path: { item_id: itemId } },
      }),
    );
    await waitFor(() => expect(screen.queryByText("Olive oil")).not.toBeInTheDocument());
    expect(screen.queryByTestId("remove-olive-oil-modal")).not.toBeInTheDocument();
    expect(await screen.findByTestId("no-items-yet-add-your-first-item-empty")).toBeInTheDocument();
  });

  it("[AC-025] keeps the item unchanged in the inventory when removal is cancelled", async () => {
    const user = userEvent.setup();
    const itemId = crypto.randomUUID();
    get.mockResolvedValue({
      data: { items: [{ id: itemId, name: "Olive oil", note: "Pantry, 500ml bottle" }] },
      error: undefined,
      response: { status: 200 },
    });

    renderScreen();

    await user.click(await screen.findByText("Olive oil"));
    await screen.findByTestId("edit-item-modal");

    await user.click(screen.getByTestId("remove-item-btn"));
    expect(await screen.findByTestId("remove-olive-oil-modal")).toBeInTheDocument();

    await user.click(screen.getByTestId("cancel-btn-3"));

    expect(screen.queryByTestId("remove-olive-oil-modal")).not.toBeInTheDocument();
    expect(await screen.findByTestId("edit-item-modal")).toBeInTheDocument();
    expect(del).not.toHaveBeenCalled();

    await user.click(screen.getByTestId("cancel-btn-2"));
    expect(await screen.findByText("Olive oil")).toBeInTheDocument();
  });

  it("[AC-024] shows a generic error message and keeps the item when removal fails", async () => {
    const user = userEvent.setup();
    const itemId = crypto.randomUUID();
    get.mockResolvedValue({
      data: { items: [{ id: itemId, name: "Olive oil", note: "Pantry, 500ml bottle" }] },
      error: undefined,
      response: { status: 200 },
    });
    del.mockResolvedValue({
      data: undefined,
      error: { message: "boom" },
      response: { status: 500 },
    });

    renderScreen();

    await user.click(await screen.findByText("Olive oil"));
    await screen.findByTestId("edit-item-modal");
    await user.click(screen.getByTestId("remove-item-btn"));
    await screen.findByTestId("remove-olive-oil-modal");

    await user.click(screen.getByTestId("remove-btn"));

    expect(
      await screen.findByText("Something went wrong on our end. Try again in a moment."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("remove-olive-oil-modal")).toBeInTheDocument();
  });

  it("[AC-031] never asks for payment, billing or subscription details", async () => {
    get.mockResolvedValue({
      data: { items: [{ id: crypto.randomUUID(), name: "Olive oil", note: "Pantry" }] },
      error: undefined,
      response: { status: 200 },
    });
    const { container } = renderScreen();

    await screen.findByText("Olive oil");

    expect(screen.queryByText(/payment/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/billing/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/subscri/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/credit card/i)).not.toBeInTheDocument();
    expect(container.querySelector("[data-testid*='payment']")).toBeNull();
    expect(container.querySelector("[data-testid*='billing']")).toBeNull();
    expect(container.querySelector("[data-testid*='subscri']")).toBeNull();
    expect(container.querySelector("[data-testid*='card']")).toBeNull();
  });
});
