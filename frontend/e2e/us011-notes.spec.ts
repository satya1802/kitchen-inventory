import { expect, test, type Page } from "@playwright/test";

// US-011: read getting-started usage notes, and the first-view hint that points a
// brand-new user to them.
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

test("TC-068 Signed-in user reads the getting-started notes", async ({ page }) => {
  const email = uniqueEmail("alice");
  const pw = `Str0ng-${Date.now()}-a`;

  // Precondition: a registered account, created here through the app's own sign-up
  // screen, which signs the person in and lands on the My kitchen screen.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  // Step: click the pointer to the getting-started notes.
  await page.getByTestId("new-here-read-the-getting-started-n-link").click();

  // The Getting started screen opens.
  await expect(page.getByTestId("getting-started-title")).toBeVisible();

  // Short guidance cards are visible, covering all four core actions.
  await expect(page.getByTestId("add-an-item-card")).toBeVisible();
  await expect(page.getByTestId("view-your-list-card")).toBeVisible();
  await expect(page.getByTestId("edit-an-item-card")).toBeVisible();
  await expect(page.getByTestId("remove-an-item-card")).toBeVisible();

  // Step: navigate back to the kitchen.
  await page.getByTestId("go-to-my-kitchen-btn").click();

  await expect(page.getByTestId("getting-started-title")).not.toBeVisible();
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");
});

test("TC-071 Signed-out visitor cannot reach the getting-started notes", async ({ page }) => {
  // Precondition: the browser holds no active session.
  await page.goto("/sign-in");
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();

  // Step: type the web address of the Getting started screen directly, without
  // signing in.
  await page.goto("/getting-started");

  // Redirected to the Sign in screen; the getting-started notes never show.
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();
  await expect(page.getByTestId("getting-started-title")).not.toBeVisible();
  await expect(page.getByTestId("add-an-item-card")).not.toBeVisible();
  await expect(page.getByTestId("view-your-list-card")).not.toBeVisible();
  await expect(page.getByTestId("edit-an-item-card")).not.toBeVisible();
  await expect(page.getByTestId("remove-an-item-card")).not.toBeVisible();
});

test("TC-072 Brand-new user sees an empty-state hint and a pointer to the notes", async ({
  page,
}) => {
  const email = uniqueEmail("carol");
  const pw = `Str0ng-${Date.now()}-b`;

  // Step: sign up with a new email and password.
  await signUp(page, email, pw);
  await expect(page.getByTestId("my-kitchen-title")).toHaveText("My kitchen");

  // The My kitchen screen shows the empty-state hint and the pointer to the notes.
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();
  await expect(page.getByText("No items yet. Add your first item.")).toBeVisible();
  await expect(page.getByTestId("new-here-read-the-getting-started-n-link")).toBeVisible();

  // Step: follow the pointer.
  await page.getByTestId("new-here-read-the-getting-started-n-link").click();
  await expect(page.getByTestId("getting-started-title")).toBeVisible();
});

test("TC-074 Empty-state hint disappears once an item is added", async ({ page }) => {
  const email = uniqueEmail("carol");
  const pw = `Str0ng-${Date.now()}-c`;

  // Precondition: signed in with an empty inventory, as in TC-072.
  await signUp(page, email, pw);
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).toBeVisible();

  // Step: add an item through the Add item modal.
  await page.getByTestId("add-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();
  await expect(page.getByTestId("form-1")).toBeVisible();
  await page.getByTestId("name-input").fill("Olive oil");
  await page.getByTestId("save-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).not.toBeVisible();

  // The empty-state hint is gone, and the item now shows in the list.
  await expect(page.getByTestId("no-items-yet-add-your-first-item-empty")).not.toBeVisible();
  const list = page.getByTestId("12-items-list");
  await expect(list).toBeVisible();
  await expect(list.getByText("Olive oil")).toBeVisible();
});
