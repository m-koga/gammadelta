// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The inputs of the settings =================
   The inputs of the settings panel and of the panels, each tied to a setting by its path in SETTING_FIELDS
   (061-read-state.ts), whose field gives its limits, the values of its choices and their names: a number
   (fieldNumber), an item of a list (fieldItem), a list written as text (fieldList), a select (fieldSelect, its options
   by fieldOptions) and a checkbox (fieldCheck); each change written into S, then the results updated. options and
   onChange serve the inputs that are not one setting (the parameters of the plant, the channels). */
import { T } from './020-i18n.ts';
import { S } from './060-state.ts';
import { type FieldKind, putAt, SETTING_FIELDS, type SettingPath, takes, valueAt } from './061-read-state.ts';
import { $, el, hooks, liveNumber } from './400-dom.ts';

/** The options of a select (value, text) and its value (also for the selects of the panels) */
export function options(id: string, items: [string, string][], value: string) {
  const sel = $<HTMLSelectElement>(id);
  sel.replaceChildren(
    ...items.map(([k, text]) => {
      const o = el('option', '', text);
      o.value = k;
      return o;
    }),
  );
  sel.value = value;
}
/** The options of a select of a setting from its field (SETTING_FIELDS of 061-read-state.ts): the values of a choice
 *  with their names (translated), or the whole numbers of its range; the setting's value chosen */
export function fieldOptions(id: string, path: SettingPath) {
  const f: FieldKind = SETTING_FIELDS[path],
    items: [string, string][] =
      f.kind === 'choice'
        ? Object.entries(f.names).map(([k, n]) => [k, T(n)])
        : f.kind === 'whole'
          ? Array.from({ length: f.hi - f.lo + 1 }, (_, i) => [String(f.lo + i), String(f.lo + i)])
          : [];
  options(id, items, String(valueAt(S, path)));
}
/** A select or a checkbox: its element given to set, then the results updated (also for the inputs of the panels) */
export function onChange<E extends HTMLInputElement | HTMLSelectElement>(id: string, set: (el: E) => void) {
  $<E>(id).addEventListener('change', e => {
    set(e.target as E);
    hooks.update();
  });
}
/** A number input of a setting (SETTING_FIELDS of 061-read-state.ts): written at its path when its field takes it (a
 *  whole number rounded), marked otherwise; then after (if given) with the value */
export function fieldNumber(id: string, path: SettingPath, after?: (v: number) => void) {
  const f: FieldKind = SETTING_FIELDS[path],
    value = (v: number) => (f.kind === 'whole' ? Math.round(v) : v);
  liveNumber(
    $<HTMLInputElement>(id),
    v => takes(f, value(v)),
    v => {
      putAt(S, path, value(v));
      after?.(value(v));
    },
  );
}
/** A select of a setting: its value (a number for a field of numbers) written at its path when its field takes it,
 *  then after (if given) */
export function fieldSelect(id: string, path: SettingPath, after?: () => void) {
  const f: FieldKind = SETTING_FIELDS[path];
  onChange<HTMLSelectElement>(id, s => {
    const v = f.kind === 'whole' || f.kind === 'number' ? Number(s.value) : s.value;
    if (takes(f, v)) putAt(S, path, v);
    after?.();
  });
}
/** A number input of the item i of a list setting: written when the kind of its items takes it (what the whole list
 *  must meet, as the order of a range, is shown where it is used) */
export function fieldItem(id: string, path: SettingPath, i: number) {
  const f: FieldKind = SETTING_FIELDS[path];
  if (f.kind !== 'list') throw new Error(`${path} is not a list`);
  liveNumber(
    $<HTMLInputElement>(id),
    v => takes(f.item, v),
    v => ((valueAt(S, path) as number[])[i] = v),
  );
}
/** The numbers written in an input (separated by commas or spaces) when the field of a list setting takes them, or
 *  null */
export function listOf(id: string, path: SettingPath): number[] | null {
  const a = $<HTMLInputElement>(id)
    .value.split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  return takes(SETTING_FIELDS[path], a) ? a : null;
}
/** A text input of a list setting of numbers (separated by commas or spaces): written when its field takes them, marked
 *  otherwise */
export function fieldList(id: string, path: SettingPath) {
  listInput(
    id,
    () => listOf(id, path),
    v => putAt(S, path, v),
  );
}
/** A checkbox of a setting (on/off), then after (if given) */
export function fieldCheck(id: string, path: SettingPath, after?: () => void) {
  onChange<HTMLInputElement>(id, c => {
    putAt(S, path, c.checked);
    after?.();
  });
}
// a list written as text: its numbers given to set when parse accepts them, the input marked otherwise
function listInput(id: string, parse: (text: string) => number[] | null, set: (v: number[]) => void) {
  $<HTMLInputElement>(id).addEventListener('change', e => {
    const inp = e.target as HTMLInputElement,
      v = parse(inp.value);
    inp.classList.toggle('bad', !v);
    if (v) {
      set(v);
      hooks.update();
    }
  });
}
