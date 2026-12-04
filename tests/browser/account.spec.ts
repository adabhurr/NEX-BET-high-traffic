import { test, expect, type Page } from "@playwright/test";
import { mailboxLink } from "./mailbox";
import { randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
const ready =
  process.env.E2E_WRITE_TESTS === "yes" &&
  !!process.env.E2E_DATABASE_URL &&
  process.env.E2E_DATABASE_URL === process.env.DATABASE_URL;
const db = new PrismaClient({
  datasourceUrl:
    process.env.E2E_DATABASE_URL || "postgresql://disabled@localhost/disabled",
});
test.afterAll(() => db.$disconnect());
async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}
test("registration, email verification, login, wallet, notification, ticket, reset and logout", async ({
  page,
}) => {
  test.skip(
    !ready || process.env.MAIL_TRANSPORT !== "local",
    "Requires disposable dev instance with local mail transport.",
  );

  const suffix = randomUUID().slice(0, 8),
    address = "e2e-" + suffix + "@example.test",
    password = randomBytes(20).toString("hex");

  await page.goto("/register");
  await page.getByLabel("Full name").fill("Test Player");
  await page.getByLabel("Username").fill("test_" + suffix);
  await page.getByLabel("Email address").fill(address);
  await page
    .getByLabel("Password (12 characters minimum)", { exact: true })
    .fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Check your inbox");

  const user = await db.user.findUniqueOrThrow({ where: { email: address } });
  expect(
    await db.verificationToken.count({ where: { identifier: address } }),
  ).toBeGreaterThan(0);

  await page.goto(await mailboxLink(address, "/verify-email"));
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page).toHaveURL(/\/login/);

  await login(page, address, password);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/wallet");
  await expect(page.locator(".wallet-card")).toContainText("1,000");
  await page.goto("/notifications");
  await expect(page.getByText("Wallet updated", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark all as read" }).click();

  await page.goto("/support");
  await page.getByLabel("Subject").fill("Test ticket " + suffix);
  await page
    .getByLabel("Message", { exact: true })
    .fill("Checking ticket creation.");
  await page.getByRole("button", { name: "Create ticket" }).click();
  await expect(
    page.getByRole("heading", { name: "Test ticket " + suffix }),
  ).toBeVisible();

  await page.locator(".profile-nav summary").click();
  await page
    .locator(".profile-nav")
    .getByRole("button", { name: "Log out" })
    .click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/forgot-password");
  await page.getByLabel("Email address").fill(address);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("recovery link");
  expect(
    await db.passwordResetToken.count({ where: { userId: user.id } }),
  ).toBeGreaterThan(0);

  const updated = password + "a";
  await page.goto(await mailboxLink(address, "/reset-password"));
  await page
    .getByLabel("Password (12 characters minimum)", { exact: true })
    .fill(updated);
  await page.getByLabel("Confirm password").fill(updated);
  await page
    .getByRole("button", { name: "Reset password", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login/);
  await login(page, address, updated);
});
test("administrator creates, publishes, discovers and disables a game", async ({
  page,
}) => {
  test.skip(
    !ready ||
      !process.env.E2E_ADMIN_EMAIL ||
      !process.env.E2E_ADMIN_PASSWORD ||
      !process.env.E2E_GAME_URL,
    "Requires disposable admin and an allowlisted non-cash integration.",
  );

  await login(
    page,
    process.env.E2E_ADMIN_EMAIL!,
    process.env.E2E_ADMIN_PASSWORD!,
  );

  const slug = "qa-" + randomUUID().slice(0, 8),
    name = "QA " + slug;

  await page.goto("/admin/games/new");
  await page.getByLabel("Game name", { exact: true }).fill(name);
  await page.getByLabel("URL slug").fill(slug);
  await page.getByLabel("Game provider").fill("QA");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Temporary test listing");
  await page
    .getByLabel("Approved HTML5 game URL")
    .fill(process.env.E2E_GAME_URL!);
  await page.getByLabel("Player instructions").fill("Open the test game.");
  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    await page
      .locator("input[type=file]")
      .first()
      .setInputFiles("public/art/esports.jpg");
    await expect(page.getByAltText("Thumbnail preview")).toBeVisible();
  }
  await page.getByLabel("Publication status").selectOption("PUBLISHED");
  await page.getByText("I have reviewed this game.", { exact: false }).click();
  await page.getByRole("button", { name: "Create game listing" }).click();
  await expect(page).toHaveURL(/\/admin\/games$/);

  await page.goto("/games?q=" + slug);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  const g = await db.game.findUniqueOrThrow({ where: { slug } });
  await page.goto("/admin/games/" + g.id);
  await page.getByLabel("Publication status").selectOption("DISABLED");
  await page.getByRole("button", { name: "Save listing" }).click();
  await expect(page).toHaveURL(/\/admin\/games$/);
  await page.goto("/games/" + slug);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});
