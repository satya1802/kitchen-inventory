import { expect, test } from "@playwright/test";

// US-002: sign in to an existing account, through the Sign in screen.
//
// Each test makes its own account (or, for TC-006, its own never-registered email) with
// an email unique to the run, so the suite is safe to repeat against a shared staging
// database as well as a fresh sandbox one.
function uniqueEmail(local: string): string {
  return `${local}.${Date.now()}.${Math.floor(Math.random() * 100000)}@example.com`;
}

test("TC-002 signed-out user signs in and lands on their inventory list", async ({
  page,
  browser,
}) => {
  const email = uniqueEmail("dana");
  const pw = `Kitchen-${Date.now()}-a`;

  // Precondition: an account is already registered for this email, with no items yet.
  // Create it through the sign-up screen, in its own browser context so its session
  // cannot leak into the sign-in attempt under test.
  const setupContext = await browser.newContext();
  const setupPage = await setupContext.newPage();
  await setupPage.goto("/sign-up");
  await setupPage.getByTestId("email-input").fill(email);
  await setupPage.getByTestId("password-at-least-8-characters-input").fill(pw);
  await setupPage.getByTestId("confirm-password-input").fill(pw);
  await setupPage.getByTestId("create-account-btn").click();
  await expect(setupPage).toHaveURL(/\/inventory/);
  await setupContext.close();

  // The user is signed out and on the Sign in screen.
  await page.goto("/sign-in");
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();

  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(pw);
  await page.getByTestId("sign-in-btn").click();

  // Taken away from the Sign in screen to the kitchen inventory list, which is empty.
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).not.toBeVisible();
  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
});

test("TC-005 wrong password on sign in shows a generic error", async ({ page, browser }) => {
  const email = uniqueEmail("carol");
  const correctPw = `Right-${Date.now()}-a`;
  const wrongPw = `Wrong-${Date.now()}-b`;

  // Precondition: an account is already registered for this email with a known
  // password, created in its own browser context so its session cannot leak into the
  // attempt under test.
  const setupContext = await browser.newContext();
  const setupPage = await setupContext.newPage();
  await setupPage.goto("/sign-up");
  await setupPage.getByTestId("email-input").fill(email);
  await setupPage.getByTestId("password-at-least-8-characters-input").fill(correctPw);
  await setupPage.getByTestId("confirm-password-input").fill(correctPw);
  await setupPage.getByTestId("create-account-btn").click();
  await expect(setupPage).toHaveURL(/\/inventory/);
  await setupContext.close();

  // The user is signed out and on the Sign in screen.
  await page.goto("/sign-in");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(wrongPw);
  await page.getByTestId("sign-in-btn").click();

  await expect(page.getByText("Email or password is incorrect")).toBeVisible();
  // Still on the Sign in screen, not signed in.
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();
  await expect(page).not.toHaveURL(/\/inventory/);
});

test("TC-006 unregistered email on sign in shows the same generic error", async ({ page }) => {
  const email = uniqueEmail("noone");
  const pw = `Pw-${Date.now()}-c`;

  // Precondition: no account exists for this email (it is unique to this run), and the
  // user is signed out and on the Sign in screen.
  await page.goto("/sign-in");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(pw);
  await page.getByTestId("sign-in-btn").click();

  // The exact same generic message as a wrong password: no account existence is
  // revealed.
  await expect(page.getByText("Email or password is incorrect")).toBeVisible();
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();
  await expect(page).not.toHaveURL(/\/inventory/);
});
