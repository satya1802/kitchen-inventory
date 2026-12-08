import { expect, test, type Page } from "@playwright/test";

// US-012: the app is free to use -- signing up, signing in and managing items never
// shows a payment, billing or subscription prompt.
//
// Each test makes its own account with an email unique to the run, so the suite is safe
// to repeat against a shared staging database as well as a fresh sandbox one.
function uniqueEmail(local: string): string {
  return `${local}.${Date.now()}.${Math.floor(Math.random() * 100000)}@example.com`;
}

// No screen in this app is meant to ever show a payment, billing, subscription or card
// prompt: there are no test IDs for such fields to check are absent, so this checks the
// page's whole visible text for the words such a prompt would use.
async function expectNoPaymentPrompt(page: Page): Promise<void> {
  await expect(page.locator("body")).not.toContainText(
    /payment|billing|subscription|credit card|card number|cvv|cvc|upgrade to (pro|premium)|free trial/i,
  );
}

async function signUp(page: Page, email: string, pw: string): Promise<void> {
  await page.goto("/sign-up");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-at-least-8-characters-input").fill(pw);
  await page.getByTestId("confirm-password-input").fill(pw);
  await page.getByTestId("create-account-btn").click();
  await expect(page).toHaveURL(/\/inventory/);
}

test("TC-076 full sign-up and item lifecycle never shows a payment, billing or subscription prompt", async ({
  page,
}) => {
  const email = uniqueEmail("freeuser1");
  const pw = `Kitchen-${Date.now()}-a`;

  // Precondition: no account exists yet for this email -- true by construction, since
  // the email is unique to this run.

  // Step 1: open the Create account screen. Only the account-creation fields are
  // shown, with no payment, billing or card field anywhere.
  await page.goto("/sign-up");
  await expect(page.getByTestId("create-your-account-title")).toBeVisible();
  await expect(page.getByTestId("email-input")).toBeVisible();
  await expect(page.getByTestId("password-at-least-8-characters-input")).toBeVisible();
  await expect(page.getByTestId("confirm-password-input")).toBeVisible();
  await expectNoPaymentPrompt(page);

  // Step 2: enter an email and password and create the account.
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-at-least-8-characters-input").fill(pw);
  await page.getByTestId("confirm-password-input").fill(pw);
  await page.getByTestId("create-account-btn").click();

  // The account is created and My kitchen opens directly: no payment, billing or
  // subscription step at any point.
  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
  await expectNoPaymentPrompt(page);

  // Step 3: click Add item. The modal shows only name and note fields, with no
  // payment or billing field.
  await page.getByTestId("add-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();
  await expect(page.getByTestId("name-input")).toBeVisible();
  await expect(page.getByTestId("note-category-optional-input")).toBeVisible();
  await expectNoPaymentPrompt(page);

  // Step 4: enter a name and note and save.
  await page.getByTestId("name-input").fill("Olive oil");
  await page.getByTestId("note-category-optional-input").fill("Pantry");
  await page.getByTestId("save-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).not.toBeVisible();

  // The item is saved and appears in the list, with no charge, payment or
  // subscription message shown.
  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();
  await expect(list.getByText("Olive oil")).toBeVisible();
  await expectNoPaymentPrompt(page);

  // Step 5: open the Olive oil entry for editing. The modal shows only the name and
  // note fields, with no payment or billing field.
  await list.getByText("Olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await expect(page.getByTestId("name-input-2")).toBeVisible();
  await expect(page.getByTestId("note-category-optional-input-2")).toBeVisible();
  await expectNoPaymentPrompt(page);

  // Step 6: change the name and save the changes.
  await page.getByTestId("name-input-2").fill("Extra virgin olive oil");
  await page.getByTestId("save-changes-btn").click();
  await expect(page.getByTestId("edit-item-modal")).not.toBeVisible();

  // The change is saved, and the updated name appears in the list, with no payment,
  // billing or subscription prompt at any point.
  await expect(list.getByText("Extra virgin olive oil")).toBeVisible();
  await expectNoPaymentPrompt(page);

  // Step 7: open the Extra virgin olive oil entry for editing again. The remove
  // button is shown, with no payment or billing field.
  await list.getByText("Extra virgin olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await expect(page.getByTestId("remove-item-btn")).toBeVisible();
  await expectNoPaymentPrompt(page);

  // Step 8: click Remove, then confirm on the removal modal.
  await page.getByTestId("remove-item-btn").click();
  await expect(page.getByTestId("remove-olive-oil-modal")).toBeVisible();
  await expectNoPaymentPrompt(page);
  await page.getByTestId("remove-btn").click();
  await expect(page.getByTestId("remove-olive-oil-modal")).not.toBeVisible();

  // The item is removed with no payment, billing or subscription prompt at any point.
  await expectNoPaymentPrompt(page);

  // Post-conditions: the account is signed in, and its inventory is empty again.
  await expect(page.getByTestId("my-kitchen-title")).toBeVisible();
  await expect(list.getByText("Extra virgin olive oil")).not.toBeVisible();
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
});

test("TC-077 signing in to an existing free account never shows a payment prompt", async ({
  page,
}) => {
  const email = uniqueEmail("freeuser2");
  const pw = `Kitchen-${Date.now()}-b`;

  // Precondition: an account already exists for this email -- created here, through
  // the app's own sign-up screen, then signed out so the Sign in screen can be
  // exercised under test against a real existing account.
  await signUp(page, email, pw);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();

  // Step 1: open the Sign in screen. Only the sign-in fields are shown, with no
  // payment, billing or card field.
  await page.goto("/sign-in");
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();
  await expect(page.getByTestId("email-input")).toBeVisible();
  await expect(page.getByTestId("password-input")).toBeVisible();
  await expect(page.getByTestId("sign-in-btn")).toBeVisible();
  await expectNoPaymentPrompt(page);

  // Step 2: enter the email and password and sign in.
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(pw);
  await page.getByTestId("sign-in-btn").click();

  // Sign in succeeds and My kitchen opens directly, with no payment, billing or
  // subscription step shown.
  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
  await expectNoPaymentPrompt(page);

  // Post-condition: the account's inventory is unchanged -- still empty, as it was
  // left after sign-up.
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
});
