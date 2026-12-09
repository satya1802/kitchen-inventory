import { expect, test, type Page } from "@playwright/test";

// US-005: manage a kitchen item (add, edit, remove) and see only your own inventory,
// on the My kitchen screen.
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

async function signIn(page: Page, email: string, pw: string): Promise<void> {
  await page.goto("/sign-in");
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(pw);
  await page.getByTestId("sign-in-btn").click();
  await expect(page).toHaveURL(/\/inventory/);
}

async function addItem(page: Page, name: string, note?: string): Promise<void> {
  await page.getByTestId("add-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();
  await expect(page.getByTestId("form-1")).toBeVisible();
  await page.getByTestId("name-input").fill(name);
  if (note) {
    await page.getByTestId("note-category-optional-input").fill(note);
  }
  await page.getByTestId("save-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).not.toBeVisible();
}

test("TC-064 User manages only their own items through the kitchen screen", async ({ page }) => {
  const email = uniqueEmail("bob");
  const pw = `Kitchen-${Date.now()}-a`;

  // Precondition: Bob's account, with an empty inventory -- created here, signed in,
  // through the app's own sign-up screen (which lands straight on My kitchen).
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  // Step: click Add item, fill the form, save.
  await addItem(page, "Olive oil", "For salad");

  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();
  await expect(list.getByText("Olive oil")).toBeVisible();
  await expect(list.getByText("For salad")).toBeVisible();

  // Step: open the item to edit it. No test id is given for this action, so it is
  // found by its own visible name -- the item's row in the list.
  await list.getByText("Olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await expect(page.getByTestId("form-2")).toBeVisible();
  await expect(page.getByTestId("name-input-2")).toHaveValue("Olive oil");
  await expect(page.getByTestId("note-category-optional-input-2")).toHaveValue("For salad");

  // Step: change the note and save the changes.
  await page.getByTestId("note-category-optional-input-2").fill("For salad and bread");
  await page.getByTestId("save-changes-btn").click();
  await expect(page.getByTestId("edit-item-modal")).not.toBeVisible();

  await expect(list.getByText("Olive oil")).toBeVisible();
  await expect(list.getByText("For salad and bread")).toBeVisible();
  await expect(list.getByText("For salad", { exact: true })).not.toBeVisible();

  // Step: remove the item, through its own remove confirmation modal. The remove
  // action lives inside the item's edit modal (opened the same way as the earlier edit
  // step), alongside Save changes and Cancel.
  await list.getByText("Olive oil", { exact: true }).click();
  await expect(page.getByTestId("edit-item-modal")).toBeVisible();
  await page.getByTestId("remove-item-btn").click();
  await expect(page.getByTestId("remove-olive-oil-modal")).toBeVisible();
  await expect(page.getByText("Remove Olive oil?")).toBeVisible();
  await page.getByTestId("remove-btn").click();
  await expect(page.getByTestId("remove-olive-oil-modal")).not.toBeVisible();

  // The item is gone, and the empty state is shown again, confirming only Bob's own
  // (now empty) inventory is reflected throughout.
  await expect(list.getByText("Olive oil")).not.toBeVisible();
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
  await expect(page.getByText("No items yet. Add your first item.")).toBeVisible();
});

test("TC-067 Signed-in user never sees another account's items on the kitchen screen", async ({
  page,
  browser,
}) => {
  const frankEmail = uniqueEmail("frank");
  const frankPw = `Kitchen-${Date.now()}-b`;
  const graceEmail = uniqueEmail("grace");
  const gracePw = `Kitchen-${Date.now()}-c`;

  // Precondition: Frank's account already has item "Rice" in his inventory -- created
  // here, in its own browser context so his session cannot leak into Grace's attempt
  // under test.
  const frankContext = await browser.newContext();
  const frankPage = await frankContext.newPage();
  await signUp(frankPage, frankEmail, frankPw);
  await addItem(frankPage, "Rice");
  await expect(frankPage.getByText("Rice")).toBeVisible();
  await frankContext.close();

  // Precondition: Grace's account, registered with an empty inventory -- created here,
  // through the app's own sign-up screen.
  await signUp(page, graceEmail, gracePw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  // Step: look at the items area of the screen.
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
  await expect(page.getByText("No items yet. Add your first item.")).toBeVisible();
  await expect(page.getByText("Rice")).not.toBeVisible();
  await expect(page.getByTestId("12-items-list")).not.toBeVisible();

  // Post-condition: Frank's inventory still contains "Rice", unaffected and still only
  // visible to Frank -- confirmed by signing back in as Frank, in a fresh context so
  // Grace's session is not disturbed.
  const frankCheckContext = await browser.newContext();
  const frankCheckPage = await frankCheckContext.newPage();
  await signIn(frankCheckPage, frankEmail, frankPw);
  await expect(frankCheckPage.getByText("Rice")).toBeVisible();
  await frankCheckContext.close();
});
