"use strict";

const UiEditor = (() => {
  function append(parent, tag, className, text = "") {
    const child = document.createElement(tag);
    child.className = className;
    child.textContent = text;
    if (tag === "button") child.type = "button";
    parent.append(child);
    return child;
  }

  function control(parent, field) {
    const { label, input, fallback, multiline, section, min, max } = field;
    const row = append(parent, "div", "editor-row");
    append(row, "label", "", label).htmlFor = input;
    const item = append(row, multiline ? "textarea" : "input", "");
    item.id = input;
    if (typeof fallback === "boolean") {
      item.type = "checkbox";
      item.setAttribute("role", "switch");
    } else if (section === "designTokens") {
      item.dir = "ltr";
      item.placeholder = "#RRGGBB";
      item.maxLength = 7;
      const picker = append(row, "input", "picker");
      picker.type = "color";
      picker.setAttribute("aria-label", "اختيار " + label);
      picker.oninput = () => {
        item.value = picker.value;
        item.dispatchEvent(new Event("input", { bubbles: true }));
      };
      item.oninput = () => {
        if (AdminSchema.color(item.value)) picker.value = item.value;
      };
    } else if (min !== undefined) {
      Object.assign(item, { type: "number", min, max, step: "any", dir: "ltr", placeholder: min + " – " + max });
    } else {
      item.maxLength = max;
      item.placeholder = section === "uiLabels" ? label : "استخدام النص الافتراضي";
      if (section === "uiLabels") row.classList.add("rename-row");
      else row.classList.add("policy-row");
    }
  }

  function create(card, section, title, path) {
    const opener = append(card, "button", "card-heading");
    opener.setAttribute("aria-haspopup", "dialog");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS(icon.namespaceURI, "path");
    shape.setAttribute("d", path);
    icon.append(shape);
    opener.append(icon);
    append(opener, "span", "", title);

    const dialog = append(card, "dialog", "ui-editor");
    dialog.setAttribute("aria-labelledby", section + "-heading");
    const header = append(dialog, "header", "");
    append(header, "h2", "", title).id = section + "-heading";
    const close = append(header, "button", "editor-close", "×");
    close.setAttribute("aria-label", "إغلاق");
    const content = append(dialog, "div", "editor-scroll");
    const footer = append(dialog, "footer", "");
    close.onclick = () => dialog.close();
    dialog.onclick = event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    };
    function open() {
      dialog.showModal();
      content.scrollTop = 0;
    }
    opener.onclick = open;
    return { opener, dialog, header, content, footer, open };
  }

  function settingsActions({ dialog, footer }, fields) {
    append(footer, "output", "config-size");
    const reset = append(footer, "button", "button button-outline");
    const done = append(footer, "button", "button button-gold", "تم");
    function disarm() {
      reset.textContent = "استعادة الافتراضي";
      reset.removeAttribute("data-confirm");
    }
    disarm();
    reset.onclick = () => {
      if (!reset.hasAttribute("data-confirm")) {
        reset.setAttribute("data-confirm", "");
        reset.textContent = "تأكيد الاستعادة";
        return;
      }
      for (const { input, fallback } of fields) {
        const item = document.getElementById(input);
        if (item.type === "checkbox") item.checked = fallback;
        else item.value = fallback;
        item.dispatchEvent(new Event("change"));
      }
      disarm();
    };
    dialog.oninput = disarm;
    dialog.onclose = disarm;
    done.onclick = () => dialog.close();
  }
  return { append, control, create, settingsActions };
})();

function initUiEditors(hub) {
  const editors = [
    ["designTokens", "التصميم والأحجام", "M4 7h9m4 0h3M4 17h3m4 0h9M13 5h4v4h-4ZM7 15h4v4H7Z", "uiSizes"],
    ["uiLabels", "تعديل الأسماء والأزرار", "M4 8V5h16v3M12 5v14m-4 0h8"],
    ["uiVisibility", "إظهار وإخفاء العناصر", "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"],
    ["policiesAndAbout", "سياسة الاستخدام وصفحات عن المكتبة", "M6 3h9l4 4v14H6ZM14 3v5h5M9 12h7m-7 4h5"],
  ];
  const { append, control } = UiEditor;
  for (const [section, title, path, extra] of editors) {
    const card = append(hub, "div", "control-card editor-card");
    const editor = UiEditor.create(card, section, title, path);
    const { content } = editor;
    if (section === "policiesAndAbout") {
      append(content, "p", "field-note", "اترك الحقل فارغًا لاستخدام النص الافتراضي. لإظهار الصفحة، ألغِ إخفاءها هنا وفعّلها في «إظهار وإخفاء العناصر».");
    }
    const fields = AdminSchema.stageFields.filter(f => f.section === section || f.section === extra);
    for (const key of [section, extra].filter(Boolean)) {
      const panel = append(content, "div", "card-content");
      panel.dataset.section = key;
      let group;
      for (const field of fields.filter(f => f.section === key)) {
        if (group !== field.group) {
          group = field.group;
          append(panel, "h3", "", group);
        }
        control(panel, field);
      }
    }
    UiEditor.settingsActions(editor, fields);
  }
}
