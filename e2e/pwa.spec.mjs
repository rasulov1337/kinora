import { test, expect } from "@playwright/test";

test("installs under the project path and reopens offline", async ({
  page,
  context,
  baseURL,
}, info) => {
  await page.goto("./");
  const scope = await page.evaluate(
    async () => (await navigator.serviceWorker.ready).scope,
  );
  expect(scope).toBe(baseURL);

  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    const response = await fetch(link.href);
    const data = await response.json();
    const icons = await Promise.all(
      data.icons.map(async ({ src }) => {
        const image = new Image();
        image.src = new URL(src, link.href);
        await image.decode();
        return image.naturalWidth;
      }),
    );
    return {
      start: new URL(data.start_url, link.href).href,
      display: data.display,
      icons,
    };
  });
  expect(manifest.start).toBe(baseURL);
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons).toEqual(expect.arrayContaining([192, 512]));

  await context.setOffline(true);
  const offline = await context.newPage();
  await page.close();
  const response = await offline.goto(manifest.start);
  expect(response.fromServiceWorker()).toBe(true);
  const button = (name) => offline.getByRole("button", { name, exact: true });
  await offline.getByTitle("Edit Emma Bennett", { exact: true }).click();
  await offline.locator('input[name="first"]').fill("Jane");
  await button("Save changes").click();
  await expect(
    offline.getByTitle("Edit Jane Bennett", { exact: true }),
  ).toBeVisible();
  await offline.reload();
  await expect(
    offline.getByTitle("Edit Jane Bennett", { exact: true }),
  ).toBeVisible();
  if (info.project.name === "phone")
    await button("People and family views").click();
  const cities = offline.waitForResponse("**/data/cities.json");
  await button("Map").click();
  await expect(
    offline.getByRole("combobox", { name: "Location type" }),
  ).toBeVisible();
  expect((await cities).fromServiceWorker()).toBe(true);
});
