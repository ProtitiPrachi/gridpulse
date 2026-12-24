import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("filters survive a visit to a station and back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Area" }).click();
  await page.getByRole("option", { name: "Dhanmondi" }).click();
  await expect(page).toHaveURL(/area=Dhanmondi/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("in Dhanmondi");

  await page.getByRole("region", { name: "Needs attention now" }).getByRole("link", { name: /Dhanmondi Plaza 18/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Dhanmondi Plaza 18/);

  await page.getByRole("link", { name: "Back to overview" }).click();
  await expect(page).toHaveURL(/area=Dhanmondi/);
  await expect(page.getByRole("combobox", { name: "Area" })).toHaveText("Dhanmondi");
});

test("choosing an area on a station page keeps the dates", async ({ page }) => {
  await page.goto("/stations/ST-018?from=2026-12-01&to=2026-12-07");
  await page.getByRole("combobox", { name: "Area" }).click();
  await page.getByRole("option", { name: "Banani" }).click();
  await expect(page).toHaveURL(/\/\?area=Banani&from=2026-12-01&to=2026-12-07$/);
});

for (const path of ["/", "/stations/ST-018"]) {
  test(`${path} has no automatic accessibility failures`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  });
}
