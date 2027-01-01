"use strict";

function initAudioEditors(getItems, changed, remove, normalize) {
  const { append, create } = UiEditor;
  const byId = id => document.getElementById(id);
  const hub = byId("audio-actions");
  const list = byId("catalog-audio-list");
  const search = byId("catalog-search"), filter = byId("catalog-filter");
  const text = value => typeof value === "string" ? value.trim() : "";

  function action(id, title, icon) {
    const editor = create(append(hub, "div", "audio-action"), id, title, icon);
    editor.opener.id = id;
    return editor;
  }

  function segments(parent, label, options, choose) {
    const group = append(parent, "div", "audio-segments");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    for (const [key, title] of Object.entries(options)) {
      const button = append(group, "button", "", title);
      button.value = key;
      button.onclick = () => choose(key);
    }
    return value => {
      for (const button of group.children) button.setAttribute("aria-pressed", button.value === value);
    };
  }

  const display = action("audio-display", "إعدادات عرض الصوتيات", "M3 8h4m4 0h10M3 16h10m4 0h4M7 6h4v4H7ZM13 14h4v4h-4Z");
  const panel = append(display.content, "div", "card-content audio-settings");
  panel.dataset.section = "audioUiConfig";
  const labels = {
    density: ["كثافة العرض", { compact: "مضغوط", normal: "عادي", large: "كبير" }],
    playerScale: ["حجم المشغّل"],
    layoutStyle: ["طريقة العرض", { folders: "مجلدات", cards: "بطاقات", list: "قائمة" }],
    nowPlayingPosition: ["موضع المشغّل", { top: "أعلى الصفحة", inline: "داخل المقطع" }],
    savedTabPosition: ["تبويب المحفوظات", { top: "أعلى الصفحة", belowSearch: "أسفل البحث" }],
    defaultExpanded: ["فتح المجلدات تلقائيًا"],
    showOfflineSave: ["الحفظ دون اتصال"], showSpeedControl: ["سرعة التشغيل"],
    showSeekButtons: ["أزرار التقديم والتأخير"], showSpeaker: ["اسم المتحدث"], showDuration: ["مدة المقطع"],
  };
  const fields = [];
  const toggles = document.createElement("div");
  toggles.className = "audio-toggles";
  for (const [key, [label, options]] of Object.entries(labels)) {
    const path = "audioUiConfig." + key;
    const field = { ...AdminSchema.fields.find(f => f.path === path), input: "audioUiConfig-" + key, label };
    fields.push(field);
    if (options) {
      const row = append(panel, "div", "audio-choice");
      append(row, "span", "", label);
      const input = append(row, "input", "");
      input.type = "hidden";
      input.id = field.input;
      field.sync = segments(row, label, options, value => {
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    } else if (key === "playerScale") {
      const row = append(panel, "div", "editor-row audio-scale");
      append(row, "label", "", label).htmlFor = field.input;
      const input = append(row, "input", "");
      Object.assign(input, { id: field.input, type: "range", dir: "ltr", min: field.min, max: field.max, step: .05 });
      const value = append(row, "bdi", "");
      value.dir = "ltr";
      field.sync = scale => { value.textContent = scale.toFixed(2) + "×"; };
    } else {
      UiEditor.control(toggles, field);
    }
  }
  panel.append(toggles);
  UiEditor.settingsActions(display, fields);

  const archive = action("catalog-import", "استيراد من Archive.org", "M3 8l9-5 9 5ZM5 11v6m5-6v6m4-6v6m5-6v6M3 21h18");
  archive.content.append(byId("archive-import"));
  archive.footer.append(byId("archive-fetch"), byId("archive-add"));

  const track = action("catalog-add", "إضافة مقطع جديد", "M4 6v12M8 3v18M12 7v10M15 12h7m-3.5-3.5v7");
  const form = append(track.content, "div", "audio-fields");
  const inputs = new Map();
  for (const [key, title, suggestions] of [
    ["title", "العنوان"], ["reciter", "المتحدث أو القارئ (اختياري)"],
    ["category", "القسم", "catalog-categories"], ["series", "السلسلة / المجلد (اختياري)", "catalog-series"],
    ["duration", "المدة (اختياري)"], ["cover", "رابط الغلاف (اختياري)"], ["url", "رابط الصوت الخارجي المباشر"],
  ]) {
    const input = append(append(form, "label", "", title), "input", "");
    input.id = "track-" + key;
    input.dir = "auto";
    if (suggestions) {
      input.setAttribute("list", suggestions);
      input.placeholder = "اختر أو اكتب اسمًا جديدًا";
    }
    if (key === "url" || key === "cover") Object.assign(input, { dir: "ltr", inputMode: "url", placeholder: "https://…" });
    inputs.set(key, input);
  }
  const save = append(track.footer, "button", "button button-gold");
  function openTrack(item) {
    track.header.querySelector("h2").textContent = item ? "تعديل المقطع" : "إضافة مقطع جديد";
    save.textContent = item ? "حفظ التعديل في المسودة" : "إضافة إلى المسودة";
    for (const [key, input] of inputs) {
      input.value = item?.[key] ?? "";
      input.defaultValue = input.value;
    }
    form.oninput = () => {
      save.disabled = !item && (!inputs.get("title").value.trim() || !inputs.get("url").value.trim());
    };
    form.oninput();
    save.onclick = () => {
      const target = item || { id: crypto.randomUUID() };
      for (const [key, input] of inputs) {
        // Preserve absent fields and numeric durations when editing another field.
        if (input.value !== input.defaultValue) target[key] = input.value.trim();
      }
      if (!item) getItems().push(target);
      track.dialog.close();
      changed();
    };
    track.open();
  }
  track.opener.onclick = () => openTrack();

  const rename = action("catalog-rename", "إعادة تسمية قسم / سلسلة", "M4 17 16 5l3 3L7 20H4ZM14 7l3 3M12 20h8");
  const body = append(rename.content, "div", "audio-fields");
  const selectMode = segments(body, "إعادة تسمية", { category: "قسم", series: "سلسلة" }, showGroups);
  const groups = append(body, "div", "rename-groups");
  const name = append(append(body, "label", "", "الاسم الجديد"), "input", "");
  name.id = "rename-name";
  const preview = append(body, "p", "field-note");
  preview.setAttribute("role", "status");
  const apply = append(rename.footer, "button", "button button-gold", "تطبيق على المسودة");
  function showGroups(key) {
    selectMode(key);
    groups.replaceChildren();
    groups.scrollTop = 0;
    name.setAttribute("list", key === "category" ? "catalog-categories" : "catalog-series");
    name.value = "";
    let selected;
    const entries = new Map();
    for (const item of getItems()) {
      const title = text(item[key]);
      if (!title) continue;
      const category = key === "series" ? text(item.category) : "";
      const id = JSON.stringify([category, title]);
      if (!entries.has(id)) entries.set(id, { title, category, items: [] });
      entries.get(id).items.push(item);
    }
    function update() {
      const value = name.value.trim();
      apply.disabled = !selected || !value || value === selected.title;
      preview.textContent = !selected ? "اختر الاسم المراد تغييره" :
        "عدد المقاطع التي ستتغيّر: " + (value === selected.title ? 0 : selected.items.length);
    }
    for (const entry of entries.values()) {
      const button = append(groups, "button", "");
      button.setAttribute("aria-pressed", "false");
      const label = append(button, "span", "", entry.title);
      if (key === "series") append(label, "small", "", entry.category || "دون قسم");
      append(button, "bdi", "", entry.items.length);
      button.onclick = () => {
        groups.querySelector('[aria-pressed=true]')?.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        selected = entry;
        update();
      };
    }
    if (!entries.size) append(groups, "p", "field-note", "لا توجد أسماء متاحة");
    name.oninput = update;
    update();
    apply.onclick = () => {
      for (const item of selected.items) item[key] = name.value.trim();
      rename.dialog.close();
      changed();
    };
  }
  rename.opener.onclick = () => {
    showGroups("category");
    rename.open();
  };

  function filterRows() {
    const query = normalize(search.value), category = normalize(filter.value);
    let count = 0;
    for (const row of list.children) {
      row.hidden = !row.dataset.search.includes(query) || !row.dataset.category.includes(category);
      if (!row.hidden) count++;
    }
    byId("catalog-count").textContent = "المقاطع: " + count + " / " + list.childElementCount;
  }
  search.oninput = filter.oninput = filterRows;

  function render() {
    const items = getItems();
    for (const editor of [archive, track, rename]) editor.opener.disabled = !items;
    list.replaceChildren();
    for (const [key, id] of [["category", "catalog-categories"], ["series", "catalog-series"]]) {
      const options = byId(id);
      options.replaceChildren();
      for (const value of new Set((items || []).map(item => text(item[key])).filter(Boolean))) {
        append(options, "option", "").value = value;
      }
    }
    if (!items) {
      search.value = filter.value = byId("catalog-count").textContent = "";
      return;
    }
    for (const item of items) {
      const row = append(list, "article", "catalog-row");
      const time = item.duration ?? item.durationSeconds;
      const duration = Number.isFinite(time) ? time + " ث" : time;
      const meta = [item.category, item.series, item.reciter || item.speaker, duration].filter(Boolean);
      row.dataset.category = normalize(item.category);
      row.dataset.search = normalize([item.title, ...meta, item.url].join(" "));
      const copy = append(row, "div", "");
      append(copy, "strong", "", item.title || "دون عنوان");
      append(copy, "p", "field-note", meta.join(" · "));
      const edit = append(row, "button", "button button-outline button-small", "تعديل");
      edit.setAttribute("aria-haspopup", "dialog");
      edit.onclick = () => openTrack(item);
      const del = append(row, "button", "button button-small", "حذف");
      del.onblur = () => {
        del.removeAttribute("data-confirm");
        del.textContent = "حذف";
      };
      del.onclick = () => {
        if (del.hasAttribute("data-confirm")) return remove(item);
        del.focus({ preventScroll: true });
        del.setAttribute("data-confirm", "");
        del.textContent = "تأكيد الحذف";
      };
    }
    filterRows();
  }
  render();
  return { fields, render };
}
