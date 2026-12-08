import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearSessionToken, getSessionToken } from "@/lib/api";

const post = vi.fn();
vi.mock("@/api/client", () => ({
  api: { POST: (...args: unknown[]) => post(...args) },
}));

import Screen from "./SignIn";

function renderScreen(initialEntry = "/sign-in") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Screen />
    </MemoryRouter>,
  );
}

describe("SignIn screen", () => {
  afterEach(() => {
    post.mockReset();
    clearSessionToken();
  });

  it("renders the sign-in form with every field and the account links", () => {
    renderScreen();

    expect(screen.getByTestId("sign-in-to-kitchen-inventory-title")).toHaveTextContent(
      "Sign in to Kitchen Inventory",
    );
    expect(screen.getByTestId("form-1")).toBeInTheDocument();
    expect(screen.getByTestId("email-input")).toBeInTheDocument();
    expect(screen.getByTestId("password-input")).toBeInTheDocument();
    expect(screen.getByTestId("sign-in-btn")).toBeInTheDocument();
    expect(screen.getByTestId("create-an-account-link")).toBeInTheDocument();
    expect(screen.getByTestId("forgot-your-password-link")).toBeInTheDocument();
  });

  it("[AC-005] signs the user in and opens the kitchen inventory on a match", async () => {
    const user = userEvent.setup();
    const token = crypto.randomUUID();
    post.mockResolvedValue({
      data: { token, account: { id: crypto.randomUUID(), email: "user@example.com" } },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "user@example.com");
    await user.type(screen.getByTestId("password-input"), "correct-password");
    await user.click(screen.getByTestId("sign-in-btn"));

    expect(post).toHaveBeenCalledWith(
      "/auth/signin",
      expect.objectContaining({
        body: { email: "user@example.com", password: "correct-password" },
      }),
    );
    expect(getSessionToken()).toBe(token);
  });

  it("[AC-006] shows the generic incorrect-credentials message on a mismatch and does not sign in", async () => {
    const user = userEvent.setup();
    post.mockResolvedValue({
      data: undefined,
      error: { message: "The email or password is incorrect." },
      response: { status: 401 },
    });
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "user@example.com");
    await user.type(screen.getByTestId("password-input"), "wrong-password");
    await user.click(screen.getByTestId("sign-in-btn"));

    expect(await screen.findByText("Email or password is incorrect")).toBeInTheDocument();
    expect(getSessionToken()).toBeNull();
  });

  it("[AC-006] does not reveal whether the email or the password was wrong", async () => {
    const user = userEvent.setup();
    post.mockResolvedValue({
      data: undefined,
      error: { message: "The email or password is incorrect." },
      response: { status: 401 },
    });
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "unknown@example.com");
    await user.type(screen.getByTestId("password-input"), "whatever123");
    await user.click(screen.getByTestId("sign-in-btn"));

    const message = await screen.findByText("Email or password is incorrect");
    expect(message).toBeInTheDocument();
    expect(screen.queryByText(/email.*does not exist/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/password.*wrong/i)).not.toBeInTheDocument();
  });

  it("shows a message for a malformed email address and does not call the API", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "not-an-email");
    await user.type(screen.getByTestId("password-input"), "somepassword");
    await user.click(screen.getByTestId("sign-in-btn"));

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("shows the session-ended message when redirected with that reason", () => {
    renderScreen("/sign-in?reason=session-ended");

    expect(screen.getByText("Your session has ended, please sign in again")).toBeInTheDocument();
  });

  it("[AC-027] the account links stack on a phone and sit side by side on a larger screen", () => {
    renderScreen();

    const row = screen.getByTestId("create-an-account-link").parentElement;
    expect(row?.className).toContain("flex-col");
    expect(row?.className).toContain("sm:flex-row");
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
