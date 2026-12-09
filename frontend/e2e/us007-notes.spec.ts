import { expect, test, type Page } from "@playwright/test";

// US-007: add a kitchen item, with or without a note, from the My kitchen screen.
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

test("TC-040 Add item with name only through the UI", async ({ page }) => {
  const email = uniqueEmail("maria");
  const pw = `Kitchen-${Date.now()}-a`;

  // Precondition: Maria's account, on the My kitchen screen, with no item named Oat
  // milk -- a brand new account has none.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  const list = page.getByTestId("12-items-list");
  await expect(page.getByText("Oat milk")).not.toBeVisible();

  // Step: open the add-item form.
  await page.getByTestId("add-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();
  await expect(page.getByTestId("form-1")).toBeVisible();

  // Step: type the name only.
  const nameField = page.getByTestId("name-input");
  await nameField.fill("Oat milk");
  await expect(nameField).toHaveValue("Oat milk");

  // Step: save.
  await page.getByTestId("save-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).not.toBeVisible();

  // The item shows in the list with no note.
  await expect(list).toBeVisible();
  const items = list.getByRole("listitem");
  await expect(items).toHaveCount(1);
  await expect(items.first()).toHaveText(/^\s*Oat milk\s*$/);
});

test("TC-042 Add item with name and note through the UI", async ({ page }) => {
  const email = uniqueEmail("maria");
  const pw = `Kitchen-${Date.now()}-b`;

  // Precondition: Maria's account, on the My kitchen screen, with no item named Olive
  // oil -- a brand new account has none.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  const list = page.getByTestId("12-items-list");
  await expect(page.getByText("Olive oil")).not.toBeVisible();

  // Step: open the add-item form.
  await page.getByTestId("add-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();
  await expect(page.getByTestId("form-1")).toBeVisible();

  // Step: type the name.
  const nameField = page.getByTestId("name-input");
  await nameField.fill("Olive oil");
  await expect(nameField).toHaveValue("Olive oil");

  // Step: type the note.
  const noteField = page.getByTestId("note-category-optional-input");
  await noteField.fill("Pantry - opened");
  await expect(noteField).toHaveValue("Pantry - opened");

  // Step: save.
  await page.getByTestId("save-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).not.toBeVisible();

  // The item shows in the list together with its note.
  await expect(list).toBeVisible();
  await expect(list.getByText("Olive oil")).toBeVisible();
  await expect(list.getByText("Pantry - opened")).toBeVisible();
});

test("TC-044 Submitting the add-item form without a name shows an error", async ({ page }) => {
  const email = uniqueEmail("maria");
  const pw = `Kitchen-${Date.now()}-c`;

  // Precondition: Maria's account, on the My kitchen screen, with no item carrying the
  // note Pantry - opened -- a brand new account has none.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  await expect(page.getByText("Pantry - opened")).not.toBeVisible();

  // Step: open the add-item form.
  await page.getByTestId("add-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();
  await expect(page.getByTestId("form-1")).toBeVisible();

  // Step: leave the name empty, fill the note.
  const nameField = page.getByTestId("name-input");
  const noteField = page.getByTestId("note-category-optional-input");
  await noteField.fill("Pantry - opened");
  await expect(nameField).toHaveValue("");
  await expect(noteField).toHaveValue("Pantry - opened");

  // Step: try to save.
  await page.getByTestId("save-item-btn").click();

  // The required-name message shows and the modal stays open.
  await expect(page.getByText("A name is required")).toBeVisible();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();

  // Close the still-open modal and confirm nothing was added to the inventory.
  await page.getByTestId("cancel-btn").click();
  await expect(page.getByTestId("add-item-modal")).not.toBeVisible();
  await expect(page.getByText("Pantry - opened")).not.toBeVisible();
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
});
