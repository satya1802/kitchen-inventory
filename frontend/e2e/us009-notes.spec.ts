import { expect, test, type Page } from "@playwright/test";

// US-009: remove a kitchen item, with a confirmation step that can be cancelled, on the
// My kitchen screen.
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

test("TC-061 User removes an item and confirms", async ({ page }) => {
  const email = uniqueEmail("alice.chen");
  const pw = `Kitchen-${Date.now()}-a`;

  // Precondition: Alice's account, with "Olive oil" (note "Cooking") in her inventory --
  // created here, signed in, through the app's own sign-up screen.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toBeVisible();
  await addItem(page, "Olive oil", "Cooking");

  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();
  await expect(list.getByText("Olive oil")).toBeVisible();

  // Step: click on the item "Olive oil" in the list.
  await list.getByText("Olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await expect(page.getByTestId("name-input-2")).toHaveValue("Olive oil");
  await expect(page.getByTestId("note-category-optional-input-2")).toHaveValue("Cooking");

  // Step: click Remove item.
  await page.getByTestId("remove-item-btn").click();
  await expect(page.getByTestId("remove-olive-oil-modal")).toBeVisible();

  // Step: click Remove to confirm.
  await page.getByTestId("remove-btn").click();
  await expect(page.getByTestId("remove-olive-oil-modal")).not.toBeVisible();

  // The item is deleted and no longer shows in the inventory list.
  await expect(list.getByText("Olive oil")).not.toBeVisible();
});

test("TC-062 User cancels removing an item", async ({ page }) => {
  const email = uniqueEmail("bob.martinez");
  const pw = `Kitchen-${Date.now()}-b`;

  // Precondition: Bob's account, with "Olive oil" (note "Cooking") in his inventory --
  // created here, signed in, through the app's own sign-up screen.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toBeVisible();
  await addItem(page, "Olive oil", "Cooking");

  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();
  await expect(list.getByText("Olive oil")).toBeVisible();

  // Step: click on the item "Olive oil" in the list.
  await list.getByText("Olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();

  // Step: click Remove item.
  await page.getByTestId("remove-item-btn").click();
  await expect(page.getByTestId("remove-olive-oil-modal")).toBeVisible();

  // Step: click Cancel instead of confirming.
  await page.getByTestId("cancel-btn-3").click();
  await expect(page.getByTestId("remove-olive-oil-modal")).not.toBeVisible();

  // The edit modal (opened before the removal confirmation) still has the item's
  // original, untouched details -- then it is closed to look at the list underneath.
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await expect(page.getByTestId("name-input-2")).toHaveValue("Olive oil");
  await expect(page.getByTestId("note-category-optional-input-2")).toHaveValue("Cooking");
  await page.getByTestId("cancel-btn-2").click();
  await expect(page.getByTestId("edit-item-modal")).not.toBeVisible();

  // The item still appears unchanged in the inventory list.
  await expect(list.getByText("Olive oil")).toBeVisible();
  await expect(list.getByText("Cooking")).toBeVisible();
});
