import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const viewSwitch = (page, name) =>
  page.getByRole("switch", { name, exact: true });
const card = (page, first) =>
  page.getByTitle("Edit " + first + " Bennett", { exact: true });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", (route) =>
    route.request().url().startsWith(baseURL)
      ? route.continue()
      : route.abort(),
  );
  await page.goto("./");
  await expect(card(page, "Emma")).toBeVisible();
});

test("fits the sample family and centers a directory selection", async ({
  page,
}, info) => {
  const cards = page.locator('main button[title^="Edit "]');
  await expect(cards).toHaveCount(9);
  for (const person of await cards.all())
    await expect(person).toBeInViewport({ ratio: 0.99 });
  if (info.project.name === "phone")
    await button(page, "People and family views").click();
  const search = page
    .getByRole("searchbox", { name: "Search people" })
    .filter({ visible: true });
  await search.fill("Emma");
  await search.press("Enter");
  await expect(card(page, "Emma")).toBeInViewport({ ratio: 0.99 });
  if (info.project.name === "phone")
    await expect(page.getByText("125%", { exact: true })).toBeVisible();
  await card(page, "Emma").click();
  await button(page, "Show bloodline").click();
  await expect(
    page.getByRole("combobox", { name: "View relatives" }),
  ).toHaveValue("Bloodline");
  await button(page, "Exit view").click();
  await expect(cards).toHaveCount(9);
});

test("edits persist and a new change replaces redo history", async ({
  page,
}) => {
  await card(page, "Emma").click();
  await page.locator('input[name="first"]').fill("Jane");
  await button(page, "Save changes").click();
  await expect(card(page, "Jane")).toBeVisible();
  await button(page, "Undo").click();
  await expect(card(page, "Emma")).toBeVisible();
  await button(page, "Redo").click();
  await page.reload();
  await expect(card(page, "Jane")).toBeVisible();
  await button(page, "Tree options").click();
  await button(page, "Clear tree").click();
  await button(page.getByRole("dialog"), "Clear tree").click();
  await expect(page.getByText("Start your family tree")).toBeVisible();
  await button(page, "Undo").click();
  await expect(card(page, "Jane")).toBeVisible();
  await card(page, "Jane").click();
  await page.locator('input[name="first"]').fill("Anna");
  await button(page, "Save changes").click();
  await expect(card(page, "Anna")).toBeVisible();
  await expect(button(page, "Redo")).toBeDisabled();
});

test("private JSON contains only numbered profiles and restores their links", async ({
  page,
}) => {
  await button(page, "Tree options").click();
  await viewSwitch(page, "Privacy mode").click();
  await expect(card(page, "Emma")).toHaveCount(0);
  await button(page, "Export tree").click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: /^JSON/ }).click();
  const download = await pending;
  const buffer = await readFile(await download.path());
  const tree = JSON.parse(buffer);
  expect(tree.title).toBe("Family tree");
  expect(tree.people).toHaveLength(9);
  for (const [i, person] of tree.people.entries()) {
    expect(person).toEqual({
      id: String(i + 1),
      first: "Person " + (i + 1),
      last: "",
      sex: "Unspecified",
      date: "",
      parents: expect.any(Array),
    });
  }
  expect(tree.people[6].parents).toEqual(["3", "4"]);
  await viewSwitch(page, "Privacy mode").click();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "tree.json", mimeType: "application/json", buffer });
  await expect(page.getByTitle("Edit Person 7", { exact: true })).toBeVisible();
  await button(page, "Undo").click();
  await expect(card(page, "Emma")).toBeVisible();
});

test("a failed save preserves the draft and keeps undo disabled", async ({
  page,
}) => {
  await card(page, "Emma").click();
  const field = page.locator('input[name="first"]');
  await field.fill("Jane");
  await page.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = save;
      throw new DOMException("Quota", "QuotaExceededError");
    };
  });
  const warning = page.waitForEvent("dialog");
  const save = button(page, "Save changes").click();
  const dialog = await warning;
  const message = dialog.message();
  await dialog.accept();
  await save;
  expect(message).toMatch(/storage is full/);
  await expect(field).toHaveValue("Jane");
  await expect(button(page, "Undo")).toBeDisabled();
  await button(page, "Save changes").click();
  await expect(card(page, "Jane")).toBeVisible();
});

test("zooming the crop updates the preview and saves the portrait", async ({
  page,
}) => {
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "red";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "blue";
    ctx.fillRect(128, 128, 256, 256);
    return canvas.toDataURL().split(",")[1];
  });
  await card(page, "Emma").click();
  await page.locator('input[name="photo"]').setInputFiles({
    name: "portrait.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  const preview = page.getByLabel("Cropped portrait preview");
  const corner = () =>
    preview.evaluate((canvas) =>
      Array.from(canvas.getContext("2d").getImageData(10, 10, 1, 1).data),
    );
  await expect.poll(corner).toEqual([255, 0, 0, 255]);
  await page.getByRole("slider", { name: "Zoom", exact: true }).press("End");
  await expect.poll(corner).toEqual([0, 0, 255, 255]);
  await button(page, "Use photo").click();
  await button(page, "Save changes").click();
  await expect(card(page, "Emma").locator("img")).toHaveAttribute(
    "src",
    /^data:image\/jpeg/,
  );
});

test("PDF and PNG export a single diagram with matching proportions", async ({
  page,
}) => {
  const { PDFDocument } = await import("pdf-lib");
  async function download(format) {
    await button(page, "Tree options").click();
    await button(page, "Export tree").click();
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: new RegExp("^" + format) }).click();
    return readFile(await (await pending).path());
  }
  const png = await download("PNG");
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  const pdf = await PDFDocument.load(await download("PDF"));
  expect(pdf.getPageCount()).toBe(1);
  const { width, height } = pdf.getPage(0).getSize();
  expect(png.readUInt32BE(16) / png.readUInt32BE(20)).toBeCloseTo(
    width / height,
    2,
  );
});

test("ethnicity can be saved and cleared independently of tukhum", async ({
  page,
}) => {
  const ethnicity = page.getByLabel("Ethnicity", { exact: true });
  const clan = page.getByLabel("Tukhum (clan)", { exact: true });
  async function editHeritage() {
    await card(page, "Emma").click();
    await expect(page.locator('input[name="ethnicity"]')).toBeVisible();
  }
  await editHeritage();
  await clan.fill("Example");
  await ethnicity.fill("  Avar, Kumyk  ");
  await button(page, "Save changes").click();
  await page.reload();
  await editHeritage();
  await expect(ethnicity).toHaveValue("Avar, Kumyk");
  await ethnicity.fill("");
  await button(page, "Save changes").click();
  await editHeritage();
  await expect(ethnicity).toHaveValue("");
  await expect(clan).toHaveValue("Example");
});

test("saved ethnicities can be searched and selected individually", async ({
  page,
}) => {
  const input = page.getByRole("combobox", { name: "Ethnicity" });
  async function edit(first) {
    await card(page, first).click();
    await expect(page.locator('input[name="ethnicity"]')).toBeVisible();
  }
  await edit("Emma");
  await input.fill("Avar, Kumyk, avar");
  await button(page, "Save changes").click();
  await edit("Noah");
  await input.fill("va");
  await expect(
    page.getByRole("option", { name: "Avar", exact: true }),
  ).toHaveCount(1);
  await page.getByRole("option", { name: "Avar", exact: true }).click();
  await expect(input).toHaveValue("Avar");
  await input.fill("Avar, KUM");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(input).toHaveValue("Avar, Kumyk");
  await button(page, "Save changes").click();
});

test("saving a profile preserves the selected relative, pan and zoom", async ({
  page,
}, info) => {
  if (info.project.name === "phone")
    await button(page, "People and family views").click();
  const search = page
    .getByRole("searchbox", { name: "Search people" })
    .filter({ visible: true });
  await search.fill("Emma");
  await search.press("Enter");
  const person = card(page, "Emma");
  await expect(person).toBeInViewport({ ratio: 0.99 });
  const zoom = page.locator("footer small");
  const initial = await zoom.innerText();
  await button(page, "Zoom out").click();
  await expect(zoom).not.toHaveText(initial);
  const before = await person.boundingBox();
  const scale = await zoom.innerText();
  await person.click();
  await page.locator('input[name="first"]').fill("Jane");
  await button(page, "Save changes").click();
  await expect(card(page, "Jane")).toBeVisible();
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await expect(zoom).toHaveText(scale);
  expect(await card(page, "Jane").boundingBox()).toEqual(before);
  await button(page, "Undo").click();
  await expect(person).toBeVisible();
  await expect(zoom).toHaveText(scale);
});

for (const [field, initial, override, updated] of [
  ["ethnicity", "Avar", "Kumyk", "Lak"],
  ["tukhum", "First clan", "My clan", "Updated clan"],
]) {
  test(`clearing ${field} restores the father's live default`, async ({
    page,
  }) => {
    const input = page.locator(`input[name="${field}"]`);
    async function edit(first) {
      await card(page, first).click();
      await expect(input).toBeVisible();
    }
    async function save(value) {
      await input.fill(value);
      await button(page, "Save changes").click();
    }
    await edit("James");
    await save(initial);
    await edit("Emma");
    await expect(input).toHaveValue("");
    await expect(input).toHaveAttribute(
      "placeholder",
      initial + " (from father)",
    );
    await save(override);
    await edit("James");
    await save(updated);
    await page.reload();
    await edit("Emma");
    await expect(input).toHaveValue(override);
    await save("");
    await edit("Emma");
    await expect(input).toHaveValue("");
    await expect(input).toHaveAttribute(
      "placeholder",
      updated + " (from father)",
    );
  });
}

test("life and heritage starts expanded and reopens for a date error", async ({
  page,
}) => {
  await card(page, "Arthur").click();
  const summary = page.getByText("Life and heritage", { exact: true });
  const death = page.locator('input[name="death"]');
  await expect(death).toBeVisible();
  await death.fill("1900-01-01");
  await summary.click();
  await expect(death).toBeHidden();
  await button(page, "Save changes").click();
  await expect(death).toBeFocused();
  await expect(death).toHaveAttribute("aria-invalid", "true");
});

test("tree ethnicity labels show inherited and explicit values and respect privacy", async ({
  page,
}) => {
  for (const [first, value] of [
    ["James", "Avar, Lak"],
    ["Emma", "Kumyk"],
  ]) {
    await card(page, first).click();
    await page.getByLabel("Ethnicity", { exact: true }).fill(value);
    await button(page, "Save changes").click();
  }
  const tree = page.getByRole("main");
  const noah = tree.getByRole("button", { name: /Noah Bennett/ });
  await expect(noah).not.toContainText("Avar");
  const before = await noah.boundingBox();
  await button(page, "Tree options").click();
  await viewSwitch(page, "Show ethnicities").click();
  await page.reload();
  await expect(noah.getByText("Avar, Lak")).toBeVisible();
  await expect(
    tree.getByRole("button", { name: /Emma Bennett/ }).getByText("Kumyk"),
  ).toBeVisible();
  const james = tree.getByRole("button", { name: /James Bennett/ });
  const color = (person, text) =>
    person
      .getByText(text, { exact: true })
      .evaluate((el) => getComputedStyle(el).color);
  for (const dark of [false, true]) {
    const avar = await color(noah, "Avar");
    expect(await color(james, "Avar")).toBe(avar);
    expect(await color(noah, "Lak")).not.toBe(avar);
    await button(page, "Tree options").click();
    await expect(viewSwitch(page, "Dark mode")).toHaveAttribute(
      "aria-checked",
      String(dark),
    );
    await viewSwitch(page, "Dark mode").click();
  }
  expect(await noah.boundingBox()).toEqual(before);
  await button(page, "Tree options").click();
  await viewSwitch(page, "Privacy mode").click();
  await expect(tree).not.toContainText("Avar");
  await viewSwitch(page, "Privacy mode").click();
  await button(page, "Tree options").click();
  await viewSwitch(page, "Show ethnicities").click();
  await page.reload();
  await expect(noah).not.toContainText("Avar");
  await button(page, "Tree options").click();
  await expect(viewSwitch(page, "Show ethnicities")).not.toBeChecked();
});

test("a father's inherited ethnicity passes on to his children", async ({
  page,
}) => {
  for (const [first, value] of [
    ["Arthur", "Avar"],
    ["Sarah", "Lak"],
  ]) {
    await card(page, first).click();
    await page.getByLabel("Ethnicity", { exact: true }).fill(value);
    await button(page, "Save changes").click();
  }
  await card(page, "Emma").click();
  await expect(page.getByLabel("Ethnicity", { exact: true })).toHaveAttribute(
    "placeholder",
    "Avar (from father)",
  );
  await button(page, "Cancel").click();
  await button(page, "Tree options").click();
  await viewSwitch(page, "Show ethnicities").click();
  const tree = page.getByRole("main");
  await expect(
    tree.getByRole("button", { name: /James Bennett/ }),
  ).toContainText("Avar");
  await expect(
    tree.getByRole("button", { name: /Emma Bennett/ }),
  ).toContainText("Avar");
});

test("graph switches reflect the active labels and privacy state", async ({
  page,
}) => {
  await card(page, "Emma").click();
  await button(page, "Show bloodline").click();
  const relationships = page.getByRole("switch", { name: /labels/i });
  await expect(relationships).toBeChecked();
  await button(page, "Tree options").click();
  await viewSwitch(page, "Show ethnicities").click();
  await expect(relationships).not.toBeChecked();
  await relationships.click();
  await expect(relationships).toBeChecked();
  await button(page, "Tree options").click();
  await expect(viewSwitch(page, "Show ethnicities")).not.toBeChecked();
  await viewSwitch(page, "Privacy mode").click();
  await expect(viewSwitch(page, "Privacy mode")).toBeChecked();
  await expect(relationships).toBeHidden();
  await viewSwitch(page, "Privacy mode").click();
  await expect(relationships).toBeChecked();
});

test("desktop sidebar can be hidden and restored without losing the phone drawer", async ({
  page,
}, info) => {
  if (info.project.name === "phone") {
    await expect(button(page, "Hide sidebar")).toBeHidden();
    await button(page, "People and family views").click();
    await button(page, "Close directory").click();
    await expect(page.getByRole("dialog")).toBeHidden();
    return;
  }
  const tree = page.getByRole("main");
  const search = page.getByRole("searchbox");
  const before = await tree.boundingBox();
  await search.fill("Emma");
  await button(page, "Hide sidebar").click();
  await expect(search).toBeHidden();
  expect((await tree.boundingBox()).width).toBeGreaterThan(before.width);
  await button(page, "Show sidebar").press("Enter");
  await expect(search).toHaveValue("Emma");
  await button(page, "Hide sidebar").click();
  await page.reload();
  await expect(button(page, "Show sidebar")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 812 });
  await button(page, "People and family views").click();
  await expect(search).toBeVisible();
  await button(page, "Close directory").click();
  await page.setViewportSize({ width: 1340, height: 880 });
  await button(page, "Show sidebar").click();
  await expect(search).toBeVisible();
  expect(await tree.boundingBox()).toEqual(before);
});

for (const [
  code,
  menu,
  language,
  add,
  edit,
  first,
  save,
  bloodline,
  father,
  exit,
  drawer,
  calendar,
  events,
  map,
  places,
] of [
  [
    "ru",
    "Меню древа",
    "Язык",
    "Добавить",
    "Изменить",
    "Имя",
    "Сохранить изменения",
    "Показать кровных родственников",
    "Отец",
    "Всё древо",
    "Люди и разделы",
    "Календарь",
    "Тип события",
    "Карта",
    "Тип места",
  ],
  [
    "tr",
    "Ağaç ayarları",
    "Dil",
    "Kişi ekle",
    "Düzenle",
    "Ad",
    "Değişiklikleri kaydet",
    "Kan bağı olanları göster",
    "Baba",
    "Çık",
    "Kişiler ve aile görünümleri",
    "Takvim",
    "Etkinlik türü",
    "Harita",
    "Yer türü",
  ],
]) {
  test(
    code + " persists across reload and keeps editable data intact",
    async ({ page }, info) => {
      await button(page, "Tree options").click();
      await page.getByRole("combobox", { name: "Language" }).selectOption(code);
      await expect(page.locator("html")).toHaveAttribute("lang", code);
      await expect(page.getByRole("combobox", { name: language })).toHaveValue(
        code,
      );
      await page.reload();
      await expect(button(page, add)).toBeInViewport({ ratio: 0.99 });
      await page.getByTitle(edit + " Emma Bennett", { exact: true }).click();
      await page.getByLabel(first, { exact: true }).fill("İpek Анна");
      await button(page, save).click();
      const person = page.getByTitle(edit + " İpek Анна Bennett", {
        exact: true,
      });
      await person.click();
      await button(page, bloodline).click();
      await expect(
        page.getByRole("main").getByText(father, { exact: true }),
      ).toBeVisible();
      await button(page, exit).click();
      for (const [section, control] of [
        [calendar, events],
        [map, places],
      ]) {
        if (info.project.name === "phone") await button(page, drawer).click();
        await button(page, section).click();
        await expect(
          page.getByRole("combobox", { name: control }),
        ).toBeVisible();
        await page.keyboard.press("Escape");
      }
      await button(page, menu).click();
      await page.getByRole("combobox", { name: language }).selectOption("en");
      await expect(card(page, "İpek Анна")).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    },
  );
}

test("Import tree restores an encrypted backup after a password retry", async ({
  page,
}) => {
  const password = "sample-backup-passphrase";
  await button(page, "Tree options").click();
  await button(page, "Backups").click();
  const dialog = page.getByRole("dialog", { name: "Backups" });
  const pass = dialog.locator('input[name="password"]');
  await pass.fill(password);
  await dialog.locator('input[name="repeat"]').fill(password);
  const downloaded = page.waitForEvent("download");
  await button(page, "Download encrypted backup").click();
  const file = await downloaded;
  await page.keyboard.press("Escape");
  await card(page, "Emma").click();
  await page.locator('input[name="first"]').fill("Jane");
  await button(page, "Save changes").click();
  await button(page, "Tree options").click();
  const chooser = page.waitForEvent("filechooser");
  await button(page, "Import tree").click();
  const picker = await chooser;
  expect(await picker.element().getAttribute("accept")).toContain(".kinora");
  await picker.setFiles({
    name: file.suggestedFilename(),
    mimeType: "application/octet-stream",
    buffer: await readFile(await file.path()),
  });
  await pass.fill("wrong");
  await button(page, "Restore backup").click();
  await expect(dialog.getByRole("alert")).toContainText("Incorrect password");
  await pass.fill(password);
  page.once("dialog", (confirmation) => confirmation.accept());
  await button(page, "Restore backup").click();
  await expect(dialog).toBeHidden();
  await expect(card(page, "Emma")).toBeVisible();
  await button(page, "Undo").click();
  await expect(card(page, "Jane")).toBeVisible();
});
