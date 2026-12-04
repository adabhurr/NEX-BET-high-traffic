import { test, expect } from "@playwright/test";
test("guest access, public game library and private API boundaries", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Play Beyond\s*Limits/ }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Explore Games", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Games Library" }),
  ).toBeVisible();

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);

  for (const path of [
    "admin",
    "wallet",
    "notifications",
    "support",
    "users/me",
  ])
    expect((await request.get("/api/" + path)).status()).toBe(401);
});
for (const width of [360, 390, 768, 1366]) {
  test("lobby layout fits " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Sports Arena" }),
    ).toBeVisible();

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);

    if (width < 621) {
      await expect(
        page.getByRole("navigation", { name: "Mobile shortcuts" }),
      ).toBeVisible();
      await page
        .getByRole("link", { name: "Cricket", exact: true })
        .first()
        .click();
      await expect(
        page.getByRole("heading", { name: "Cricket", exact: true }),
      ).toBeVisible();
    }
  });
}
test("configured Google provider opens Google account selection", async ({
  page,
}) => {
  test.skip(
    !process.env.AUTH_GOOGLE_ID || !process.env.AUTH_GOOGLE_SECRET,
    "Configure Google OAuth first.",
  );
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.waitForURL((url) => url.hostname === "accounts.google.com");
  expect(new URL(page.url()).searchParams.get("prompt")).toContain(
    "select_account",
  );
});
