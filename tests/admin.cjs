// CHROMIUM=/usr/bin/chromium node tests/admin.cjs
// Set ADMIN_SCREENSHOTS=1 to regenerate the 360px PR captures from this fixture.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
const config = "remote-config.json";
const audio = "data/audio.json";
const encode = value => Buffer.from(JSON.stringify(value), "utf8").toString("base64");
const decode = content => Buffer.from(content, "base64").toString("utf8");

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const errors = [], puts = [], dialogs = [], posts = [], gets = [];
  const files = {
    [config]: { maintenance: { title: "قبل", enabled: false }, announcement: { enabled: false, id: "keep" },
      analytics: { gaMeasurementId: "G-OLD" }, featuredBooks: ["كتاب"],
      dailyHadiths: [{ text: "حديث", x: "keep" }], offlineDownloads: { enabled: false, allowAll: false } },
    [audio]: [{ title: "الدرس الأول", url: "https://example.org/01.mp3", category: "دروس", extra: true }],
  };
  let sha = 1, badGet, stale;
  const latest = () => files[config];
  const meta = file => ({ sha: "v" + sha, content: encode(files[file]), encoding: "base64" });
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", async dialog => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });
  await page.addInitScript(() => {
    const fetch = window.fetch;
    window.fetch = (url, options) => {
      if (url.includes("api.github.com") && !options.method && options.cache !== "no-store") throw Error("cached GET");
      return fetch(url, options);
    };
  });
  await page.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.host === "site.test") {
      if (!url.pathname.startsWith("/admin-panel/")) return route.fulfill({ json: {} });
      const file = url.pathname.split("/").pop() || "index.html";
      return route.fulfill({ path: path.join(__dirname, "../admin-panel", file) });
    }
    if (url.host !== "api.github.com") return route.abort();
    if (request.method() === "POST") {
      posts.push(request.postDataJSON());
      return route.fulfill({ status: 204 });
    }
    const file = url.pathname.split("/contents/")[1];
    assert.ok(Object.hasOwn(files, file));
    assert.equal(url.searchParams.get("ref"), "test-branch");
    if (request.method() === "GET") {
      gets.push(file);
      return route.fulfill(badGet || { json: meta(file) });
    }
    assert.equal(request.method(), "PUT");
    const body = request.postDataJSON();
    puts.push({ ...body, file });
    assert.equal(body.branch, "test-branch");
    assert.equal(body.sha, "v" + sha);
    if (stale) {
      const status = stale;
      stale = null;
      latest().revision = ++sha;
      return route.fulfill({ status, json: { message: "sha does not match" } });
    }
    files[file] = JSON.parse(decode(body.content));
    return route.fulfill({ json: { content: { sha: "v" + ++sha }, commit: { html_url: "javascript:alert(1)" } } });
  });
  const click = selector => page.click(selector);
  const fill = (selector, text) => page.fill(selector, text);
  const idle = () => page.waitForFunction(() => !document.getElementById("publish-bottom").disabled);
  const tab = name => click('[data-tab="' + name + '"]');
  const card = name => '[data-section="' + name + '"]';
  const open = name => click(card(name) + " .card-toggle");
  const save = async name => {
    await click(name ? card(name) + " .card-actions .button-gold" : "#publish-bottom");
    await idle();
  };
  const review = () => page.waitForSelector("#review[open]");
  const capture = async name => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.ADMIN_SCREENSHOTS) {
      await page.screenshot({ path: path.join(__dirname, "screenshots/admin-" + name + ".png") });
    }
  };
  const exactConfirm = async () => {
    const preview = await page.locator("#diff pre").first().textContent();
    const expectedSha = "v" + sha;
    const count = gets.length, before = puts.length;
    assert.ok((await page.textContent("#diff summary")).includes(expectedSha));
    await click("#confirm-publish");
    await idle();
    assert.equal(gets.length, count);
    assert.equal(puts.length, before + 1);
    assert.equal(puts.at(-1).sha, expectedSha);
    assert.equal(decode(puts.at(-1).content), preview);
  };

  await page.goto("https://site.test/admin-panel/");
  await fill("#token", "fake-token-only");
  await fill("#branch", "test-branch");
  badGet = { json: { ...meta(config), encoding: "none" } };
  await click("#login-form button");
  await page.waitForSelector("#login-error");
  assert.ok(!await page.isVisible("#dashboard"));
  badGet = null;
  await click("#login-form button");
  await page.waitForSelector("#dashboard");
  assert.equal(await page.locator(".tab-button").count(), 4);
  await capture("home");
  const search = page.locator("#admin-search");
  const original = await search.elementHandle();
  for (const [query, section] of [["ٱلقِرَاءَه بِدُون اِنتَرنت", "features"], ["١٥", "splash"],
    ["15", "splash"], ["المحتوي", "pinned"], ["إلصوتِيّات", "audio"]]) {
    await search.fill("");
    await search.pressSequentially(query);
    assert.ok(await original.evaluate(node => document.activeElement === node));
    assert.ok(await page.isVisible(card(section) + ".search-hit"));
  }
  await search.fill("القراءة بدون إنترنت");
  await open("features");
  await capture("offline");
  await click('label:has(#downloads-enabled) .switch-track');
  await tab("home");
  await open("maintenance");
  await fill("#maintenance-title", "  نص عربي  ");
  Object.assign(latest().maintenance, { message: "من GitHub", future: 5 });
  latest().analytics = { gaMeasurementId: "G-REMOTE", extra: 8 };
  latest().unknown = { future: true };
  sha++;
  await page.locator(card("maintenance") + " .card-actions .button-gold").evaluate(button => {
    button.click();
    button.click();
  });
  await idle();
  assert.equal(puts.length, 1);
  assert.equal(dialogs.length, 0);
  assert.equal(latest().maintenance.title, "  نص عربي  ");
  assert.equal(latest().maintenance.future, 5);
  assert.equal(latest().offlineDownloads.enabled, false);
  assert.ok(await page.isChecked("#downloads-enabled"));
  assert.equal(await page.inputValue("#maintenance-message"), "من GitHub");
  assert.equal(await page.inputValue("#analytics-ga-measurement-id"), "G-REMOTE");
  assert.deepEqual(latest().unknown, { future: true });
  assert.equal(await page.locator("#toast a").count(), 0);
  await fill("#maintenance-title", "مرة ثانية");
  await save();
  assert.equal(latest().maintenance.message, "من GitHub");
  await save();
  assert.equal(puts.length, 2);
  await tab("system");
  await save("features");
  assert.deepEqual(latest().offlineDownloads, { enabled: true, allowAll: false });
  assert.ok(!await page.isVisible("#unsaved"));
  console.log("PASS normalized search, stable focus, Arabic, scoped drafts, two saves and no-op");

  await tab("home");
  await fill("#maintenance-title", "مقترحي");
  const count = puts.length;
  for (badGet of [{ status: 201, json: meta(config) }, { status: 404, json: {} },
    { json: { ...meta(config), encoding: "none" } }, { json: { ...meta(config), content: "ew==" } },
    { json: { ...meta(config), content: "/w==" } }, { json: { ...meta(config), sha: "" } },
    ...[[], null, true, { x: [{ constructor: 1 }] }].map(value => ({ json: { ...meta(config), content: encode(value) } }))]) {
    await save();
    assert.equal(puts.length, count);
    assert.equal(await page.inputValue("#maintenance-title"), "مقترحي");
  }
  badGet = null;
  latest().maintenance.title = "تعديل المشرف";
  sha++;
  await click("#publish-bottom");
  await review();
  assert.equal(puts.length, count);
  assert.ok(await page.isDisabled("#confirm-publish"));
  await capture("conflict");
  await page.getByText("اعتمد قيمتي", { exact: true }).click();
  await exactConfirm();
  assert.equal(latest().maintenance.title, "مقترحي");
  await fill("#maintenance-title", "ثانٍ");
  latest().maintenance.title = "الخيار الآخر";
  sha++;
  await click("#publish-bottom");
  await review();
  await page.getByText("اعتمد قيمة GitHub", { exact: true }).click();
  await click("#confirm-publish");
  await idle();
  assert.equal(await page.inputValue("#maintenance-title"), "الخيار الآخر");
  assert.equal(puts.length, count + 1);
  for (const status of [409, 422]) {
    stale = status;
    const before = puts.length;
    await fill("#maintenance-title", "تحديث " + status);
    await click("#publish-bottom");
    await review();
    assert.equal(puts.length, before + 1);
    await exactConfirm();
    assert.equal(latest().maintenance.title, "تحديث " + status);
    assert.equal(latest().revision, sha - 1);
  }
  await fill("#maintenance-title", "عند تعارض ثانٍ");
  latest().maintenance.title = "نسخة بعيدة";
  sha++;
  await click("#publish-bottom");
  await review();
  await page.getByText("اعتمد قيمتي", { exact: true }).click();
  stale = 409;
  await click("#confirm-publish");
  await review();
  await page.waitForFunction(() => document.querySelector("#diff p").textContent.includes("تغيّرت نسخة"));
  assert.equal(await page.locator("#diff button").count(), 0);
  await exactConfirm();
  assert.equal(latest().maintenance.title, "عند تعارض ثانٍ");
  await fill("#maintenance-title", "<img src=x onerror=alert(1)>");
  await click("#preview-changes");
  await review();
  assert.equal(await page.locator("#diff img").count(), 0);
  await exactConfirm();
  console.log("PASS fail-closed reads, both conflict decisions, 409/422 and exact payload + SHA");

  await fill("#maintenance-title", "تحديثات المكتبة");
  await save("maintenance");
  await tab("library");
  await open("audio");
  await page.waitForSelector(".catalog-row");
  const editTrack = () => click(".catalog-row .button-outline");
  const saveTrack = () => click(".ui-editor[open] .button-gold");
  await editTrack();
  const series = page.getByLabel("السلسلة / المجلد");
  await series.fill("محاضرات في علوم الحديث");
  await series.evaluate(input => input.closest("section").scrollIntoView());
  await capture("audio");
  await saveTrack();
  files[audio][0].duration = "00:34";
  await save("audio");
  assert.equal(puts.at(-1).file, audio);
  assert.deepEqual(files[audio][0], { category: "دروس", title: "الدرس الأول", series: "محاضرات في علوم الحديث",
    url: "https://example.org/01.mp3", duration: "00:34", extra: true });
  await editTrack();
  await fill("#track-url", "http://unsafe");
  await saveTrack();
  const audioCount = puts.length;
  await save("audio");
  assert.equal(puts.length, audioCount);
  assert.match(await page.textContent("#validation"), /https/);
  await editTrack();
  await fill("#track-url", "https://example.org/01.mp3");
  await saveTrack();
  await open("books");
  await click("#featured-book-list button");
  const removeBook = () => click(card("books") + " .card-actions .button-gold");
  await removeBook();
  await review();
  await click("#cancel-publish");
  await idle();
  assert.equal(puts.length, audioCount);
  await removeBook();
  await review();
  await exactConfirm();
  assert.deepEqual(latest().featuredBooks, []);
  assert.equal(dialogs.length, 0);
  await tab("content");
  await click("#push-card .card-toggle");
  await fill("#push-title", "عنوان");
  await fill("#push-body", "نص");
  await click("#send-push");
  await click('#action-prompt [value="accept"]');
  await page.waitForSelector("#push-status.is-success");
  assert.equal(dialogs.length, 0);
  assert.equal(posts.length, 1);
  console.log("PASS audio text, URL validation and one confirmation per delete or dispatch");

  await tab("system");
  await open("analytics");
  await fill("#analytics-ga-measurement-id", "G-EDIT");
  await save("analytics");
  assert.deepEqual(latest().analytics, { gaMeasurementId: "G-EDIT", extra: 8 });
  await click("#backup-card .card-toggle");
  await click("#backup-export");
  await idle();
  const text = await page.inputValue("#backup-text");
  assert.doesNotMatch(text, /fake-token-only|announcement|analytics/);
  await page.locator("#backup-card").evaluate(card => card.scrollIntoView());
  await capture("backup");
  await page.setInputFiles("#backup-file", { name: "bad.json", mimeType: "application/json", buffer: Buffer.alloc(1024 * 1024 + 1) });
  await page.waitForSelector("#backup-status.is-error");
  assert.equal(await page.inputValue("#backup-text"), text);
  await fill("#backup-text", '{"__proto__":{}}');
  await click("#restore");
  await page.waitForSelector("#backup-status.is-error");
  const beforeRestore = puts.length;
  await fill("#backup-text", '{"updateUrl":"javascript:alert(1)"}');
  await click("#restore");
  await review();
  assert.ok(await page.isDisabled("#confirm-publish"));
  await click("#cancel-publish");
  await fill("#backup-text", JSON.stringify({ ...JSON.parse(text), announcement: { enabled: true, id: "new" },
    push: true, title: "push", body: "test", url: "https://test", unknown: "replace", analytics: {},
    maintenance: { title: "استعادة" }, offlineDownloads: { enabled: false, allowAll: true } }));
  await click("#restore");
  await review();
  await click("#cancel-publish");
  assert.equal(puts.length, beforeRestore);
  await click("#restore");
  await review();
  await exactConfirm();
  assert.equal(latest().maintenance.title, "استعادة");
  assert.deepEqual(latest().analytics, { gaMeasurementId: "G-EDIT", extra: 8 });
  assert.deepEqual(latest().announcement, { enabled: false, id: "keep" });
  assert.deepEqual(latest().offlineDownloads, { enabled: false, allowAll: false });
  assert.deepEqual(latest().unknown, { future: true });
  assert.equal(posts.length, 1);
  assert.equal(dialogs.length, 0);
  const injection = "<img src=x onerror=alert(1)>";
  latest().bookCoverOverrides = { [injection]: "javascript:alert(1)", "صحيح": "https://example.org/ok" };
  sha++;
  await click("#refresh-button");
  await idle();
  await tab("library");
  await open("covers");
  assert.equal(await page.locator("#cover-override-list img").count(), 0);
  assert.equal(await page.locator("#cover-override-list a").count(), 1);
  assert.equal(await page.locator("#cover-override-list a").getAttribute("href"), "https://example.org/ok");
  await fill("#cover-title", injection);
  await fill("#cover-url", "https://user:pass@host/");
  await click("#save-cover-override");
  assert.equal(await page.locator("#cover-override-list a").count(), 1);
  await fill("#cover-title", "كتاب آخر");
  await fill("#cover-url", "https://example.org/cover");
  await click("#save-cover-override");
  await save("covers");
  assert.equal(latest().bookCoverOverrides[injection], "javascript:alert(1)");
  assert.equal(latest().bookCoverOverrides["كتاب آخر"], "https://example.org/cover");
  assert.match(await page.textContent("#validation"), /تحذير/);
  assert.deepEqual(errors, []);
  console.log("PASS explicit Analytics editor, manual backup and confirmed allowlisted restore");
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
