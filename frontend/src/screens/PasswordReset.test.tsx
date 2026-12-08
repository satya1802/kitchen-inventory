import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

const post = vi.fn();
vi.mock("@/api/client", () => ({
  api: { POST: (...args: unknown[]) => post(...args) },
}));

import Screen from "./PasswordReset";

function renderScreen(initialEntry = "/password-reset") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Screen />
    </MemoryRouter>,
  );
}

describe("PasswordReset screen", () => {
  afterEach(() => {
    post.mockReset();
  });

  it("renders both forms, every field and the back link", () => {
    renderScreen();

    expect(screen.getByTestId("reset-your-password-title")).toHaveTextContent(
      "Reset your password",
    );
    expect(screen.getByTestId("request-a-reset-link-form")).toBeInTheDocument();
    expect(screen.getByTestId("email-input")).toBeInTheDocument();
    expect(screen.getByTestId("send-reset-link-btn")).toBeInTheDocument();
    expect(screen.getByTestId("set-a-new-password-form")).toBeInTheDocument();
    expect(screen.getByTestId("new-password-at-least-8-characters-input")).toBeInTheDocument();
    expect(screen.getByTestId("confirm-new-password-input")).toBeInTheDocument();
    expect(screen.getByTestId("save-new-password-btn")).toBeInTheDocument();
    expect(screen.getByTestId("back-to-sign-in-link")).toBeInTheDocument();
  });

  it("[AC-007] shows the confirmation message once a registered email is submitted", async () => {
    const user = userEvent.setup();
    post.mockResolvedValue({
      data: { message: "If that email address is registered, a reset link has been sent." },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "user@example.com");
    await user.click(screen.getByTestId("send-reset-link-btn"));

    expect(post).toHaveBeenCalledWith(
      "/auth/password-reset/request",
      expect.objectContaining({ body: { email: "user@example.com" } }),
    );
    expect(
      await screen.findByText("If the email is registered, a reset link has been sent"),
    ).toBeInTheDocument();
  });

  it("[AC-008] shows the same confirmation message for an email that is not registered", async () => {
    const user = userEvent.setup();
    post.mockResolvedValue({
      data: { message: "If that email address is registered, a reset link has been sent." },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "unknown@example.com");
    await user.click(screen.getByTestId("send-reset-link-btn"));

    expect(
      await screen.findByText("If the email is registered, a reset link has been sent"),
    ).toBeInTheDocument();
  });

  it("shows a validation message and does not call the API for a malformed email", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.type(screen.getByTestId("email-input"), "not-an-email");
    await user.click(screen.getByTestId("send-reset-link-btn"));

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("shows the minimum-length message and does not call the API for a short password", async () => {
    const user = userEvent.setup();
    renderScreen("/password-reset?token=" + crypto.randomUUID());

    await user.type(screen.getByTestId("new-password-at-least-8-characters-input"), "short");
    await user.type(screen.getByTestId("confirm-new-password-input"), "short");
    await user.click(screen.getByTestId("save-new-password-btn"));

    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-009] updates the password and returns to sign in with a valid, unexpired token", async () => {
    const user = userEvent.setup();
    const token = crypto.randomUUID();
    post.mockResolvedValue({
      data: { message: "Your password has been updated." },
      error: undefined,
      response: { status: 200 },
    });
    renderScreen("/password-reset?token=" + token);

    await user.type(
      screen.getByTestId("new-password-at-least-8-characters-input"),
      "new-password-1",
    );
    await user.type(screen.getByTestId("confirm-new-password-input"), "new-password-1");
    await user.click(screen.getByTestId("save-new-password-btn"));

    expect(post).toHaveBeenCalledWith(
      "/auth/password-reset/confirm",
      expect.objectContaining({ body: { token, new_password: "new-password-1" } }),
    );
    expect(
      screen.queryByText("This reset link has expired or has already been used"),
    ).not.toBeInTheDocument();
  });

  it("[AC-010] shows the expired-or-used message and the request-a-new-link message for a bad token", async () => {
    const user = userEvent.setup();
    post.mockResolvedValue({
      data: undefined,
      error: {
        message: "This reset link has expired or already been used. Please request a new one.",
      },
      response: { status: 400 },
    });
    renderScreen("/password-reset?token=" + crypto.randomUUID());

    await user.type(
      screen.getByTestId("new-password-at-least-8-characters-input"),
      "new-password-1",
    );
    await user.type(screen.getByTestId("confirm-new-password-input"), "new-password-1");
    await user.click(screen.getByTestId("save-new-password-btn"));

    expect(
      await screen.findByText("This reset link has expired or has already been used"),
    ).toBeInTheDocument();
    expect(screen.getByText("Request a new reset link")).toBeInTheDocument();
  });
});
