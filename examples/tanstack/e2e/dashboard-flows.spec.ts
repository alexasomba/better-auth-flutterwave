import { expect, test, type Page } from "@playwright/test";

async function signInAnonymously(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Login Anonymously" }).click();
  await expect(page).toHaveURL(/.*dashboard/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

function uniqueName(prefix: string) {
  return `${prefix} ${Date.now().toString(36)} ${Math.random().toString(36).slice(2, 7)}`;
}

async function createOrganization(page: Page, name = uniqueName("Acme Test Co")) {
  await page.getByRole("tab", { name: "Organizations" }).click();
  await page.getByRole("button", { name: "New Organization" }).click();
  await page.getByLabel("Organization Name *").fill(name);
  await page.getByRole("button", { name: "Create Organization" }).click();

  await expect(page.getByText(name).first()).toBeVisible();
  await expect(page.getByText(`/${name.toLowerCase().replaceAll(" ", "-")}`)).toBeVisible();
  await expect(page.getByText(/^referenceId:/)).toBeVisible();

  return name;
}

test("covers organization subscriptions, personal checkout, and callback states", async ({
  page,
  baseURL,
}) => {
  await signInAnonymously(page);
  const organizationName = await createOrganization(page);
  await expect(page.getByText("Organization Billing")).toBeVisible();
  await expect(page.getByText("Owners and admins can manage billing")).toBeVisible();

  const callbackUrl = new URL("/billing/flutterwave/callback", baseURL).href;
  const checkoutRequests: Record<string, unknown>[] = [];
  await page.route("**/api/auth/flutterwave/transaction/initialize", async (route) => {
    checkoutRequests.push(route.request().postDataJSON());
    await route.fulfill({
      json: { kind: "checkout", url: callbackUrl, txRef: "e2e_checkout", redirect: true },
    });
  });

  await page.getByRole("tab", { name: "Subscriptions" }).click();
  await expect(page.getByText("Flutterwave subscription plans")).toBeVisible();
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: organizationName }).click();
  await page.getByLabel("Number of Seats").fill("5");
  await page.getByText("team", { exact: true }).locator("../..").getByRole("button").click();
  await expect(page).toHaveURL(callbackUrl);
  expect(checkoutRequests[0]).toMatchObject({
    plan: "team",
    redirectUrl: callbackUrl,
    quantity: 5,
    referenceId: expect.any(String),
  });
  await expect(page.getByText("Missing payment details")).toBeVisible();

  await page.goto("/dashboard");
  await page.getByRole("tab", { name: "One-Time" }).click();
  await expect(page.getByText("One-time products")).toBeVisible();
  await page.getByRole("button", { name: "Buy", exact: true }).first().click();
  await expect(page).toHaveURL(callbackUrl);
  expect(checkoutRequests[1]).toMatchObject({
    product: "50 Credits Pack",
    redirectUrl: callbackUrl,
    quantity: 1,
  });
  expect(checkoutRequests[1]).not.toHaveProperty("referenceId");

  await page.goto("/dashboard");
  await page.getByRole("tab", { name: "Transactions" }).click();
  await expect(page.getByText("Transaction History")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Flutterwave ID" })).toBeVisible();
});
