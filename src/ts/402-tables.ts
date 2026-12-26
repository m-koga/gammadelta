// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The tables of the panels =================
   A table of two columns, a name and a value, the value with a class (ok, err, poles, …), as the panels show their
   numbers; built from its rows or row by row. */
import { T } from './020-i18n.ts';
import { el } from './400-dom.ts';

/** A row: the name, the value and the class of the value */
export type Row = [name: string, value: string, cls?: string];

/** A table built row by row: row(name, value, class of the value) */
export function keyValueTable() {
  const table = el('table'),
    row = (name: string, value: string, cls = '') => {
      const tr = el('tr');
      tr.append(el('td', '', name), el('td', cls ? 'v ' + cls : 'v', value));
      table.append(tr);
    };
  return { table, row };
}

/** A table of its rows */
export function table(rows: Row[]): HTMLTableElement {
  const { table: t, row } = keyValueTable();
  for (const r of rows) row(...r);
  return t;
}

/** Yes or no as a value with its class: ok when good says so (yes, unless good is given) */
export const yesNo = (yes: boolean, good = yes): [string, string] => [yes ? T('yes') : T('no'), good ? 'ok' : 'err'];
