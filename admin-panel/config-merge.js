"use strict";

const AdminMerge = (() => {
  const schema = typeof module === "undefined" ? AdminSchema : require("./config-schema.js");
  const { normalize, equal, record, read, write, identity, keyed, itemKeys } = schema;

  // Decisions only apply to one fetched revision. Rebuild from those same
  // snapshots after each choice, never from live DOM values at confirmation.
  function plan({ base, form, remote, sections, restore, audio, removed = false, originalKey = identity }, decisions = new Map()) {
    schema.checkKeys(form);
    schema.checkKeys(remote);
    const conflicts = [], changes = [], errors = [];
    let deletes = false;
    const origins = new WeakMap();
    function choose(path, was, mine, theirs, remove = false, replace = false) {
      if ((!replace && equal(was, mine)) || equal(mine, theirs)) return theirs;
      const entry = { path, mine, theirs };
      if (!equal(was, theirs)) {
        conflicts.push(entry);
        if (decisions.get(path) !== "mine") return theirs;
      }
      changes.push(entry);
      if (remove) deletes = true;
      return mine;
    }

    function mapEntries(path, was, mine, theirs) {
      const result = { ...theirs };
      for (const key of new Set([...Object.keys(was), ...Object.keys(mine), ...Object.keys(theirs)])) {
        const get = obj => Object.hasOwn(obj, key) ? obj[key] : undefined;
        const value = choose(path + "[" + JSON.stringify(key) + "]", get(was), get(mine), get(theirs),
          get(mine) === undefined, restore);
        if (value === undefined) delete result[key];
        else result[key] = value;
      }
      return result;
    }

    function managedItem(path, item, latest) {
      if (!record(item)) return item;
      const result = { ...latest };
      // Keep identity on existing rows. An imported identifier may only
      // accompany a genuinely new keyed row, never decorate a legacy row.
      if (!latest && identity(item)) {
        const key = Object.hasOwn(item, "id") && identity(item).startsWith("id:") ? "id" : "url";
        result[key] = item[key];
      }
      for (const key of itemKeys[path]) {
        if (Object.hasOwn(item, key)) result[key] = item[key];
        else if (restore) delete result[key];
      }
      return result;
    }

    function array(path, was, mine, theirs) {
      const before = keyed(was), local = keyed(mine, originalKey), latest = keyed(theirs);
      if (!itemKeys[path] || !before || !local || !latest) {
        // Ambiguous identities are an atomic field. Never guess a correspondence
        // across concurrent revisions. Restore only overlays known row fields.
        const overlay = itemKeys[path] && (restore || (!removed && was.length === theirs.length));
        const value = overlay ? mine.map((item, i) => managedItem(path, item, theirs[i])) : mine;
        const deleted = value.length < theirs.length || (itemKeys[path] ? removed :
          theirs.some(title => !value.includes(title)));
        return choose(path, was, value, theirs, deleted, restore);
      }
      const result = new Map(latest);
      for (const id of new Set([...before.keys(), ...local.keys(), ...latest.keys()])) {
        const a = before.get(id), b = local.get(id), c = latest.get(id);
        if (!restore && equal(a, b)) continue;
        const label = path + "[" + id + "]";
        let value;
        if (!a || !b || !c) {
          const candidate = b && (restore ? managedItem(path, b, c) : b);
          value = choose(label, a, candidate, c, !b && !!c, restore);
        } else {
          value = { ...c };
          for (const key of itemKeys[path]) {
            const get = row => row[key] === undefined ? "" : row[key];
            const val = choose(label + "." + key, get(a), get(b), get(c), false, restore);
            if (!equal(val, get(c))) value[key] = val;
          }
        }
        if (value === undefined) result.delete(id);
        else {
          result.set(id, value);
          if (record(value)) origins.set(value, id);
        }
      }
      return [...result.values()];
    }

    let value;
    if (audio) value = array("audio", base, form, remote);
    else {
      value = structuredClone(remote);
      const strict = { strict: true };
      const a = normalize(base, strict), b = normalize(form, strict), c = normalize(remote, strict);
      for (const { section, path, fallback } of restore ? schema.restorable : schema.fields) {
        const [root, child, leaf] = path.split(".");
        if (restore ? !Object.hasOwn(form, root) : !sections.includes(section)) continue;
        if (path.includes(".") && restore && !record(form[root])) {
          errors.push(root + " — يجب أن يكون القسم كائنًا.");
          continue;
        }
        if (leaf && restore && form[root][child] !== undefined && !record(form[root][child])) {
          errors.push(root + "." + child + " — يجب أن تكون الصفحة كائنًا.");
          continue;
        }
        // A partial audio backup owns only the supplied settings.
        if (restore && section === "audioUiConfig" && !Object.hasOwn(form[root], child)) continue;
        if (!restore && equal(a[path], b[path])) continue;
        if (leaf && remote[root]?.[child] !== undefined && !record(remote[root][child])) {
          errors.push(root + "." + child + " — بنية الصفحة في GitHub غير صالحة.");
          continue;
        }
        if (path.includes(".") && remote[root] !== undefined && !record(remote[root])) {
          errors.push(root + " — بنية القسم في GitHub غير صالحة.");
          continue;
        }
        const values = [a[path], b[path], c[path]];
        let selected;
        if (Array.isArray(fallback) && values.every(Array.isArray)) selected = array(path, ...values);
        else if (record(fallback) && values.every(record)) selected = mapEntries(path, ...values);
        else selected = choose(path, ...values, false, restore);
        if (!equal(selected, c[path])) write(value, path, selected);
      }
      // An absent section is disabled. Do not materialize defaults on a no-op.
      if (changes.length && record(value.offlineDownloads)) {
        if (value.offlineDownloads.enabled === undefined) {
          changes.push({ path: "offlineDownloads.enabled", mine: false, theirs: undefined });
          value.offlineDownloads.enabled = false;
        }
        if (value.offlineDownloads.allowAll !== false) {
          changes.push({ path: "offlineDownloads.allowAll", mine: false, theirs: value.offlineDownloads.allowAll });
          value.offlineDownloads.allowAll = false;
        }
      }
    }
    const validation = schema.validate(value, remote, audio, item => origins.get(item) ?? identity(item));
    errors.push(...validation.errors);
    return { value, changes, deletes, conflicts, errors, warnings: validation.warnings,
      originalKey: item => origins.get(item) ?? identity(item) };
  }

  // Rebase clean controls individually. Preserve the original comparison point
  // for pending edits, including rows whose URL is their only stable key.
  function refresh(base, form, sent, sections, resolved = sent, restore = null) {
    const old = normalize(base), draft = normalize(form);
    const nextBase = structuredClone(sent), nextForm = structuredClone(resolved);
    for (const { section, path, fallback } of schema.fields) {
      const published = sections.includes(section) && (!restore || (section === "audioUiConfig"
        ? read(restore, path) !== undefined : Object.hasOwn(restore, path.split(".")[0])));
      if (published || equal(old[path], draft[path])) continue;
      if (record(fallback) && record(old[path]) && record(draft[path]) && record(sent[path])) {
        // Each override is independently editable, including explicit removals.
        for (const key of new Set([...Object.keys(old[path]), ...Object.keys(draft[path])])) {
          if (equal(old[path][key], draft[path][key])) continue;
          for (const [from, to] of [[old, nextBase], [draft, nextForm]]) {
            if (Object.hasOwn(from[path], key)) to[path][key] = from[path][key];
            else delete to[path][key];
          }
        }
      } else {
        write(nextBase, path, read(base, path));
        write(nextForm, path, read(form, path));
      }
    }
    return { base: nextBase, form: nextForm };
  }
  return { plan, refresh };
})();
if (typeof module !== "undefined") module.exports = AdminMerge;
