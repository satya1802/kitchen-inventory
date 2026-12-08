import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearSessionToken, getSessionToken } from "@/lib/api";

const post = vi.fn();
vi.mock("@/api/client", () => ({
  api: { POST: (...args: unknown[]) => post(...args) },
}));

import Screen from "./SignUp";

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={["/sign-up"]}>
      <Screen />
    </MemoryRouter>,
  );
}

describe("SignUp screen", () => {
  afterEach(() => {
    post.mockReset();
    clearSessionToken();
  });

  it("[AC-001] renders the create-account form with every field and the sign-in link", () => {
    renderScreen();

    expect(screen.getByTestId("create-your-account-title")).toHaveTextContent(
      "Create your account",
    );
    expect(screen.getByTestId("form-1")).toBeInTheDocument();
    expect(screen.getByTestId("email-input")).toBeInTheDocument();
    expect(screen.getByTestId("password-at-least-8-characters-input")).toBeInTheDocument();
    expect(screen.getByTestId("confirm-password-input")).toBeInTheDocument();
    expect(screen.getByTestId("create-account-btn")).toBeInTheDocument();
    expect(screen.getByTestId("already-have-an-account-sign-in-link")).toBeInTheDocument();
  });

  it("[AC-003] shows a message for a malformed email address and does not call the API", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "not-an-email");
    await user.type(screen.getByTestId("password-at-least-8-characters-input"), "longenoughpw");
    await user.type(screen.getByTestId("confirm-password-input"), "longenoughpw");
    await user.click(screen.getByTestId("create-account-btn"));

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-003] shows a message for a password under the minimum length and does not call the API", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "new.user@example.com");
    await user.type(screen.getByTestId("password-at-least-8-characters-input"), "short");
    await user.click(screen.getByTestId("create-account-btn"));

    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-002] shows the taken-email message when the API reports a conflict", async () => {
    const user = userEvent.setup();
    post.mockResolvedValue({
      data: undefined,
      error: { message: "An account with this email address already exists." },
      response: { status: 409 },
    });
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "taken@example.com");
    await user.type(screen.getByTestId("password-at-least-8-characters-input"), "longenoughpw");
    await user.type(screen.getByTestId("confirm-password-input"), "longenoughpw");
    await user.click(screen.getByTestId("create-account-btn"));

    expect(await screen.findByText("That email is already in use")).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith(
      "/auth/signup",
      expect.objectContaining({ body: { email: "taken@example.com", password: "longenoughpw" } }),
    );
  });

  it("[AC-001] creates the account, stores the session token and signs the user in", async () => {
    const user = userEvent.setup();
    const token = crypto.randomUUID();
    post.mockResolvedValue({
      data: { token, account: { id: crypto.randomUUID(), email: "new.user@example.com" } },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "new.user@example.com");
    await user.type(screen.getByTestId("password-at-least-8-characters-input"), "longenoughpw");
    await user.type(screen.getByTestId("confirm-password-input"), "longenoughpw");
    await user.click(screen.getByTestId("create-account-btn"));

    await waitFor(() => expect(getSessionToken()).toBe(token));
  });

  it("[AC-027] the create-account button fills the width of its centered, max-width card", () => {
    const { container } = renderScreen();

    const card = container.querySelector("form[data-testid='form-1']")?.parentElement;
    expect(card?.className).toContain("max-w-[460px]");
    expect(screen.getByTestId("create-account-btn").className).toContain("w-full");
  });

  it("[AC-031] never asks for payment, billing or subscription details", () => {
    const { container } = renderScreen();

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
