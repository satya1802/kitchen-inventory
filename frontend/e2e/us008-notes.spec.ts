import { expect, test, type Page } from "@playwright/test";

// US-008: edit a kitchen item's name and note (or clear the note), on the My kitchen
// screen.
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

test("TC-053 Edit item name and note from My kitchen screen", async ({ page }) => {
  const email = uniqueEmail("maria");
  const pw = `Kitchen-${Date.now()}-a`;

  // Precondition: Maria is signed in, viewing My kitchen with item "Olive oil" (note
  // "Cooking oil") shown in the list.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
  await addItem(page, "Olive oil", "Cooking oil");

  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();
  await expect(list.getByText("Olive oil")).toBeVisible();
  await expect(list.getByText("Cooking oil")).toBeVisible();

  // Step: click the edit control for "Olive oil" in the items list. No test id is
  // given for this action, so it is found by its own visible name -- the item's row.
  await list.getByText("Olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await expect(page.getByTestId("name-input-2")).toHaveValue("Olive oil");
  await expect(page.getByTestId("note-category-optional-input-2")).toHaveValue("Cooking oil");

  // Step: clear the name and note fields and type the new values.
  const nameField = page.getByTestId("name-input-2");
  const noteField = page.getByTestId("note-category-optional-input-2");
  await nameField.fill("");
  await nameField.fill("Extra virgin olive oil");
  await noteField.fill("");
  await noteField.fill("Pantry staple");
  await expect(nameField).toHaveValue("Extra virgin olive oil");
  await expect(noteField).toHaveValue("Pantry staple");

  // Step: save the changes.
  await page.getByTestId("save-changes-btn").click();
  await expect(page.getByTestId("edit-item-modal")).not.toBeVisible();

  // The inventory list reflects the updated name and note.
  await expect(list.getByText("Extra virgin olive oil")).toBeVisible();
  await expect(list.getByText("Pantry staple")).toBeVisible();
  await expect(list.getByText("Olive oil", { exact: true })).not.toBeVisible();
  await expect(list.getByText("Cooking oil", { exact: true })).not.toBeVisible();
});

test("TC-055 Show required-name message when clearing name on edit", async ({ page }) => {
  const email = uniqueEmail("maria");
  const pw = `Kitchen-${Date.now()}-b`;

  // Precondition: Maria is signed in, viewing My kitchen with item "Olive oil" (note
  // "Cooking oil") shown in the list.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
  await addItem(page, "Olive oil", "Cooking oil");

  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();

  // Step: click the edit control for "Olive oil" in the items list.
  await list.getByText("Olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await expect(page.getByTestId("name-input-2")).toHaveValue("Olive oil");
  await expect(page.getByTestId("note-category-optional-input-2")).toHaveValue("Cooking oil");

  // Step: clear the name completely, leaving the note unchanged.
  const nameField = page.getByTestId("name-input-2");
  await nameField.fill("");
  await expect(nameField).toHaveValue("");
  await expect(page.getByTestId("note-category-optional-input-2")).toHaveValue("Cooking oil");

  // Step: try to save.
  await page.getByTestId("save-changes-btn").click();

  // The required-name message shows and the modal stays open.
  await expect(page.getByText("A name is required")).toBeVisible();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();

  // Post-condition: the item is not saved -- it remains named "Olive oil" with note
  // "Cooking oil". Close the still-open modal to check the list underneath.
  await page.getByTestId("cancel-btn-2").click();
  await expect(page.getByTestId("edit-item-modal")).not.toBeVisible();
  await expect(list.getByText("Olive oil")).toBeVisible();
  await expect(list.getByText("Cooking oil")).toBeVisible();
});

test("TC-057 Save item with cleared note/category", async ({ page }) => {
  const email = uniqueEmail("maria");
  const pw = `Kitchen-${Date.now()}-c`;

  // Precondition: Maria is signed in, viewing My kitchen with item "Olive oil" (note
  // "Cooking oil") shown in the list.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
  await addItem(page, "Olive oil", "Cooking oil");

  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();

  // Step: click the edit control for "Olive oil" in the items list.
  await list.getByText("Olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await expect(page.getByTestId("name-input-2")).toHaveValue("Olive oil");
  await expect(page.getByTestId("note-category-optional-input-2")).toHaveValue("Cooking oil");

  // Step: clear the note completely, leaving the name unchanged.
  const noteField = page.getByTestId("note-category-optional-input-2");
  await noteField.fill("");
  await expect(noteField).toHaveValue("");
  await expect(page.getByTestId("name-input-2")).toHaveValue("Olive oil");

  // Step: save the changes.
  await page.getByTestId("save-changes-btn").click();
  await expect(page.getByTestId("edit-item-modal")).not.toBeVisible();

  // The item is saved with its name unchanged and no note/category shown.
  await expect(list.getByText("Olive oil")).toBeVisible();
  await expect(list.getByText("Cooking oil")).not.toBeVisible();
  const items = list.getByRole("listitem");
  await expect(items.filter({ hasText: "Olive oil" }).first()).toHaveText(/^\s*Olive oil\s*$/);
});
