// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The one table of the settings (SETTING_FIELDS): every setting has its field or is read on its own, and a state is
// read by it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState } from '../src/ts/060-state.ts';
import {
  type FieldKind,
  readState,
  SETTING_FIELDS,
  SPECIAL_SETTINGS,
  takes,
  valueAt,
} from '../src/ts/061-read-state.ts';

const FIELDS = Object.entries(SETTING_FIELDS) as [string, FieldKind][];

// the paths of the values of the default state (an array is one value)
function leaves(o: unknown, path = ''): string[] {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return [path];
  return Object.entries(o).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}
const special = (path: string) => SPECIAL_SETTINGS.some(s => path === s || path.startsWith(s + '.'));

test('every setting has its field in SETTING_FIELDS or is read on its own (SPECIAL_SETTINGS)', () => {
  const fields = new Set(FIELDS.map(([p]) => p));
  assert.deepEqual(
    leaves(defaultState()).filter(p => !fields.has(p) && !special(p)),
    [],
  );
  // and no path is both, or names nothing
  assert.deepEqual(
    FIELDS.filter(([p]) => special(p)).map(([p]) => p),
    [],
  );
  for (const s of SPECIAL_SETTINGS) assert.notEqual(valueAt(defaultState(), s), undefined, s);
});

test('every field takes its default value, and its default is read back', () => {
  const st = defaultState();
  for (const [path, f] of FIELDS) assert.ok(takes(f, valueAt(st, path)), `${path}: ${valueAt(st, path)}`);
  assert.deepEqual(readState(structuredClone(st)), st);
});

// a value each field takes that is not its default, and one it refuses
function other(f: FieldKind, now: unknown): [unknown, unknown] {
  switch (f.kind) {
    case 'number':
      return [now === f.hi ? f.lo + (f.hi - f.lo) / 2 : f.hi, f.hi * 2 + 1];
    case 'whole':
      return [now === f.hi ? f.lo : f.hi, f.hi + 1];
    case 'flag':
      return [!now, 'yes'];
    case 'choice':
      return [f.values.find(v => v !== now) ?? now, 'toString'];
    case 'name':
      return [now === 'abc' ? 'xyz' : 'abc', 'a b'];
    case 'text':
      return ['a text', 'x'.repeat(f.max + 1)];
  }
}
// an object with the value v at the path
function at(path: string, v: unknown): Record<string, unknown> {
  return path.split('.').reduceRight<unknown>((inner, k) => ({ [k]: inner }), v) as Record<string, unknown>;
}

test('each field is read when its field takes the value, and keeps its default otherwise', () => {
  const st = defaultState();
  for (const [path, f] of FIELDS) {
    const [good, bad] = other(f, valueAt(st, path));
    assert.deepEqual(valueAt(readState(at(path, good)), path), good, `${path} takes ${String(good)}`);
    assert.deepEqual(valueAt(readState(at(path, bad)), path), valueAt(st, path), `${path} refuses ${String(bad)}`);
  }
});

test('the limits of the fields: a positive number excludes 0, a whole number refuses a fraction', () => {
  assert.equal(readState({ tEnd: 0 }).tEnd, defaultState().tEnd);
  assert.equal(readState({ tEnd: 1e-9 }).tEnd, 1e-9);
  assert.equal(readState({ unc: { n: 2.5 } }).unc.n, defaultState().unc.n);
  assert.equal(readState({ upar: { x: '' } }).upar.x, '');
  assert.equal(readState({ lpv: { key: '' } }).lpv.key, defaultState().lpv.key);
});
