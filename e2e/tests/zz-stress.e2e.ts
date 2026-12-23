// TEMPORARY: compares the old and new cookie adapter. Removed before review.
import { expect, test } from "@playwright/test";

test("cookie race", async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/vanilla.cookie.html");
  const other = await context.newPage();
  await other.addInitScript(() => {
    const log: string[] = [];
    (window as any).log = log;
    new BroadcastChannel("klhapp-theme").addEventListener("message", (e) =>
      log.push(`message ${e.data.value}, cookie at that moment: "${document.cookie}"`),
    );
  });
  await other.goto("/vanilla.cookie.html");
  await page.getByRole("button").click();
  await other.waitForTimeout(1500);
  const state = await other.evaluate(() => ({
    log: (window as any).log,
    cookieNow: document.cookie,
    shown: document.querySelector("button")?.textContent,
  }));
  expect(state.shown, JSON.stringify(state)).toBe("dark dark default");
});
