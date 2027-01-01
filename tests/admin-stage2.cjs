// CHROMIUM=/usr/bin/chromium ADMIN_SCREENSHOTS=1 node tests/admin-stage2.cjs
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
const attack = "<img src=x onerror=window.injected=1>";
const unsafe = "javascript:alert(1)";
const base = "https://site.test/";
const title = "قراءات في آداب البحث";
const content = "<h3>باب في القراءة</h3><p>تبدأ القراءة المتأنية بسؤال واضح، ثم يعود القارئ إلى النص ليتبيّن موضع الجواب.</p>" +
  "<p>ومن آداب البحث أن يذكر الباحث مصدر النص، ويضبط موضعه في الكتاب، ويفصل بين كلام المؤلف وتعليقه عليه.</p>";

async function run(browser, colorScheme) {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, colorScheme,
    serviceWorkers: "block", reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  const errors = [], puts = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("dialog", dialog => { errors.push(dialog.message()); dialog.dismiss(); });
  let config = { offlineDownloads: { enabled: false, allowAll: false }, tour: { enabled: false } };
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/*", async route => {
    const request = route.request();
    const { hostname, pathname } = new URL(request.url());
    if (hostname === "api.github.com") {
      assert.ok(pathname.endsWith("/contents/remote-config.json"));
      if (request.method() === "GET") return route.fulfill({ json: {
        content: Buffer.from(JSON.stringify(config)).toString("base64"), encoding: "base64", sha: "mock",
      } });
      assert.equal(request.method(), "PUT");
      const body = request.postDataJSON();
      assert.equal(body.sha, "mock");
      config = JSON.parse(Buffer.from(body.content, "base64").toString());
      puts.push(config);
      return route.fulfill({ json: { content: { sha: "next" } } });
    }
    if (hostname !== "site.test") return route.fulfill({ contentType: "text/css", body: "" });
    if (pathname === "/remote-config.json") {
      await gate;
      return route.fulfill({ json: config });
    }
    if (pathname === "/manifest.json") return route.fulfill({ json: { sample: { title, total_pages: 1 } } });
    if (pathname.endsWith("/sample.json")) return route.fulfill({ json: { pages: [{ page_number: 1, content }] } });
    if (pathname.endsWith(".json")) return route.fulfill({ json: {} });
    if (pathname.endsWith(".png")) return route.fulfill({ path: path.join(__dirname, "../icon-192.png") });
    if (pathname.endsWith(".webmanifest")) return route.fulfill({ json: {} });
    assert.match(pathname, /^\/(admin-panel\/)?([\w.-]+\.(html|js|css))?$/);
    return route.fulfill({ path: path.join(__dirname, "..", pathname, pathname.endsWith("/") ? "index.html" : "") });
  });
  const capture = async name => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.ADMIN_SCREENSHOTS) await page.screenshot({
      path: path.join(__dirname, "screenshots", "stage2-" + name + "-" + colorScheme + ".png"),
    });
  };
  const open = async index => {
    await page.locator(".editor-card .card-heading").nth(index).click();
    await page.waitForSelector(".ui-editor[open]");
    assert.ok(await page.evaluate(() => [...document.querySelectorAll(".ui-editor[open], .ui-editor[open] .editor-scroll")]
      .every(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().width <= innerWidth)));
  };
  const done = () => page.click(".ui-editor[open] .button-gold");
  const reset = () => page.click(".ui-editor[open] .button-outline");
  await page.goto(base + "admin-panel/");
  await page.fill("#token", "mock-admin");
  await page.click("#login-form button");
  await page.click("[data-tab=system]");
  await page.waitForFunction(() => scrollY === 0);
  await capture("hub");
  const cards = await page.locator(".editor-card").evaluateAll(nodes => nodes.map(n => n.offsetTop));
  assert.ok(cards.length === 4 && cards[0] === cards[1] && cards[2] === cards[3] && cards[2] > cards[0]);
  for (let i = 0; i < 4; i++) {
    await open(i);
    await page.keyboard.press("Escape");
    await page.waitForSelector(".ui-editor[open]", { state: "detached" });
    await open(i);
    await page.mouse.click(2, 2);
    await page.waitForSelector(".ui-editor[open]", { state: "detached" });
  }
  await open(0);
  await page.fill("#uiSizes-cardRadiusPx", "91");
  await page.fill("#uiSizes-uiFontScale", "1.1");
  assert.equal(await page.inputValue("#uiSizes-cardRadiusPx"), "28");
  await page.fill("#uiSizes-sectionGapPx", "20");
  await page.fill("#designTokens-lightAccent", "#906119");
  await page.fill("#designTokens-darkAccent", "#e2bf76");
  await done();
  await open(1);
  const size = () => page.textContent(".ui-editor[open] output");
  const before = await size();
  assert.match(before, /KB \/ 900 KB/);
  await page.fill("#uiLabels-selectionCard", "تصميم");
  assert.notEqual(await size(), before);
  await reset();
  assert.equal(await page.inputValue("#uiLabels-selectionCard"), "تصميم");
  await reset();
  assert.equal(await page.inputValue("#uiLabels-selectionCard"), "");
  assert.equal(await size(), before);
  await page.fill("#uiLabels-selectionCard", "تصميم");
  await capture("rename");
  await done();
  await open(2);
  await page.uncheck("#uiVisibility-selectionTag");
  await page.uncheck("#uiVisibility-assistant");
  await page.uncheck("#uiVisibility-dedication");
  await done();
  await open(3);
  await page.fill("#policiesAndAbout-privacy-title", "الخصوصية");
  await page.fill("#policiesAndAbout-privacy-body", "فقرة أولى\nفقرة ثانية");
  await done();
  config.policiesAndAbout = { privacy: { future: true } };
  await page.click("#publish-bottom");
  await page.waitForFunction(() => !document.getElementById("publish-bottom").disabled);
  assert.equal(puts.length, 1);
  assert.equal(config.uiSizes.cardRadiusPx, 28);
  assert.equal(config.policiesAndAbout.privacy.future, true);
  assert.equal(config.offlineDownloads.allowAll, false);
  Object.assign(config, {
    announcement: { enabled: true, id: "test", text: attack, buttonUrl: unsafe, buttonText: "اذهب" },
    branding: { channelUrl: "data:text/html,bad" }, bookTitleOverrides: { "اختبار": attack },
    bookCoverOverrides: { [title]: unsafe }, pinnedHadith: { enabled: true, text: attack, source: attack },
  });
  config.uiLabels.navHome = attack;
  config.policiesAndAbout.disclaimer = { body: attack };
  config.designTokens[colorScheme + "CardBg"] = "#234567";
  config.designTokens[colorScheme + "CardBorder"] = "#445566";
  await page.addInitScript(theme => {
    localStorage.reading_theme = "theme-" + theme;
    localStorage.reader_font_size = "21";
    if (!localStorage.jal5is_design) localStorage.jal5is_design = JSON.stringify({
      designTokens: { [theme + "Accent"]: "#116633", lightCardBg: "url(javascript:alert(1))" },
      uiSizes: { cardRadiusPx: 19, uiFontScale: 20 },
    });
  }, colorScheme);
  await page.goto(base, { waitUntil: "domcontentloaded" });
  const svg = await page.locator(".selected-excerpt-card-btn svg").elementHandle();
  const design = () => page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return ["--gold-main", "--cardRadiusPx", "--uiFontScale"].map(k => style.getPropertyValue(k).trim());
  });
  await page.waitForSelector(".book-card");
  assert.deepEqual(await design(), ["#116633", "19px", "1.2"]);
  assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--lightCardBg")), "");
  release();
  await page.evaluate(() => Jal5isRemoteConfig.ready);
  assert.deepEqual(await design(), [config.designTokens[colorScheme + "Accent"], "28px", "1.1"]);
  assert.equal(await page.locator(".book-card").first().evaluate(el => getComputedStyle(el).backgroundColor), "rgb(35, 69, 103)");
  assert.ok(await svg.evaluate(el => el === document.querySelector(".selected-excerpt-card-btn svg")));
  assert.equal(await page.textContent(".selected-excerpt-card-btn"), "تصميم");
  assert.equal(await page.textContent("#navHomeBtn span"), "الرواق");
  assert.equal(await page.locator(".remote-announcement a, .remote-announcement img, .book-card img").count(), 0);
  assert.equal(await page.getAttribute(".telegram-pill-link", "href"), "https://t.me/Jali4s");
  assert.ok(await page.isHidden("#openResearchAssistant"));
  assert.deepEqual(await page.evaluate(() => ["http://evil.test", "javascript:alert(1)", "data:x", "vbscript:x",
    "//evil.test", "/\\evil.test", "https://user@evil.test", "java\nscript:x"].map(readerMediaUrl)), Array(8).fill(""));
  assert.deepEqual(await page.evaluate(() => ["./safe", "https://example.org/a"].map(readerMediaUrl)),
    [base + "safe", "https://example.org/a"]);
  await page.evaluate(({ title, attack }) => {
    applyRemoteBookControls({ bookTitleOverrides: { [title]: attack }, bookCoverOverrides: { [title]: "data:text/html,bad" } });
  }, { title, attack });
  assert.equal(await page.textContent(".book-info h4"), attack);
  assert.equal(await page.locator(".book-card img").count(), 0);
  assert.ok(!await page.evaluate(() => window.injected));
  await page.evaluate(() => applyRemoteBookControls({}));
  await page.click(".book-card");
  await page.locator("#pageContent p").filter({ hasText: "تبدأ القراءة" }).waitFor();
  await page.evaluate(() => {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector("#pageContent p"));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });
  await page.waitForSelector("#selectionToolbar");
  assert.ok(await page.isHidden('[data-ui="selectionTag"]'));
  assert.ok(await page.isVisible(".selected-excerpt-card-btn svg"));
  assert.equal(await page.evaluate(() => getComputedStyle(pageContent).fontSize), "21px");
  assert.ok(await page.evaluate(theme => document.body.classList.contains("theme-" + theme), colorScheme));
  await page.evaluate(() => Promise.all(readerView.getAnimations().map(animation => animation.finished)));
  await capture("toolbar");
  await page.evaluate(() => setReadingTheme("theme-sepia"));
  assert.equal(await page.evaluate(() => getComputedStyle(readerTapArea).getPropertyValue("--reader-bg").trim()), "#F4ECD8");
  assert.equal(await page.evaluate(() => getComputedStyle(pageContent).fontSize), "21px");
  await page.goto(base + "settings.html");
  await page.click('[data-about="privacy"]');
  assert.deepEqual(await page.locator("#aboutText p").allTextContents(), ["فقرة أولى", "فقرة ثانية"]);
  assert.equal(await page.textContent("#sheetTitle"), "الخصوصية");
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden('[data-about="dedication"]'));
  await page.click('[data-about="disclaimer"]');
  assert.equal(await page.locator("#aboutText img").count(), 0);
  assert.ok(!await page.evaluate(() => window.injected));
  config = { aboutPages: { privacy: "صيغة قديمة" }, policiesAndAbout: { disclaimer: { hidden: true } } };
  await page.reload();
  await page.evaluate(() => configReady);
  assert.ok(await page.isHidden('[data-about="disclaimer"]'));
  assert.ok(await page.isVisible('[data-about="dedication"]'));
  await page.click('[data-about="privacy"]');
  assert.equal(await page.textContent("#aboutText"), "صيغة قديمة");
  assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--cardRadiusPx")), "");
  assert.deepEqual(errors, []);
  await page.close();
  console.log("PASS Stage 2 360px", colorScheme);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    for (const theme of ["light", "dark"]) await run(browser, theme);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
