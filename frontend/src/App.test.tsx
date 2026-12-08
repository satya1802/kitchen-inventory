import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearSessionToken, getSessionToken, setSessionToken } from "@/lib/api";

const get = vi.fn();
const post = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => get(...args),
    POST: (...args: unknown[]) => post(...args),
  },
}));

import App from "./App";

describe("App", () => {
  afterEach(() => {
    get.mockReset();
    post.mockReset();
    clearSessionToken();
  });

  it("renders a screen inside the app shell and shows its menu", async () => {
    setSessionToken(crypto.randomUUID());
    get.mockResolvedValue({ data: { items: [] }, error: undefined, response: { status: 200 } });

    render(
      <MemoryRouter initialEntries={["/inventory"]}>
        <App />
      </MemoryRouter>,
    );
    await waitFor(() => expect(get).toHaveBeenCalled());
    // getAllByText, not getByText: the page may repeat its menu item's text.
    expect(screen.getAllByText("My kitchen").length).toBeGreaterThan(0);
  });

  it("[AC-013] redirects straight to Sign in with the session-ended message when there is no session", () => {
    render(
      <MemoryRouter initialEntries={["/inventory"]}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("sign-in-to-kitchen-inventory-title")).toBeInTheDocument();
    expect(screen.getByText("Your session has ended, please sign in again")).toBeInTheDocument();
    expect(screen.queryByTestId("my-kitchen-title")).not.toBeInTheDocument();
  });

  it("[AC-012] redirects an inventory screen to Sign in with the session-ended message once the session has expired", async () => {
    setSessionToken(crypto.randomUUID());
    get.mockResolvedValue({
      data: undefined,
      error: { message: "expired" },
      response: { status: 401 },
    });

    render(
      <MemoryRouter initialEntries={["/inventory"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText("Your session has ended, please sign in again"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("my-kitchen-title")).not.toBeInTheDocument();
    expect(getSessionToken()).toBeNull();
  });

  it("[AC-011] signing out revokes the session and sends the user back to Sign in", async () => {
    const user = userEvent.setup();
    setSessionToken(crypto.randomUUID());
    get.mockResolvedValue({ data: { items: [] }, error: undefined, response: { status: 200 } });
    post.mockResolvedValue({ data: {}, error: undefined, response: { status: 200 } });

    render(
      <MemoryRouter initialEntries={["/inventory"]}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => expect(get).toHaveBeenCalled());
    await user.click(screen.getByText("Sign out"));

    await waitFor(() => expect(post).toHaveBeenCalledWith("/auth/signout"));
    expect(await screen.findByTestId("sign-in-to-kitchen-inventory-title")).toBeInTheDocument();
    expect(getSessionToken()).toBeNull();
  });
});
