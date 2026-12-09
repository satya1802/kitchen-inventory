import { expect, test, type Page } from "@playwright/test";

// US-004: sign out, and session security, on the My kitchen / Sign in screens.
//
// Each test makes its own account with an email unique to the run, so the suite is safe
// to repeat against a shared staging database as well as a fresh sandbox one.
function uniqueEmail(local: string): string {
  return `${local}.${Date.now()}.${Math.floor(Math.random() * 100000)}@example.com`;
}

type SignedUpSession = {
  // The session token the page itself now holds, exactly as it came back from the
  // sign-up API call.
  token: string;
  // That same call's own URL, so the backend's real address for this run (the
  // sandbox's local API, or staging's deployed one) can be found without guessing or
  // hard-coding it.
  signupUrl: string;
};

async function signUp(page: Page, email: string, pw: string): Promise<SignedUpSession> {
  await page.goto("/sign-up");
  const responsePromise = page.waitForResponse(
    (resp) => resp.url().includes("/auth/signup") && resp.request().method() === "POST",
  );
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-at-least-8-characters-input").fill(pw);
  await page.getByTestId("confirm-password-input").fill(pw);
  await page.getByTestId("create-account-btn").click();
  const response = await responsePromise;
  const body = (await response.json()) as { token: string };
  await expect(page).toHaveURL(/\/inventory/);
  return { token: body.token, signupUrl: response.url() };
}

async function addItem(page: Page, name: string): Promise<void> {
  await page.getByTestId("add-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).toBeVisible();
  await page.getByTestId("name-input").fill(name);
  await page.getByTestId("save-item-btn").click();
  await expect(page.getByTestId("add-item-modal")).not.toBeVisible();
}

// Ends a session straight through the app's own sign-out API (POST /auth/signout) --
// the same endpoint the Sign out button calls -- but without going through that button:
// the button also clears the token the page itself is holding, which would leave no way
// to exercise "the page still believes it is signed in, but the server has already
// ended the session" (TC-048, TC-050). The earlier sign-up call's own URL is reused to
// find the API's address for this run, never guessed or hard-coded.
async function endSessionServerSide(page: Page, session: SignedUpSession): Promise<void> {
  const signoutUrl = session.signupUrl.replace(/\/auth\/signup(?:[?#].*)?$/, "/auth/signout");
  const response = await page.request.post(signoutUrl, {
    headers: { Authorization: `Bearer ${session.token}` },
  });
  expect(response.ok()).toBeTruthy();
}

test("TC-046 signing out returns to the sign-in screen and blocks inventory access", async ({
  page,
}) => {
  const email = uniqueEmail("mia");
  const pw = `Kitchen-${Date.now()}-a`;

  // Precondition: signed in with at least one item, viewing My kitchen.
  await signUp(page, email, pw);
  await addItem(page, "Olive oil");
  await expect(page.getByTestId("my-kitchen-title")).toBeVisible();
  await expect(page.getByText("Olive oil")).toBeVisible();

  // Step 1: choose to sign out. No test ID is given for this option, so it is found by
  // its role and visible name.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();

  // Step 2: try to return to My kitchen (the browser's own back button) without
  // signing in again.
  await page.goBack();
  await expect(page.getByTestId("sign-in-to-kitchen-inventory-title")).toBeVisible();
  await expect(page.getByTestId("my-kitchen-title")).not.toBeVisible();
  await expect(page.getByText("Olive oil")).not.toBeVisible();

  // Step 3: sign in again with the same account.
  await page.getByTestId("email-input").fill(email);
  await page.getByTestId("password-input").fill(pw);
  await page.getByTestId("sign-in-btn").click();

  // Signed in again, the My kitchen screen with its item appears once more.
  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.getByTestId("my-kitchen-title")).toBeVisible();
  await expect(page.getByText("Olive oil")).toBeVisible();
});

test("TC-048 expired session prompts sign-in when opening the inventory", async ({ page }) => {
  const email = uniqueEmail("leo");
  const pw = `Kitchen-${Date.now()}-b`;

  const session = await signUp(page, email, pw);
  await addItem(page, "Olive oil");

  // Precondition: the session has been left inactive past the stated inactivity period,
  // so it has expired. This suite has no backend database access and may run no script
  // to fast-forward time or flip a session row's activity timestamp the way the
  // integration suite does directly on the sessions table
  // (backend/tests/integration/test_us004_signout.py,
  // test_tc047_expired_session_is_rejected_when_fetching_inventory). What the page can
  // observe is the same either way: a 401 on a token it still holds and still believes
  // is good. The session is ended straight through the app's own sign-out API, which
  // the page's own code never calls here, leaving its stored token in place exactly as
  // an inactivity timeout would leave it.
  await endSessionServerSide(page, session);

  // Step: try to open the My kitchen screen after the inactivity period has passed.
  await page.goto("/inventory");

  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByText("Your session has ended, please sign in again")).toBeVisible();
  await expect(page.getByTestId("my-kitchen-title")).not.toBeVisible();
  await expect(page.getByText("Olive oil")).not.toBeVisible();
});

test("TC-050 reaching the inventory screen after the session has ended redirects to sign-in", async ({
  page,
}) => {
  const email = uniqueEmail("priya");
  const pw = `Kitchen-${Date.now()}-c`;

  const session = await signUp(page, email, pw);
  await addItem(page, "Olive oil");

  // Precondition: the session has ended -- here, by signing out straight through the
  // app's own sign-out API, without going through the page's own Sign out button, so
  // the page still holds the (now revoked) token: the same situation as a session that
  // ended elsewhere (sign-out or expiry) while this tab kept it.
  await endSessionServerSide(page, session);

  // Step 1: try to open the My kitchen screen directly (here, by navigating straight
  // to its address) without signing in again.
  await page.goto("/inventory");

  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByText("Your session has ended, please sign in again")).toBeVisible();

  // Step 2: no inventory items or data for this account are visible anywhere on the
  // screen.
  await expect(page.getByTestId("my-kitchen-title")).not.toBeVisible();
  await expect(page.getByTestId("12-items-list")).not.toBeVisible();
  await expect(page.getByText("Olive oil")).not.toBeVisible();
  await expect(page.getByText(email)).not.toBeVisible();
});
