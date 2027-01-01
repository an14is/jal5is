"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const S = require("../admin-panel/config-schema.js");
const { plan, refresh } = require("../admin-panel/config-merge.js");

test("strict URL, color, number and import boundaries", () => {
  assert.ok(S.httpsUrl("https://example.org/رواية?a=1"));
  for (const url of ["http://host", "javascript:alert(1)", "data:text/plain,abc", "https:host",
    "https://user:pass@host", "https://@host", "https:///host", "https://", "HTTPS://host",
    "https://host:bad", " https://a", "https://host\\evil", "https://a/%", null]) {
    assert.equal(S.httpsUrl(url), false, String(url));
  }
  assert.ok(S.color("#abcDEF"));
  for (const value of ["abcdef", "#123", "#aabbccff", "#zzzzzz", null]) assert.ok(!S.color(value));
  assert.ok(S.range(1, 1, 2) && S.range(2, 1, 2));
  for (const value of [0, 3, NaN, Infinity, "1"]) assert.ok(!S.range(value, 1, 2));
  for (const key of ["__proto__", "constructor", "prototype"]) {
    assert.throws(() => S.parse('{"nested":[{"' + key + '":{}}]}'), /محظور/);
  }
  assert.deepEqual(S.parse("{}".padEnd(S.limit)), {});
  assert.throws(() => S.parse('{"x":"' + "أ".repeat(S.limit / 2) + '"}'), /1 MB/);
  for (const value of ["null", "[]", "false", "{"]) assert.throws(() => S.parse(value));
});

test("only invalid changed values block, including individual map entries", () => {
  const base = { updateUrl: "http://legacy", splash: { maxDurationMs: 0 },
    bookCoverOverrides: { x: "javascript:bad" } };
  const next = { ...base, bookCoverOverrides: { ...base.bookCoverOverrides, y: "https://example.org" } };
  const result = S.validate(next, base);
  assert.equal(result.warnings.length, 3);
  assert.deepEqual(result.errors, []);
  assert.equal(S.validate({ updateUrl: "http://changed" }, base).errors.length, 1);
  assert.equal(S.validate({ offlineDownloads: { enabled: true, allowAll: true } }, {}).errors.length, 1);
  const track = { title: "تلاوة", url: "https://example.org/audio", cover: "./cover", series: "نص" };
  assert.deepEqual(S.validate([track], [], true).errors, []);
  assert.equal(S.validate([{ ...track, url: "javascript:a" }], [track], true).errors.length, 1);
});

test("only allowlisted paths can change, defaults stay absent, concurrent changes survive two saves", () => {
  const base = { maintenance: { title: "old" }, analytics: { gaMeasurementId: "G-OLD" } };
  const remote = { ...base, maintenance: { title: "old", message: "remote", future: 3 },
    analytics: { gaMeasurementId: "G-NEW", x: 5 }, future: { untouched: true } };
  const form = { maintenance: { title: "جديد", enabled: false }, updates: {}, features: { studioEnabled: true,
    settingsEnabled: false }, branding: { headerTitle: "draft" }, analytics: { gaMeasurementId: "G-MINE" } };
  const sections = ["maintenance", "features"];
  const first = plan({ base, remote, form, sections });
  assert.deepEqual(first.value, { ...remote, maintenance: { ...remote.maintenance, title: "جديد" } });
  const fresh = refresh(base, form, first.value, sections);
  assert.equal(fresh.form.maintenance.message, "remote");
  assert.equal(fresh.form.branding.headerTitle, "draft");
  assert.equal(fresh.base.analytics.gaMeasurementId, "G-OLD");
  fresh.form.maintenance.enabled = true;
  const second = plan({ ...fresh, remote: first.value, sections });
  assert.deepEqual(second.conflicts, []);
  assert.equal(second.value.maintenance.message, "remote");
  assert.deepEqual(second.value.analytics, remote.analytics);
  assert.deepEqual(plan({ ...fresh, remote: first.value, sections: ["analytics"] }).conflicts.map(x => x.path),
    ["analytics.gaMeasurementId"]);
});

test("id and unique URL rows merge independently and preserve extensions, delete vs edit conflicts", () => {
  const a = { url: "https://a", title: "أ" }, b = { id: 4, url: "https://b", title: "ب" };
  const base = [a, b];
  const remote = [{ ...b, title: "ج" }, { ...a, duration: 7, extra: [3] }];
  const form = [{ ...a, series: "مجموعة" }, b];
  const result = plan({ base, form, remote, audio: true });
  assert.deepEqual(result.value, [remote[0], { ...remote[1], series: "مجموعة" }]);
  assert.deepEqual(result.conflicts, []);
  assert.ok(!Object.hasOwn(result.value[1], "id"));
  const deleted = { base, form: [a], remote, audio: true };
  const conflict = plan(deleted);
  assert.equal(conflict.conflicts.length, 1);
  assert.deepEqual(conflict.value, remote);
  const mine = plan(deleted, new Map([[conflict.conflicts[0].path, "mine"]]));
  assert.deepEqual(mine.value, [remote[1]]);
  assert.ok(mine.deletes);
  assert.equal(plan({ base, form, remote: [b], audio: true }).conflicts.length, 1);
  const changedUrl = { ...a, url: "https://changed" };
  assert.deepEqual(plan({ base, form: [changedUrl, b], remote, audio: true,
    originalKey: item => S.identity(item === changedUrl ? a : item) }).value[1],
    { ...remote[1], url: changedUrl.url });
});

test("unkeyed and duplicate URL lists are atomic, equal concurrent edits are no-ops", () => {
  const row = { text: "نص", extra: 4 };
  const base = { dailyHadiths: [row] };
  const form = { dailyHadiths: [{ ...row, text: "تعديل" }] };
  const sections = ["daily"];
  assert.deepEqual(plan({ base, form, remote: base, sections }).value, form);
  const result = plan({ base, form, remote: { dailyHadiths: [{ ...row, source: "آخر" }] }, sections });
  assert.deepEqual(result.conflicts.map(row => row.path), ["dailyHadiths"]);
  assert.deepEqual(plan({ base, form, remote: form, sections }).changes, []);
  const item = { title: "a", url: "https://example.org" };
  assert.equal(plan({ base: [item, item], form: [item], remote: [{ ...item, title: "b" }, item],
    audio: true }).conflicts[0].path, "audio");
});

test("restore cannot import triggers, analytics, visibility controls, unknown data or allowAll", () => {
  const remote = { offlineDownloads: { enabled: false, allowAll: false, extra: 2 }, analytics: { gaMeasurementId: "G-LIVE" },
    announcement: { id: "keep", enabled: false }, dailyHadiths: [{ text: "old", unknown: 3 }], x: 3 };
  const form = { offlineDownloads: { enabled: true, allowAll: true, extra: 9 }, announcement: { enabled: true },
    push: true, title: "notify", body: "notify", url: "https://bad", analytics: {}, features: { settingsEnabled: false },
    dailyHadiths: [{ text: "new", unknown: 8 }], x: 4 };
  const result = plan({ base: remote, remote, form, restore: true });
  assert.deepEqual(result.value, { ...remote, offlineDownloads: { ...remote.offlineDownloads, enabled: true },
    dailyHadiths: [{ text: "new", unknown: 3 }] });
  assert.deepEqual(result.errors, []);
  const exported = JSON.parse(S.backup({ ...remote, token: "secret" }));
  for (const key of ["token", "announcement", "analytics", "push", "x"]) assert.ok(!Object.hasOwn(exported, key));
  assert.ok(plan({ base: remote, remote, form: { features: null }, restore: true }).errors.length);
});

test("admin has no HTML injection sinks or blur filters, dynamic navigation is guarded", () => {
  const dir = path.resolve(__dirname, "../admin-panel");
  const source = fs.readdirSync(dir).map(file => fs.readFileSync(path.join(dir, file), "utf8")).join("\n");
  assert.doesNotMatch(source, /innerHTML|outerHTML|insertAdjacentHTML|backdrop-filter|✦|✧/i);
  assert.match(source, /if \(httpsUrl\(url\)\) \{\s*const link = .*?;\s*link.href = url;/);
  assert.match(source, /if \(httpsUrl\(link\)\) \{[^}]*anchor.href = link;/);
  assert.match(source, /const src = URL.createObjectURL\(file\);[^]*?local.origin !== location.origin[^]*?preview.src = src;/);
  assert.equal(source.match(/\.(?:href|src)\s*=/g).length, 3);
});
