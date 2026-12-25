// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Test coverage of the script of the page (src/ts/*.ts), as LambdaPhi
//   npm run coverage            unit tests and browser tests
//   npm run coverage -- --unit  unit tests only (no browser needed)
// The unit tests import the computing layers directly and run with V8 coverage (NODE_V8_COVERAGE): Node strips the
// types by putting blanks in their place, so the offsets of the coverage are those of the source files. The browser
// tests write Playwright's JavaScript coverage of the page (COV_DIR, see ui/page.spec.ts), whose offsets are those of
// the bundle (scripts/build.ts: pageScript) and are taken back to the source files with its source map.
// Both are measured on the same places: the places of the source map, each a piece of code in a source file (line,
// column). A place ran if the innermost function or block range of V8 that holds it ran at least once; a code line
// ran if its first place did.
// Output: a table on the console, coverage/summary.json, coverage/uncovered.txt (functions never run) and
// coverage/uncovered-lines.txt (code lines not run, by file, as ranges).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pageScript, scriptFiles } from './build.ts';

const ROOT = path.join(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'coverage');
const SRC = path.join(ROOT, 'src', 'ts');
const unitOnly = process.argv.includes('--unit');

// ---- run the tests with coverage
function run(cmd: string, args: string[], env: Record<string, string>): boolean {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...env } });
  return r.status === 0;
}
fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['unit', 'ui']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
let ok = run(process.execPath, [path.join(import.meta.dirname, 'build.ts')], {});
ok = run(process.execPath, ['--test', 'tests/*.test.ts'], { NODE_V8_COVERAGE: path.join(OUT, 'unit') }) && ok;
if (!unitOnly) ok = run('npx', ['playwright', 'test'], { COV_DIR: path.join(OUT, 'ui') }) && ok;

// ---- V8 coverage
interface V8Range {
  startOffset: number;
  endOffset: number;
  count: number;
}
interface V8Function {
  functionName: string;
  ranges: V8Range[];
}
interface V8Script {
  url?: string;
  source?: string;
  functions: V8Function[];
}
const readRuns = (dir: string): V8Script[] =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).flatMap(f => {
        const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        return (Array.isArray(d) ? d : d.result || []) as V8Script[];
      })
    : [];
/** Marks in ran[] (an array of the length of a text, its offsets shifted by base) the characters that ran: those
 *  whose innermost range has a count above 0 */
function markRan(ran: Uint8Array, fns: V8Function[], base: number) {
  const ranges = fns.flatMap(f => f.ranges).sort((a, b) => b.endOffset - b.startOffset - (a.endOffset - a.startOffset));
  const cnt = new Int8Array(ran.length).fill(-1);
  for (const g of ranges)
    for (let i = Math.max(0, g.startOffset - base), e = Math.min(ran.length, g.endOffset - base); i < e; i++)
      cnt[i] = g.count > 0 ? 1 : 0;
  for (let i = 0; i < ran.length; i++) if (cnt[i] === 1) ran[i] = 1;
}

// ---- the places: the mappings of the source map of the page's bundle
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** The numbers of one segment of a source map (base-64 VLQ) */
function vlq(seg: string): number[] {
  const out: number[] = [];
  let v = 0,
    shift = 0;
  for (const ch of seg) {
    const d = B64.indexOf(ch);
    v += (d & 31) << shift;
    if (d & 32) shift += 5;
    else {
      out.push(v & 1 ? -(v >> 1) : v >> 1);
      v = shift = 0;
    }
  }
  return out;
}
/** A place: a piece of the bundle [from, to) (offsets in the script of the page) built from a source file at line
 *  (from 1) and column (from 0) */
interface Place {
  from: number;
  to: number;
  file: string;
  line: number;
  col: number;
}
const FILES = scriptFiles();
const page = pageScript({ sourceMap: true });
function places(): Place[] {
  const map = JSON.parse(page.map!) as { sources: string[]; mappings: string },
    names = map.sources.map(s => path.basename(s)),
    files = new Set(FILES),
    lineStart = [0];
  for (let i = 0; i < page.raw.length; i++) if (page.raw[i] === '\n') lineStart.push(i + 1);
  // an offset of the bundle before the data were put in → the offset in the script (null: in a placeholder)
  const shifted = (o: number): number | null => {
    let d = 0;
    for (const x of page.inserted) {
      if (o >= x.at + x.mark) d += x.length - x.mark;
      else if (o >= x.at) return null;
    }
    return o + d;
  };
  const raw: { at: number; file: string; line: number; col: number }[] = [];
  let src = 0,
    line = 0,
    col = 0;
  map.mappings.split(';').forEach((l, gl) => {
    let gc = 0;
    for (const seg of l.split(',')) {
      if (!seg) continue;
      const v = vlq(seg);
      gc += v[0];
      if (v.length < 4) continue;
      src += v[1];
      line += v[2];
      col += v[3];
      raw.push({ at: lineStart[gl] + gc, file: names[src], line: line + 1, col });
    }
  });
  const out: Place[] = [];
  raw.forEach((r, k) => {
    const from = shifted(r.at),
      to = shifted(k + 1 < raw.length ? raw[k + 1].at : page.raw.length);
    // (the namespace object of each module, made by the bundler for the entry, is mapped to the start of the file,
    // which is a comment line: not code of the file)
    const ns = r.line === 1 && r.col === 0;
    if (from !== null && to !== null && to > from && files.has(r.file) && !ns) out.push({ ...r, from, to });
  });
  return out;
}
const PLACES = places();
const key = (p: { file: string; line: number; col: number }) => `${p.file}:${p.line}:${p.col}`;
// the offset in a source file of a line and column
const SOURCES = new Map(FILES.map(f => [f, fs.readFileSync(path.join(SRC, f), 'utf8')]));
const LINE_STARTS = new Map(
  FILES.map(f => {
    const s = SOURCES.get(f)!,
      ls = [0];
    for (let i = 0; i < s.length; i++) if (s[i] === '\n') ls.push(i + 1);
    return [f, ls];
  }),
);
const offsetIn = (p: { file: string; line: number; col: number }) => LINE_STARTS.get(p.file)![p.line - 1] + p.col;

/** Coverage by place ("file:line:col"): whether it ran; and the functions starting at a place, with their counts */
interface Coverage {
  ran: Map<string, boolean>;
  fn: Map<string, { name: string; count: number }>;
}
/** The unit tests: the source files themselves */
function unitCoverage(): Coverage {
  const ran = new Map(FILES.map(f => [f, new Uint8Array(SOURCES.get(f)!.length)])),
    fn = new Map<string, { name: string; count: number }>(),
    seen = new Set<string>();
  for (const r of readRuns(path.join(OUT, 'unit'))) {
    const m = String(r.url).match(/\/src\/ts\/(\d{3}-[\w-]+\.ts)$/);
    if (!m || !ran.has(m[1])) continue;
    seen.add(m[1]);
    markRan(ran.get(m[1])!, r.functions, 0);
  }
  const cov: Coverage = { ran: new Map(), fn };
  for (const p of PLACES) cov.ran.set(key(p), seen.has(p.file) && ran.get(p.file)![offsetIn(p)] === 1);
  // functions: those of the page's bundle, each found by its place (a function of a file the tests did not load
  // never ran)
  for (const [k, f] of functionsOfPage()) fn.set(k, { name: f.name, count: cov.ran.get(k) ? 1 : 0 });
  return cov;
}
/** The functions of the page's bundle, by the place where each starts (from a browser run: the names V8 gives) */
let pageFunctions: Map<string, { name: string }> | null = null;
function functionsOfPage(): Map<string, { name: string }> {
  return pageFunctions ?? new Map();
}
/** The browser tests: the script of the page */
function browserCoverage(): Coverage | null {
  const js = page.js,
    ran = new Uint8Array(js.length),
    fn = new Map<string, { name: string; count: number }>();
  let seen = false;
  const at = (o: number): Place | undefined => {
    let lo = 0,
      hi = PLACES.length - 1,
      r = -1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      if (PLACES[m].from <= o) {
        r = m;
        lo = m + 1;
      } else hi = m - 1;
    }
    return r >= 0 && o < PLACES[r].to ? PLACES[r] : undefined;
  };
  for (const r of readRuns(path.join(OUT, 'ui'))) {
    if (!r.source || !r.source.includes(js)) continue;
    seen = true;
    const base = r.source.indexOf(js);
    markRan(ran, r.functions, base);
    for (const f of r.functions) {
      const g = f.ranges[0];
      if (g.endOffset - g.startOffset >= js.length - 1) continue; // the whole script
      const p = at(g.startOffset - base);
      if (!p) continue;
      const e = fn.get(key(p)) || { name: f.functionName, count: 0 };
      e.count += g.count;
      fn.set(key(p), e);
    }
  }
  if (!seen) return null;
  pageFunctions = new Map([...fn].map(([k, e]) => [k, { name: e.name }]));
  const cov: Coverage = { ran: new Map(), fn };
  for (const p of PLACES) {
    const k = p.from + Math.max(0, js.slice(p.from, p.to).search(/\S/));
    cov.ran.set(key(p), (cov.ran.get(key(p)) ?? false) || ran[k] === 1);
  }
  return cov;
}
const ui = unitOnly ? null : browserCoverage();
const unit = unitCoverage();
/** Both together: a place ran if it ran in either */
function merge(a: Coverage, b: Coverage | null): Coverage {
  if (!b) return a;
  const ran = new Map(a.ran),
    fn = new Map(a.fn);
  for (const [k, v] of b.ran) ran.set(k, (ran.get(k) ?? false) || v);
  for (const [k, e] of b.fn) {
    const x = fn.get(k);
    fn.set(k, { name: e.name || x?.name || '', count: (x?.count ?? 0) + e.count });
  }
  return { ran, fn };
}
const all = merge(unit, ui);

// ---- per file: places, code lines and functions, and how many of them ran
const place = (k: string) => {
  const [file, line, col] = k.split(':');
  return { file, line: Number(line), col: Number(col) };
};
interface Row {
  file: string;
  places: number;
  placesRan: number;
  lines: number;
  linesRan: number;
  fns: number;
  fnsRan: number;
}
/** The code lines of each file, each with whether its first place ran */
function linesOf(c: Coverage): Map<string, Map<number, { col: number; ran: boolean }>> {
  const by = new Map(FILES.map(f => [f, new Map<number, { col: number; ran: boolean }>()]));
  for (const [k, ran] of c.ran) {
    const p = place(k),
      m = by.get(p.file)!,
      x = m.get(p.line);
    if (!x || p.col < x.col) m.set(p.line, { col: p.col, ran });
  }
  return by;
}
function measure(c: Coverage): Row[] {
  const lines = linesOf(c);
  return FILES.map(file => {
    const r: Row = { file, places: 0, placesRan: 0, lines: 0, linesRan: 0, fns: 0, fnsRan: 0 };
    for (const x of lines.get(file)!.values()) {
      r.lines++;
      if (x.ran) r.linesRan++;
    }
    for (const p of PLACES)
      if (p.file === file) {
        r.places++;
        if (c.ran.get(key(p))) r.placesRan++;
      }
    for (const [k, e] of c.fn)
      if (place(k).file === file) {
        r.fns++;
        if (e.count > 0) r.fnsRan++;
      }
    return r;
  });
}
const pct = (a: number, b: number) => (b ? (100 * a) / b : 100);
const total = (rows: Row[]): Row =>
  rows.reduce(
    (t, r) => {
      for (const k of ['places', 'placesRan', 'lines', 'linesRan', 'fns', 'fnsRan'] as const) t[k] += r[k];
      return t;
    },
    { file: 'TOTAL', places: 0, placesRan: 0, lines: 0, linesRan: 0, fns: 0, fnsRan: 0 },
  );
const rUnit = measure(unit),
  rUi = ui ? measure(ui) : null,
  rAll = measure(all);
const f1 = (v: number) => v.toFixed(1).padStart(6) + '%';
console.log('\nCoverage of src/ts (code lines; functions for all tests together)\n');
console.log(
  'file'.padEnd(24) + 'unit'.padStart(8) + (ui ? 'browser'.padStart(9) + 'all'.padStart(8) : '') + '  functions',
);
[...rAll, total(rAll)].forEach((r, i) => {
  const u = i < rAll.length ? rUnit[i] : total(rUnit),
    b = rUi && (i < rAll.length ? rUi[i] : total(rUi));
  console.log(
    r.file.padEnd(24) +
      f1(pct(u.linesRan, u.lines)) +
      (b ? ' ' + f1(pct(b.linesRan, b.lines)) + f1(pct(r.linesRan, r.lines)) : '') +
      `${r.fnsRan}/${r.fns}`.padStart(11),
  );
});

// ---- files
fs.writeFileSync(
  path.join(OUT, 'summary.json'),
  JSON.stringify(
    {
      unitOnly,
      files: rAll.map((r, i) => ({ ...r, unit: rUnit[i], browser: rUi ? rUi[i] : null })),
      total: total(rAll),
    },
    null,
    1,
  ),
);
const never = [...all.fn]
  .filter(([, e]) => e.count === 0)
  .map(([k, e]) => ({ ...place(k), name: e.name }))
  .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.col - b.col)
  .map(p => `src/ts/${p.file}:${p.line}  ${p.name || '(anonymous)'}`);
fs.writeFileSync(path.join(OUT, 'uncovered.txt'), never.join('\n') + '\n');
console.log(`\nFunctions never run: ${never.length} (listed in coverage/uncovered.txt)`);
const allLines = linesOf(all);
const lineRanges = FILES.map(file => {
  const lines = [...allLines.get(file)!]
    .filter(([, x]) => !x.ran)
    .map(([n]) => n)
    .sort((a, b) => a - b);
  const ranges: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    let j = i;
    while (j + 1 < lines.length && lines[j + 1] === lines[j] + 1) j++;
    ranges.push(i === j ? `${lines[i]}` : `${lines[i]}-${lines[j]}`);
    i = j;
  }
  return `src/ts/${file}: ${ranges.join(', ') || '—'}`;
});
fs.writeFileSync(path.join(OUT, 'uncovered-lines.txt'), lineRanges.join('\n') + '\n');
console.log('Code lines not run: coverage/uncovered-lines.txt');
if (!ok) {
  console.error('Some tests failed.');
  process.exit(1);
}
