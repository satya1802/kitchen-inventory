import { expect, test, type Page } from "@playwright/test";

// US-006: view the kitchen inventory list, on the My kitchen screen.
//
// Each test makes its own account with an email unique to the run, so the suite is safe
// to repeat against a shared staging database as well as a fresh sandbox one.
function uniqueEmail(local: string): string {
  return `${local}.${Date.now()}.${Math.floor(Math.random() * 100000)}@example.com`;
}

async function signUp(page: Page, email: string, pw: string): Promise<void> {
  await page.goto("/sign-up");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-at-least-8-characters-input").fill(pw);
  await page.getByTestId("confirm-password-input").fill(pw);
  await page.getByTestId("create-account-btn").click();
  await expect(page).toHaveURL(/\/inventory/);
}

async function addItem(page: Page, name: string, note?: string): Promise<void> {
  await page.getByTestId("add-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();
  await page.getByTestId("name-input").fill(name);
  if (note) {
    await page.getByTestId("note-category-optional-input").fill(note);
  }
  await page.getByTestId("save-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).not.toBeVisible();
}

test("TC-009 Signed-in user with items sees each item's name and note", async ({ page }) => {
  const email = uniqueEmail("luis");
  const pw = `Kitchen-${Date.now()}-a`;

  await signUp(page, email, pw);

  await addItem(page, "Olive oil", "Pantry");
  await addItem(page, "Pasta", "Dry goods");

  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();

  // Both items' names and notes are shown, matching the actual items present.
  await expect(list.getByText("Olive oil")).toBeVisible();
  await expect(list.getByText("Pantry")).toBeVisible();
  await expect(list.getByText("Pasta")).toBeVisible();
  await expect(list.getByText("Dry goods")).toBeVisible();

  // The list's displayed count reflects the actual number of items shown (2), not a
  // fixed number: the `12-items-list` test id is a static identifier, not a claim about
  // the count the screen displays.
  await expect(list.getByRole("listitem")).toHaveCount(2);
});

test("TC-010 Item without a note shows only its name", async ({ page }) => {
  const email = uniqueEmail("luis");
  const pw = `Kitchen-${Date.now()}-b`;

  await signUp(page, email, pw);

  await addItem(page, "Milk");

  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();

  const items = list.getByRole("listitem");
  // The displayed count reflects the single item actually present, not a fixed number.
  await expect(items).toHaveCount(1);

  // Milk is listed showing only its name, with no note text shown alongside it.
  await expect(items.first()).toHaveText(/^\s*Milk\s*$/);
});

test("TC-012 Signed-out user cannot view the inventory list", async ({ page, browser }) => {
  const email = uniqueEmail("luis");
  const pw = `Kitchen-${Date.now()}-c`;

  // Precondition: Luis's account exists, with an item, set up in its own browser
  // context so its session cannot leak into the signed-out attempt under test.
  const setupContext = await browser.newContext();
  const setupPage = await setupContext.newPage();
  await signUp(setupPage, email, pw);
  await addItem(setupPage, "Olive oil", "Pantry");
  await setupContext.close();

  // `page` has never signed in: trying to reach the My kitchen screen while signed out.
  await page.goto("/inventory");

  // Sent to the sign-in screen instead of seeing any inventory list.
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();

  // No inventory items or list are shown anywhere on screen.
  await expect(page.getByTestId("my-kitchen-title")).not.toBeVisible();
  await expect(page.getByTestId("12-items-list")).not.toBeVisible();
  await expect(page.getByText("Olive oil")).not.toBeVisible();
});

test("TC-014 New signed-in user with no items sees the empty-state message", async ({ page }) => {
  const email = uniqueEmail("nina");
  const pw = `Kitchen-${Date.now()}-d`;

  await signUp(page, email, pw);

  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
  await expect(page.getByText("No items yet. Add your first item.")).toBeVisible();
});
