// CHROMIUM=/usr/bin/chromium ADMIN_SCREENSHOTS=1 node tests/admin-audio.cjs
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
const base = "https://site.test/";
const config = "remote-config.json", audio = "data/audio.json";
const source = "https://archive.org/download/lessons/";
const size = value => (Buffer.byteLength(JSON.stringify(value, null, 2) + "\n") / 1024).toFixed(2) + " KB / 900 KB";

async function run(browser, colorScheme) {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, colorScheme,
    reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(6000);
  const errors = [], puts = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text() + " " + msg.location().url); });
  page.on("dialog", dialog => { errors.push(dialog.message()); dialog.dismiss(); });
  const stage = {
    designTokens: { darkAccent: "#906119" }, uiSizes: { cardRadiusPx: 19 },
    uiLabels: { audio: "الصوتيات" }, uiVisibility: { assistant: false },
    policiesAndAbout: { privacy: { title: "الخصوصية", future: true } },
  };
  const original = ["مدخل إلى علوم القرآن", "المحكم والمتشابه", "أسباب النزول", "آداب طلب العلم", "شرح الحديث"].map((title, i) => ({
    id: "track-" + i, title, url: source + i + "%20a.mp3", category: i < 3 ? "التفسير" : i === 3 ? "الأخلاق" : "الحديث",
    series: i === 2 ? "دروس قرآنية" : "المقدمات", reciter: "الشيخ أحمد", duration: i ? "12:45" : 125,
    extra: { index: i }, cover: "https://example.org/cover.png",
  }));
  const files = {
    [config]: { ...structuredClone(stage), tour: { enabled: false }, offlineDownloads: { allowAll: false } },
    [audio]: structuredClone(original),
  };
  await page.route("**/*", route => {
    const req = route.request(), { hostname, pathname } = new URL(req.url());
    if (hostname === "api.github.com") {
      const file = pathname.split("/contents/")[1];
      assert.ok(Object.hasOwn(files, file));
      const sha = "v" + puts.length;
      if (req.method() === "GET") return route.fulfill({ json: {
        sha, encoding: "base64", content: Buffer.from(JSON.stringify(files[file])).toString("base64"),
      } });
      assert.equal(req.method(), "PUT");
      const body = req.postDataJSON();
      assert.equal(body.sha, sha);
      puts.push(file);
      files[file] = JSON.parse(Buffer.from(body.content, "base64").toString());
      return route.fulfill({ json: { content: { sha: "v" + puts.length } } });
    }
    if (req.resourceType() === "media") {
      // A short, silent PCM fixture keeps the reader playback check offline.
      const wav = Buffer.alloc(44 + 8000 * 5, 128);
      wav.write("RIFF"); wav.writeUInt32LE(wav.length - 8, 4);
      wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16);
      wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
      wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28);
      wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34);
      wav.write("data", 36); wav.writeUInt32LE(wav.length - 44, 40);
      return route.fulfill({ contentType: "audio/wav", body: wav });
    }
    if (hostname === "archive.org") {
      assert.equal(pathname, "/metadata/lessons");
      return route.fulfill({ json: { metadata: { creator: "قارئ" },
        files: Array.from({ length: 35 }, (_, i) => ({ name: "درس " + (35 - i) + ".mp3", length: 90 })) } });
    }
    if (hostname !== "site.test") return route.fulfill({ contentType: "text/css", body: "" });
    if (Object.hasOwn(files, pathname.slice(1))) return route.fulfill({ json: files[pathname.slice(1)] });
    if (pathname === "/manifest.json") return route.fulfill({ json: { sample: { title: "كتاب تجريبي", total_pages: 1 } } });
    if (/\.(json|webmanifest)$/.test(pathname)) return route.fulfill({ json: {} });
    if (pathname.endsWith(".png")) return route.fulfill({ path: path.join(__dirname, "../icon-192.png") });
    assert.match(pathname, /^\/(admin-panel\/)?([\w.-]+\.(html|js|css))?$/);
    return route.fulfill({ path: path.join(__dirname, "..", pathname, pathname.endsWith("/") ? "index.html" : "") });
  });

  const modal = page.locator(".ui-editor[open]");
  const gold = () => modal.locator(".button-gold").click();
  const close = async () => {
    await page.keyboard.press("Escape");
    await modal.waitFor({ state: "detached" });
  };
  const fits = async () => {
    assert.ok(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(
      "#catalog-audio-card, .ui-editor[open], .ui-editor[open] .editor-scroll, .ui-editor[open] footer, .rename-groups"
    )].every(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().width <= innerWidth)));
  };
  const capture = async name => {
    await fits();
    if (process.env.ADMIN_SCREENSHOTS) await page.screenshot({
      path: path.join(__dirname, "screenshots", "admin-audio-" + name + "-" + colorScheme + ".png"),
    });
  };
  const publish = async file => {
    const before = puts.length;
    await page.click("#publish-bottom");
    await page.waitForSelector("#publish-bottom:enabled");
    assert.deepEqual(puts.slice(before), [file]);
    assert.ok(await page.isHidden("#unsaved"));
    for (const key of Object.keys(stage)) assert.deepEqual(files[config][key], stage[key]);
  };
  await page.goto(base + "admin-panel/");
  await page.fill("#token", "mock");
  await page.click("#login-form button");
  await page.click("[data-tab=library]");
  await page.click("#catalog-audio-card .card-toggle");
  const rows = page.locator(".catalog-row");
  await rows.first().waitFor();
  await page.locator("#catalog-audio-card").evaluate(el => window.scrollTo(0, el.offsetTop - 12));
  const offsets = await page.locator(".audio-action").evaluateAll(cards => cards.map(card => card.offsetTop));
  assert.ok(offsets.length === 4 && offsets[0] === offsets[1] && offsets[2] === offsets[3] && offsets[0] < offsets[2]);
  await page.mouse.move(0, 0);
  await capture("hub");
  const edit = rows.first().getByText("تعديل");
  for (const opener of [page.locator("#audio-display"), page.locator("#catalog-import"), page.locator("#catalog-add"),
    page.locator("#catalog-rename"), edit]) {
    await opener.click();
    await modal.waitFor();
    await fits();
    assert.equal(await modal.locator("select").count(), 0);
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).overflowY), "hidden");
    await close();
    await opener.click();
    await page.mouse.click(2, 2);
    await modal.waitFor({ state: "detached" });
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.body).overflowY), "hidden");
  }
  assert.ok(await page.isHidden("#unsaved"));

  await page.click("#audio-display");
  const configSize = () => modal.locator(".config-size bdi").textContent();
  assert.equal(await configSize(), size(files[config]));
  await modal.locator('[value="compact"]').click();
  assert.equal(await configSize(), size({ ...files[config], audioUiConfig: { density: "compact" } }));
  await page.locator("#audioUiConfig-playerScale").press("ArrowRight");
  assert.equal(await modal.locator(".audio-scale bdi").textContent(), "1.05×");
  for (const value of ["cards", "inline", "belowSearch"]) await modal.locator('[value="' + value + '"]').click();
  for (const toggle of await modal.getByRole("switch").all()) await toggle.click();
  const ui = { density: "compact", layoutStyle: "cards", nowPlayingPosition: "inline", savedTabPosition: "belowSearch",
    playerScale: 1.05, defaultExpanded: true, showOfflineSave: false, showSpeedControl: false, showSeekButtons: false,
    showSpeaker: false, showDuration: false };
  assert.equal(await configSize(), size({ ...files[config], audioUiConfig: ui }));
  await modal.locator(".editor-scroll").evaluate(el => { el.scrollTop = 0; });
  await capture("display");
  await gold();
  files[config].audioUiConfig = { future: 7 };
  await publish(config);
  assert.deepEqual(files[config].audioUiConfig, { ...ui, future: 7 });
  const published = structuredClone(files[config]);

  const catalogSize = () => page.textContent("#catalog-size bdi");
  const expected = structuredClone(original);
  assert.equal(await catalogSize(), size(expected));
  await page.fill("#catalog-search", "مُحْكم");
  assert.equal(await page.locator(".catalog-row:visible").count(), 1);
  await page.click("#catalog-rename");
  const groups = modal.locator(".rename-groups button");
  assert.deepEqual(await groups.locator("bdi").allTextContents(), ["3", "1", "1"]);
  await groups.first().click();
  await page.fill("#rename-name", "  ");
  assert.ok(await modal.locator(".button-gold").isDisabled());
  await page.fill("#rename-name", "  علوم القرآن والتفسير  ");
  assert.match(await modal.locator("[role=status]").textContent(), /3/);
  await gold();
  for (const item of expected.slice(0, 3)) item.category = "علوم القرآن والتفسير";
  assert.equal(await catalogSize(), size(expected));
  assert.ok(await page.isVisible("#unsaved"));
  await page.fill("#catalog-search", "");
  await page.fill("#catalog-filter", "الأخلاق");
  assert.equal(await page.locator(".catalog-row:visible").count(), 1);
  await page.fill("#catalog-filter", "");
  await page.click("#catalog-rename");
  await modal.getByText("سلسلة", { exact: true }).click();
  assert.deepEqual(await groups.locator("bdi").allTextContents(), ["2", "1", "1", "1"]);
  await groups.first().click();
  await page.fill("#rename-name", "دروس قرآنية");
  assert.match(await modal.locator("[role=status]").textContent(), /2/);
  await capture("rename");
  await gold();
  for (const item of expected.slice(0, 2)) item.series = "دروس قرآنية";
  assert.equal(await catalogSize(), size(expected));
  files[audio][1].extra.concurrent = expected[1].extra.concurrent = true;
  await publish(audio);
  assert.deepEqual(files[audio], expected);

  await page.click("#audio-display");
  const reset = modal.locator(".button-outline");
  await reset.click();
  assert.equal(await page.inputValue("#audioUiConfig-density"), "compact");
  await reset.click();
  assert.equal(await page.inputValue("#audioUiConfig-density"), "normal");
  assert.equal(await modal.locator(".audio-scale bdi").textContent(), "1.00×");
  await gold();
  await publish(config);
  assert.deepEqual(files[audio], expected);
  assert.equal(files[config].audioUiConfig.future, 7);
  assert.equal(files[config].audioUiConfig.showSpeaker, true);

  await edit.click();
  assert.equal(await page.inputValue("#track-url"), original[0].url);
  await page.fill("#track-title", "عنوان جديد");
  await gold();
  expected[0].title = "عنوان جديد";
  await page.click("#catalog-add");
  await page.fill("#track-title", "درس جديد");
  await page.fill("#track-category", "الأخلاق");
  await page.fill("#track-series", "سلسلة جديدة");
  await page.fill("#track-url", source + "new.mp3");
  await gold();
  await publish(audio);
  assert.deepEqual(files[audio].slice(0, 5), expected);
  assert.equal(files[audio][5].url, source + "new.mp3");
  const del = rows.last().locator("button").last();
  await del.click();
  assert.equal(await rows.count(), 6);
  await del.click();
  assert.equal(await rows.count(), 5);
  await page.click("#publish-bottom");
  await page.click("#confirm-publish");
  await page.waitForSelector("#publish-bottom:enabled");
  assert.deepEqual(files[audio], expected);

  await page.click("#catalog-import");
  await page.fill("#archive-source", "lessons");
  await page.click("#archive-fetch");
  await page.waitForSelector("#archive-add:visible");
  await page.fill("#archive-category", "دروس");
  await page.fill("#archive-reciter", "");
  assert.equal(await page.locator("#archive-preview input").count(), 35);
  await fits();
  assert.ok(await modal.evaluate(dialog => {
    const scroll = dialog.querySelector(".editor-scroll"), top = dialog.querySelector("header"), bottom = dialog.querySelector("footer");
    const y = top.offsetTop, end = bottom.offsetTop;
    scroll.scrollTop = scroll.scrollHeight;
    return scroll.scrollTop > 0 && top.offsetTop === y && bottom.offsetTop === end &&
      dialog.querySelector("#archive-preview label:last-child").getBoundingClientRect().bottom <= bottom.getBoundingClientRect().top;
  }));
  await page.click("#archive-add");
  await close();
  // Recheck the exact UTF-8 size after merging a concurrent remote extension.
  const before = puts.length;
  files[audio][0].padding = "ع".repeat(460800);
  await page.click("#catalog-audio-card .card-actions .button-outline");
  await page.waitForSelector("#review[open]");
  assert.ok(await page.isDisabled("#confirm-publish"));
  assert.match(await page.textContent("#review-status"), /audio.json.*900/);
  assert.match(await page.textContent("#diff .config-size"), /تجاوز الحد/);
  await page.click("#cancel-publish");
  assert.equal(puts.length, before);
  delete files[audio][0].padding;
  await publish(audio);
  assert.equal(files[audio].length, 40);
  assert.equal(files[audio][5].reciter, "");
  assert.equal(files[audio][5].url, source + encodeURIComponent("درس 1.mp3"));

  // Exercise the public reader with the actual merged payload from the display save.
  files[config] = published;
  await page.addInitScript(theme => { localStorage.reading_theme = "theme-" + theme; }, colorScheme);
  await page.goto(base);
  await page.evaluate(() => Jal5isRemoteConfig.ready);
  await page.click("#openAudio");
  await page.waitForSelector("#audioCatalog .audio-item");
  assert.equal(await page.textContent("#audioView h1"), "الصوتيات");
  assert.deepEqual(await page.locator("#audioCatalog").evaluate(el => [
    el.dataset.layout, el.dataset.density, el.style.getPropertyValue("--player-scale"),
  ]), ["cards", "compact", "1.05"]);
  assert.equal(await page.locator(".lecture-search + .lecture-saved").count(), 1);
  assert.equal(await page.locator(".lecture-save, .lecture-info p, .lecture-duration").count(), 0);
  await page.locator(".audio-item .lecture-play").first().click();
  await page.waitForFunction(() => activeAudio?.readyState >= 2 && !activeAudio.paused);
  assert.equal(await page.locator(".audio-item .lecture-now").count(), 1);
  assert.equal(await page.locator(".lecture-speed, .lecture-jump").count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log("PASS Audio workspace and reader at 360px", colorScheme);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    for (const theme of ["light", "dark"]) await run(browser, theme);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
