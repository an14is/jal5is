"use strict";

// This panel only reads public metadata and hands selected rows to the draft.
function archiveImporter(getItems, appendItems) {
  const field = name => document.getElementById("archive-" + name);
  const source = field("source"), category = field("category");
  const series = field("series"), reciter = field("reciter");
  const load = field("fetch"), add = field("add"), preview = field("preview");
  const text = value => typeof value === "string" ? value.trim() : "";
  let choices = [], request;

  function status(message, error = false) {
    field("status").textContent = message;
    field("status").classList.toggle("is-error", error);
  }

  function duration(value) {
    const input = String(value ?? "").trim();
    if (!/^\d+(?::[0-5]?\d){0,2}(?:\.\d+)?$/.test(input)) return "";
    const seconds = Math.floor(input.split(":").reduce((n, part) => n * 60 + Number(part), 0));
    if (!Number.isSafeInteger(seconds)) return "";
    const pad = n => String(n).padStart(2, "0");
    const hours = Math.floor(seconds / 3600);
    return (hours ? hours + ":" : "") + pad(Math.floor(seconds / 60) % 60) + ":" + pad(seconds % 60);
  }

  function audioPriority(name, format) {
    if (/\.mp3$/i.test(name)) return /low|64\s*kb/i.test(format) ? 1 : 0;
    if (/\.m4a$/i.test(name)) return 2;
    if (/\.ogg$/i.test(name)) return 3;
    return Infinity;
  }

  function tracks(files, identifier) {
    const groups = new Map();
    for (const file of files) {
      const name = file?.name;
      if (!text(name) || file.private === "true" || file.private === true ||
          file.restricted === "true" || file.restricted === true ||
          name.split("/").some(segment => !segment || segment === "." || segment === "..")) continue;
      const original = text(file.original) ? file.original : name;
      if (!groups.has(original)) groups.set(original, {});
      const group = groups.get(original);
      // Titles and track numbers often live only on the lossless original.
      group.title ||= text(file.title);
      group.track ||= String(file.track ?? "").trim();
      group.duration ||= duration(file.length);
      const priority = audioPriority(name, file.format);
      if (priority < (group.priority ?? Infinity)) {
        Object.assign(group, { name, priority, length: duration(file.length) });
      }
    }
    const natural = new Intl.Collator("en", { numeric: true });
    return [...groups.values()].filter(group => group.name)
      .sort((a, b) => natural.compare(a.track || a.name, b.track || b.name) || natural.compare(a.name, b.name))
      .map(group => {
        const path = group.name.split("/").map(encodeURIComponent).join("/");
        const title = group.title || group.name.split("/").pop().replace(/\.[^.]+$/, "");
        const url = "https://archive.org/download/" + identifier + "/" + path;
        return { title, url, duration: group.length || group.duration };
      });
  }

  function archiveKey(url) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname === "archive.org" && parsed.pathname.startsWith("/download/")) {
        return decodeURIComponent(parsed.pathname.slice("/download/".length)).normalize("NFC");
      }
    } catch { /* An incomplete manual row can still be compared by exact URL. */ }
    return url;
  }

  function unique(items) {
    const existing = getItems();
    const seen = new Set(existing.map(item => archiveKey(item.url)));
    const ids = new Set(existing.map(item => item.id));
    const result = [];
    for (const item of items) {
      const key = archiveKey(item.url);
      if (seen.has(key)) continue;
      seen.add(key);
      const base = "archive:" + key;
      let id = base;
      for (let i = 2; ids.has(id); i++) id = base + ":" + i;
      ids.add(id);
      result.push({ ...item, id });
    }
    return result;
  }

  function clearPreview() {
    request?.abort();
    request = null;
    load.disabled = !getItems();
    choices = [];
    preview.replaceChildren();
    add.hidden = true;
    status("");
  }

  function showPreview(items) {
    const fresh = unique(items);
    const skipped = items.length - fresh.length;
    status("المقاطع الجديدة: " + fresh.length + (skipped ? " · المكرّرة: " + skipped : ""));
    for (const item of fresh) {
      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = true;
      const title = document.createElement("span");
      title.textContent = item.title;
      const time = document.createElement("bdi");
      time.textContent = item.duration;
      label.append(checkbox, title, time);
      preview.append(label);
      choices.push({ item, checkbox });
    }
    add.hidden = !choices.length;
  }

  source.addEventListener("input", () => {
    clearPreview();
    for (const input of [series, reciter]) {
      if (input.value === input.defaultValue) input.value = "";
      input.defaultValue = "";
    }
  });

  load.addEventListener("click", async () => {
    clearPreview();
    const value = source.value.trim();
    const identifier = value.match(/^https:\/\/archive\.org\/details\/([A-Za-z0-9._-]+)\/?$/)?.[1] || value;
    if (!/^[A-Za-z0-9._-]+$/.test(identifier) || identifier === "." || identifier === "..") {
      return status("أدخل رابط Archive.org أو معرّفاً صالحاً.", true);
    }
    const controller = new AbortController();
    request = controller;
    const timer = setTimeout(() => controller.abort(), 20000);
    load.disabled = true;
    status("جارٍ جلب المقاطع…");
    try {
      // Never use the authenticated GitHub client here.
      const response = await fetch("https://archive.org/metadata/" + identifier, {
        credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal,
      });
      if (request !== controller) return;
      if (response.status === 404) return status("لم يُعثر على السلسلة في Archive.org.", true);
      if (!response.ok) throw Error();
      const data = await response.json();
      if (request !== controller) return;
      if (!data || !Object.keys(data).length) return status("لم يُعثر على السلسلة في Archive.org.", true);
      const items = tracks(Array.isArray(data.files) ? data.files : [], identifier);
      if (!items.length) return status("لم يُعثر على ملفات صوتية متاحة في هذه السلسلة.", true);
      const creator = data.metadata?.creator;
      series.defaultValue = text(data.metadata?.title);
      reciter.defaultValue = Array.isArray(creator) ? creator.map(text).filter(Boolean).join("، ") : text(creator);
      series.value ||= series.defaultValue;
      reciter.value ||= reciter.defaultValue;
      showPreview(items);
    } catch {
      if (request === controller) status("تعذّر جلب بيانات Archive.org. تحقّق من الاتصال وحاول مجدداً.", true);
    } finally {
      clearTimeout(timer);
      if (request === controller) {
        request = null;
        load.disabled = false;
      }
    }
  });

  add.addEventListener("click", () => {
    if (!category.value.trim()) {
      category.focus();
      return status("أدخل القسم لإضافة المقاطع.", true);
    }
    const selected = choices.filter(choice => choice.checkbox.checked).map(choice => choice.item);
    if (!selected.length) return status("حدّد مقطعاً واحداً على الأقل.", true);
    // The draft may have been edited since preview.
    const items = unique(selected).map(item => ({
      ...item, category: category.value.trim(), series: series.value.trim() || series.defaultValue,
      reciter: reciter.value.trim() || reciter.defaultValue,
    }));
    appendItems(items);
    clearPreview();
    status("أُضيف إلى المسودة: " + items.length + " · احفظ القسم للنشر.");
  });

  function reset() {
    clearPreview();
    load.disabled = true;
    for (const input of [source, category, series, reciter]) input.value = input.defaultValue = "";
  }
  return { reset };
}
