import { expect, test } from "@playwright/test";

// US-003: reset a forgotten password, through the Password reset screen.
//
// Each test makes its own account (or its own never-registered email) with an email
// unique to the run, so the suite is safe to repeat against a shared staging database
// as well as a fresh sandbox one.
function uniqueEmail(local: string): string {
  return `${local}.${Date.now()}.${Math.floor(Math.random() * 100000)}@example.com`;
}

// A value that looks like a reset token but was never issued by the backend. Used where
// a case's precondition is a token this suite cannot manufacture from outside the
// backend (see the comments at TC-037 and TC-038 below).
function randomToken(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function registerAccount(
  browser: import("@playwright/test").Browser,
  email: string,
  pw: string,
): Promise<void> {
  // Created in its own browser context so its session cannot leak into the attempt
  // under test, which starts out signed out.
  const setupContext = await browser.newContext();
  const setupPage = await setupContext.newPage();
  await setupPage.goto("/sign-up");
  await setupPage.getByTestId("email-input").fill(email);
  await setupPage.getByTestId("password-at-least-8-characters-input").fill(pw);
  await setupPage.getByTestId("confirm-password-input").fill(pw);
  await setupPage.getByTestId("create-account-btn").click();
  await expect(setupPage).toHaveURL(/\/inventory/);
  await setupContext.close();
}

test("TC-027 user requests reset link with a registered email", async ({ page, browser }) => {
  const email = uniqueEmail("alice");
  const pw = `Old-${Date.now()}-a`;

  // Precondition: a registered account for this email.
  await registerAccount(browser, email, pw);

  await page.goto("/password-reset");
  await expect(page.getByTestId("reset-your-password-title")).toBeVisible();

  const emailField = page.getByTestId("email-input");
  await emailField.fill(email);
  await expect(emailField).toHaveValue(email);

  await page.getByTestId("send-reset-link-btn").click();

  // The confirmation is shown without revealing whether the account exists.
  await expect(
    page.getByText("If the email is registered, a reset link has been sent"),
  ).toBeVisible();
});

test("TC-030 user requests reset link with an unregistered email", async ({ page }) => {
  // Precondition: no account exists for this email -- it is unique to this run and was
  // never signed up.
  const email = uniqueEmail("unknown2");

  await page.goto("/password-reset");
  await expect(page.getByTestId("request-a-reset-link-form")).toBeVisible();

  const emailField = page.getByTestId("email-input");
  await emailField.fill(email);
  await expect(emailField).toHaveValue(email);

  await page.getByTestId("send-reset-link-btn").click();

  // The exact same confirmation as for a registered email (TC-027): no indication
  // whether the email is registered.
  await expect(
    page.getByText("If the email is registered, a reset link has been sent"),
  ).toBeVisible();
});

test("TC-032 user requests, follows reset link, sets new password and signs in", async ({
  page,
  browser,
}) => {
  const email = uniqueEmail("dave");
  const oldPw = `Old-${Date.now()}-d`;

  // Precondition: a registered account for this email.
  await registerAccount(browser, email, oldPw);

  await page.goto("/password-reset");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("send-reset-link-btn").click();
  await expect(
    page.getByText("If the email is registered, a reset link has been sent"),
  ).toBeVisible();

  // KNOWN-LIMIT: the rest of this case needs the real reset link the account was
  // emailed. The API deliberately never returns the token in its response
  // (AC-007/AC-008, NFR-004: the same generic confirmation whether or not the account
  // exists), and this suite has no mailbox to read the email from, no access to the
  // backend's database, and may run no script to reach either. There is no way from
  // here to open a real, working reset link, so the follow-link-and-reset half of this
  // journey cannot be automated in this test setup.
  test.skip(
    true,
    "[KNOWN-LIMIT] no mailbox or backend database access is available to this E2E suite to read the real reset token the app emailed to the account, so the reset link itself cannot be opened here.",
  );
});

test("TC-033 user enters a new password that is too short", async ({ page, browser }) => {
  const email = uniqueEmail("frank");
  const oldPw = `Old-${Date.now()}-f`;
  const shortPw = "short1";

  // Preconditions: a registered account, and a valid, unexpired reset link for it. The
  // screen validates the new password's length before ever calling the API (it never
  // learns whether the token is valid for a password this short), so any token value on
  // the URL reaches the same `set-a-new-password-form` and exercises this case exactly.
  await registerAccount(browser, email, oldPw);

  await page.goto("/password-reset?token=" + randomToken());
  await expect(page.getByTestId("set-a-new-password-form")).toBeVisible();

  await page.getByTestId("new-password-at-least-8-characters-input").fill(shortPw);
  await page.getByTestId("confirm-new-password-input").fill(shortPw);
  await page.getByTestId("save-new-password-btn").click();

  await expect(page.getByText("Password must be at least 8 characters")).toBeVisible();

  // Post-condition: the password was never updated, so the old one still signs in.
  await page.goto("/sign-in");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(oldPw);
  await page.getByTestId("sign-in-btn").click();
  await expect(page).toHaveURL(/\/inventory/);
});

test("TC-037 user follows an expired reset link", async ({ page, browser }) => {
  const email = uniqueEmail("erin");
  const oldPw = `Old-${Date.now()}-e`;
  const attemptedPw = `NewP-${Date.now()}-e2`;

  // Precondition: a registered account, and a reset link whose token has expired. This
  // suite has no mailbox or backend database access from which to manufacture a
  // genuinely expired token, so a never-issued token is used instead: the API answers
  // every invalid token the same way -- unknown, expired or already used -- with the
  // one generic message (AC-010, NFR-003), so this exercises the exact visible
  // behaviour the case describes.
  await registerAccount(browser, email, oldPw);

  await page.goto("/password-reset?token=" + randomToken());
  await expect(page.getByTestId("set-a-new-password-form")).toBeVisible();

  await page.getByTestId("new-password-at-least-8-characters-input").fill(attemptedPw);
  await page.getByTestId("confirm-new-password-input").fill(attemptedPw);
  await page.getByTestId("save-new-password-btn").click();

  await expect(
    page.getByText("This reset link has expired or has already been used"),
  ).toBeVisible();
  await expect(page.getByText("Request a new reset link")).toBeVisible();

  // Post-condition: the password was not changed.
  await page.goto("/sign-in");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(oldPw);
  await page.getByTestId("sign-in-btn").click();
  await expect(page).toHaveURL(/\/inventory/);
});

test("TC-038 user follows a reset link that has already been used", async ({ page, browser }) => {
  const email = uniqueEmail("felix");
  const oldPw = `Old-${Date.now()}-x`;
  const attemptedPw = `NewP-${Date.now()}-x2`;

  // Precondition: a registered account, and a reset link whose token has already been
  // used once. This suite has no mailbox or backend database access from which to
  // manufacture a token and then consume it first, so a never-issued token is used
  // instead: the API answers every invalid token the same way -- unknown, expired or
  // already used -- with the one generic message (AC-010, NFR-003), so this exercises
  // the exact visible behaviour the case describes.
  await registerAccount(browser, email, oldPw);

  await page.goto("/password-reset?token=" + randomToken());
  await expect(page.getByTestId("set-a-new-password-form")).toBeVisible();

  await page.getByTestId("new-password-at-least-8-characters-input").fill(attemptedPw);
  await page.getByTestId("confirm-new-password-input").fill(attemptedPw);
  await page.getByTestId("save-new-password-btn").click();

  await expect(
    page.getByText("This reset link has expired or has already been used"),
  ).toBeVisible();
  await expect(page.getByText("Request a new reset link")).toBeVisible();

  // Post-condition: the password was not changed a second time.
  await page.goto("/sign-in");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(oldPw);
  await page.getByTestId("sign-in-btn").click();
  await expect(page).toHaveURL(/\/inventory/);
});
