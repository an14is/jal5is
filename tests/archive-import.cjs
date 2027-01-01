// CHROMIUM=/usr/bin/chromium ADMIN_SCREENSHOTS=1 node tests/archive-import.cjs
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

const config = "remote-config.json", audio = "data/audio.json";
const source = "https://archive.org/download/lessons.1/";
const attack = "<img src=x onerror=window.injected=1>";
const file = "قسم 1/مقدمة #1?.mp3";
const encoded = file.split("/").map(encodeURIComponent).join("/");
const fixtures = {
  empty: {},
  texts: { files: [{ name: "notes.pdf" }, { name: "hidden.mp3", private: "true" }] },
  numeric: { files: [{ name: "Track 10.mp3" }, { name: "Track 2.mp3" }] },
  solo: { metadata: { title: "عنوان", creator: "قارئ" }, files: [{ name: "one.mp3", title: attack }] },
  "lessons.1": {
    metadata: { title: "مدخل إلى علوم القرآن", creator: ["الشيخ أحمد", "السيد علي"] },
    files: [
      { name: "last.ogg", title: "الناسخ والمنسوخ", track: "10", length: "1:03:04" },
      { name: "copy.ogg", original: "master.flac" },
      { name: "low.mp3", format: "64Kbps MP3", original: "master.flac" },
      { name: file, original: "master.flac", length: "5670.4" },
      { name: "master.flac", title: "مقدمة في علوم القرآن", track: "1" },
      { name: "copy.m4a", original: "master.flac" },
      { name: "مفاهيم السورة.m4a", track: "2", length: "5:07" },
      { name: "lesson 4.mp3", title: "المحكم والمتشابه", track: "4", length: "44:28" },
      { name: "secret.mp3", private: "true" }, { name: "blocked.ogg", restricted: true },
      { name: "existing 1.mp3" }, { name: "existing2.mp3" },
      { name: "notes.xml" }, { name: "../unsafe.mp3" },
    ],
  },
};

async function run(browser, theme) {
  const page = await browser.newPage({ viewport: { width: 360, height: 940 }, colorScheme: theme,
    reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(6000);
  const errors = [], requests = [], puts = [];
  let invalid, revision = 1;
  const files = {
    [config]: { maintenance: { title: "تجريبي" } },
    [audio]: [
      { title: "سابق", url: source + "existing%201.mp3?download=1#fragment" },
      { title: "سابق", url: source + "existing2.mp3" },
    ],
  };
  // Include Arabic UTF-8, two-space indentation and the final newline in the boundary.
  const bytes = draft => Buffer.byteLength(JSON.stringify(draft, null, 2) + "\n");
  files[config].extra = "";
  files[config].extra = "x".repeat(800 * 1024 - bytes(files[config]));
  const size = page.locator("#config-size");
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text() + " " + msg.location().url); });
  await page.addInitScript(() => {
    const realFetch = window.fetch;
    window.fetch = (url, options) => url === "https://archive.org/metadata/unavailable"
      ? Promise.reject(new TypeError("network unavailable")) : realFetch(url, options);
  });
  await page.route("**/*", async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.host === "site.test") {
      if (!url.pathname.startsWith("/admin-panel/")) return route.fulfill({ json: {} });
      const name = url.pathname.split("/").pop() || "index.html";
      return route.fulfill({ path: path.join(__dirname, "../admin-panel", name) });
    }
    if (url.host === "fonts.googleapis.com") return route.fulfill({ contentType: "text/css", body: "" });
    if (url.host === "archive.org") {
      requests.push(req.url());
      assert.equal(req.method(), "GET");
      assert.equal(await req.headerValue("authorization"), null);
      assert.ok(!JSON.stringify(await req.allHeaders()).includes("mock-token"));
      const id = url.pathname.split("/metadata/")[1];
      assert.ok(Object.hasOwn(fixtures, id));
      return route.fulfill({ json: fixtures[id] });
    }
    assert.equal(url.host, "api.github.com");
    assert.equal(await req.headerValue("authorization"), "Bearer mock-token");
    const name = url.pathname.split("/contents/")[1];
    assert.ok(Object.hasOwn(files, name));
    const sha = "mock-" + revision;
    if (req.method() === "GET") return route.fulfill({ json: {
      sha, encoding: "base64", content: Buffer.from(JSON.stringify(files[name])).toString("base64"), ...invalid,
    } });
    assert.equal(req.method(), "PUT");
    const payload = req.postDataJSON();
    assert.equal(payload.sha, sha);
    const json = Buffer.from(payload.content, "base64").toString();
    puts.push({ name, json });
    files[name] = JSON.parse(json);
    return route.fulfill({ json: { content: { sha: "mock-" + ++revision } } });
  });

  const click = selector => page.locator(selector).click();
  const panel = "#catalog-audio-card";
  const load = async (id, message) => {
    await page.fill("#archive-source", id);
    await click("#archive-fetch");
    await page.locator("#archive-status").filter({ hasText: message }).waitFor();
  };
  const save = async selector => {
    await click(selector + " .card-actions .button-gold");
    await page.waitForSelector("#publish-bottom:enabled");
  };
  const unreadable = [{ encoding: "none" }, { content: "" }, { content: "  \n" }];
  await page.goto("https://site.test/admin-panel/");
  await page.fill("#token", "mock-token");
  await click("#login-form button");
  await size.waitFor();
  assert.equal(await size.textContent(), "حجم الإعدادات: 800.00 KB / 900 KB · اقتربت من الحد");
  assert.match(await size.getAttribute("class"), /is-warning/);
  await click("[data-tab=library]");
  await click(panel + " .card-toggle");
  await click("#catalog-import");
  for (const bad of ["bad/id", "https://evil.example/details/id", "a?b", ".."]) {
    await load(bad, "معرّفاً صالحاً");
  }
  assert.deepEqual(requests, []);
  await load("empty", "لم يُعثر على السلسلة");
  await load("unavailable", "تعذّر جلب");
  await load("texts", "ملفات صوتية");
  await load("numeric", "الجديدة: 2");
  assert.deepEqual(await page.locator("#archive-preview span").allTextContents(), ["Track 2", "Track 10"]);
  await load("solo", "الجديدة: 1");
  assert.equal(await page.inputValue("#archive-reciter"), "قارئ");
  assert.equal(await page.textContent("#archive-preview span"), attack);
  assert.equal(await page.locator("#archive-preview img").count(), 0);
  assert.equal(await page.evaluate(() => window.injected), undefined);
  await click("#archive-add");
  assert.match(await page.textContent("#archive-status"), /أدخل القسم/);
  await page.fill("#archive-category", "التفسير");
  await load("https://archive.org/details/lessons.1", "المكرّرة: 2");
  assert.equal(await page.inputValue("#archive-reciter"), "الشيخ أحمد، السيد علي");
  assert.equal(await page.inputValue("#archive-series"), "مدخل إلى علوم القرآن");
  assert.deepEqual(await page.locator("#archive-preview span").allTextContents(),
    ["مقدمة في علوم القرآن", "مفاهيم السورة", "المحكم والمتشابه", "الناسخ والمنسوخ"]);
  assert.deepEqual(await page.locator("#archive-preview bdi").allTextContents(), ["1:34:30", "05:07", "44:28", "1:03:04"]);
  await page.locator("#archive-preview input").nth(2).uncheck();
  await page.locator("#archive-import").evaluate(el => el.scrollIntoView({ block: "start" }));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.ADMIN_SCREENSHOTS) {
    await page.screenshot({ path: path.join(__dirname, "screenshots/admin-archive-" + theme + ".png") });
  }
  if (process.env.SIZE_SCREENSHOTS) {
    await page.screenshot({ path: path.join(__dirname, "screenshots/admin-size-" + theme + ".png") });
  }
  await click("#archive-add");
  assert.equal(await page.locator(".catalog-row").count(), 5);
  // Archive imports update data/audio.json independently of remote-config.json.
  assert.equal(await size.locator("bdi").textContent(), "800.00 KB / 900 KB");
  await page.fill("#archive-series", "اختيار يدوي");
  await page.fill("#archive-reciter", "قارئ آخر");
  await load("lessons.1", "الجديدة: 1");
  assert.equal(await page.inputValue("#archive-series"), "اختيار يدوي");
  assert.equal(await page.inputValue("#archive-reciter"), "قارئ آخر");
  assert.equal(await page.textContent("#archive-preview span"), "المحكم والمتشابه");
  await page.keyboard.press("Escape");
  assert.ok(await page.isVisible("#unsaved"));
  assert.deepEqual(puts, []);
  for (invalid of unreadable) {
    await save(panel);
    assert.match(await page.textContent("#toast"), /تعذّرت قراءة/);
    assert.deepEqual(puts, []);
  }
  invalid = null;
  files[audio][0].future = "keep";
  await click(panel + " .card-actions .button-outline");
  const preview = await page.textContent("#diff pre");
  assert.deepEqual(puts, []);
  await click("#confirm-publish");
  await page.waitForSelector("#publish-bottom:enabled");
  assert.deepEqual(puts, [{ name: audio, json: preview }]);
  assert.equal(files[audio][0].future, "keep");
  const imported = files[audio].slice(2);
  assert.deepEqual(imported.map(item => item.duration), ["1:34:30", "05:07", "1:03:04"]);
  assert.equal(imported[0].url, source + encoded);
  assert.equal(imported[1].title, "مفاهيم السورة");
  const ids = imported.map(item => item.id);
  assert.equal(new Set(ids).size, 3);
  assert.ok(imported.every(item => item.id && item.category === "التفسير" &&
    item.series === "مدخل إلى علوم القرآن" && item.reciter === "الشيخ أحمد، السيد علي"));
  files[audio][2].duration = "1:35:00";
  await page.locator(".catalog-row").nth(2).getByText("تعديل").click();
  await page.fill("#track-series", "تعديل");
  await click(".ui-editor[open] .button-gold");
  await save(panel);
  assert.equal(files[audio][2].series, "تعديل");
  assert.equal(files[audio][2].duration, "1:35:00");
  assert.deepEqual(files[audio].slice(2).map(item => item.id), ids);
  await click("[data-tab=home]");
  const maintenance = '[data-section="maintenance"]';
  await click(maintenance + " .card-toggle");
  await page.fill("#maintenance-title", "تغيير!");
  assert.doesNotMatch(await size.getAttribute("class"), /is-warning/); // 800 KB minus one byte
  const title = "عنوان تجريبي طويل";
  await page.fill("#maintenance-title", title);
  const draft = { ...files[config], maintenance: { title } };
  assert.equal(await size.locator("bdi").textContent(), (bytes(draft) / 1024).toFixed(2) + " KB / 900 KB");
  assert.match(await size.getAttribute("class"), /is-warning/);
  await page.fill("#maintenance-title", "تغيير");
  for (invalid of unreadable) {
    await save(maintenance);
    assert.match(await page.textContent("#toast"), /تعذّرت قراءة/);
  }
  invalid = null;
  files[config].extra = "ع".repeat(465000);
  assert.ok(JSON.stringify(files[config]).length < 900 * 1024);
  await save(maintenance);
  assert.match(await page.textContent("#toast"), /remote-config.json.*900/);
  await click(maintenance + " .card-actions .button-outline");
  await page.waitForSelector("#review[open]");
  assert.ok(await page.isDisabled("#confirm-publish"));
  assert.match(await page.textContent("#review-status"), /900/);
  assert.match(await page.textContent("#diff .config-size"), /تجاوز الحد/);
  assert.equal(puts.length, 2);
  assert.deepEqual(errors, []);
  await page.close();
  console.log("PASS Archive preview, draft, merge, auth isolation, closed reads and UTF-8 size guard (" + theme + ")");
  return ids;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    assert.deepEqual(await run(browser, "dark"), await run(browser, "light"));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
