import { expect, test } from "@playwright/test";

// US-001: sign up for a personal account, through the Create account screen.
//
// Each test makes its own account with an email unique to the run, so the suite is safe
// to repeat against a shared staging database as well as a fresh sandbox one.
function uniqueEmail(local: string): string {
  return `${local}.${Date.now()}.${Math.floor(Math.random() * 100000)}@example.com`;
}

const PASSWORD = "Secret123!";

test("TC-016 user creates an account through the sign-up screen", async ({ page }) => {
  const email = uniqueEmail("dave");

  await page.goto("/sign-up");
  await expect(page.getByTestId("create-your-account-title")).toBeVisible();

  const emailField = page.getByTestId("email-input");
  await emailField.fill(email);
  await expect(emailField).toHaveValue(email);

  const passwordField = page.getByTestId("password-at-least-8-characters-input");
  await passwordField.fill(PASSWORD);
  await expect(passwordField).toHaveAttribute("type", "password");

  const confirmField = page.getByTestId("confirm-password-input");
  await confirmField.fill(PASSWORD);
  await expect(confirmField).toHaveAttribute("type", "password");

  await page.getByTestId("create-account-btn").click();

  // Taken off the Create account screen, signed in, with an empty inventory.
  await expect(page.getByTestId("create-your-account-title")).not.toBeVisible();
  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
});

test("TC-018 user sees duplicate email message on sign-up screen", async ({ page, browser }) => {
  const email = uniqueEmail("frank");

  // Precondition: an account already exists for this email. Create it through the
  // sign-up screen itself, in its own browser context so its session cannot leak into
  // the attempt under test.
  const setupContext = await browser.newContext();
  const setupPage = await setupContext.newPage();
  await setupPage.goto("/sign-up");
  await setupPage.getByTestId("email-input").fill(email);
  await setupPage.getByTestId("password-at-least-8-characters-input").fill(PASSWORD);
  await setupPage.getByTestId("confirm-password-input").fill(PASSWORD);
  await setupPage.getByTestId("create-account-btn").click();
  await expect(setupPage).toHaveURL(/\/inventory/);
  await setupContext.close();

  await page.goto("/sign-up");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-at-least-8-characters-input").fill(PASSWORD);
  await page.getByTestId("confirm-password-input").fill(PASSWORD);
  await page.getByTestId("create-account-btn").click();

  await expect(page.getByText("That email is already in use")).toBeVisible();
  // Still on the Create account screen, not signed in.
  await expect(page.getByTestId("create-your-account-title")).toBeVisible();
  await expect(page).not.toHaveURL(/\/inventory/);
});

test("TC-022 user sees invalid email message on sign-up screen", async ({ page }) => {
  await page.goto("/sign-up");

  await page.getByTestId("email-input").fill("ian.example.com");
  await page.getByTestId("password-at-least-8-characters-input").fill(PASSWORD);
  await page.getByTestId("confirm-password-input").fill(PASSWORD);
  await page.getByTestId("create-account-btn").click();

  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByTestId("create-your-account-title")).toBeVisible();
  await expect(page).not.toHaveURL(/\/inventory/);
});

test("TC-023 user sees weak password message on sign-up screen", async ({ page }) => {
  const email = uniqueEmail("julia");

  await page.goto("/sign-up");

  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-at-least-8-characters-input").fill("weak12");
  await page.getByTestId("confirm-password-input").fill("weak12");
  await page.getByTestId("create-account-btn").click();

  await expect(page.getByText("Password must be at least 8 characters")).toBeVisible();
  await expect(page.getByTestId("create-your-account-title")).toBeVisible();
  await expect(page).not.toHaveURL(/\/inventory/);
});

test("TC-025 password characters are masked while signing up", async ({ page }) => {
  const email = uniqueEmail("laura");

  await page.goto("/sign-up");

  await page.getByTestId("email-input").fill(email);

  const passwordField = page.getByTestId("password-at-least-8-characters-input");
  await passwordField.fill(PASSWORD);
  // A masked field stays type="password" throughout: the browser never renders the
  // typed characters as plain text, no matter what value it holds.
  await expect(passwordField).toHaveAttribute("type", "password");
  await expect(passwordField).not.toHaveAttribute("type", "text");

  const confirmField = page.getByTestId("confirm-password-input");
  await confirmField.fill(PASSWORD);
  await expect(confirmField).toHaveAttribute("type", "password");
  await expect(confirmField).not.toHaveAttribute("type", "text");

  // The password is never visible in the page's own text content.
  await expect(page.locator("body")).not.toContainText(PASSWORD);

  await page.getByTestId("create-account-btn").click();

  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.locator("body")).not.toContainText(PASSWORD);
});
