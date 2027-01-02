// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The branches of the computing layers that the ordinary settings seldom take: matrix helpers used by LambdaPhi, the
// errors of an entered plant, the moves of a panel by the keys at the edges of the layout, the decoupler of a plant
// that is not square, the matrices of a controller with no state, the block diagrams of the aligned H∞ loop shaping,
// the μ designs of the comparison, the language of the worker, and computations that fail.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANG, setLangCode } from '../src/ts/020-i18n.ts';
import { affine, part } from '../src/ts/030-matrix.ts';
import { ss } from '../src/ts/034-ss.ts';
import { enteredPlant, ENTERED_DEFAULTS } from '../src/ts/051-entered-plant.ts';
import { defaultLayout, movePanel, stepPanel } from '../src/ts/058-layout.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { controllerOf } from '../src/ts/082-controller.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { partsOf } from '../src/ts/094-block-diagram.ts';
import { matricesText } from '../src/ts/095-export.ts';
import { diagramOf } from '../src/ts/098-diagram.ts';
import { ustructure, type UStructure } from '../src/ts/099-structured.ts';
import { ofbCompare } from '../src/ts/101-lmi-design.ts';
import { reducedMu } from '../src/ts/105-reduction.ts';
import { sdController, sdProblem } from '../src/ts/106-sampled.ts';
import { robFreqs, robustDesign } from '../src/ts/107-robcomp.ts';
import { serveWork, type FromWorker, type ToWorker } from '../src/ts/109-work.ts';

test('affine and part: A x + B u, and a block of a matrix', () => {
  assert.deepEqual(
    affine(
      [
        [1, 2],
        [3, 4],
      ],
      [1, 1],
      [[1], [2]],
      [2],
    ),
    [5, 11],
  );
  assert.deepEqual(
    part(
      [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
      1,
      3,
      0,
      2,
    ),
    [
      [4, 5],
      [7, 8],
    ],
  );
});

test('an entered plant: an error for each matrix that cannot be read, and no plant', () => {
  const { G, errors } = enteredPlant('ss', { ...ENTERED_DEFAULTS, B: '[1; 2', D: 'x' });
  assert.equal(G, null);
  assert.ok(errors.B && errors.D);
  assert.equal(errors.A, undefined);
});

test('a panel moved by the keys at the top and the bottom of the layout: a row of its own, or none', () => {
  const l = defaultLayout(),
    first = l.rows[0],
    last = l.rows[l.rows.length - 1];
  // not alone in its row: up from the first row makes a row above it, down from the last a row below it
  if (first.length > 1) {
    const up = stepPanel(l, first[0], 'up');
    assert.deepEqual(up.rows[0], [first[0]]);
  }
  const alone = movePanel(l, last[0], { row: l.rows.length - 1, newRow: true }),
    id = alone.rows[alone.rows.length - 1][0];
  assert.deepEqual(stepPanel(alone, id, 'down'), alone);
  // into a full row (four panels): a row of its own next to it
  const full = { ...l, rows: [['block', 'step', 'sens', 'loop'], ['results']] } as typeof l,
    down = stepPanel(full, 'results', 'up');
  assert.equal(down.rows.length, 2);
  assert.deepEqual(down.rows[0], ['results']);
});

test('the decoupler of a plant that is not square: an error, and a zero controller', () => {
  const st = readState({ ctrl: 'decouple' }),
    G = ss([[-1]], [[1, 1]], [[1]], [[0, 0]]),
    c = controllerOf(st, G);
  assert.match(c.error ?? '', /inputs as outputs/);
});

test('the matrices of a controller with no state: zeros of the right sizes', () => {
  const st = readState({ ctrl: 'pid', pid: { kp: 2, ki: 0, kd: 0, tau: 0.001 } }),
    r = analyze(st),
    K0 = { ...r, K: ss([], [], [], [[2]]) };
  assert.match(matricesText(K0, 'matlab'), /Ak = zeros\(0, 0\);/);
  assert.match(matricesText(K0, 'python'), /Ak = np\.zeros\(\(0, 0\)\)/);
});

test('the block diagrams of H∞ loop shaping aligned for a plant of two inputs and outputs', () => {
  const st = readState({ plant: 'fourtank', ctrl: 'hinfls', align: true });
  assert.ok(diagramOf(partsOf(st)).svg.includes('G(0)'));
  const gp = diagramOf(partsOf(readState({ ...st, block: { mode: 'plant' } })));
  assert.ok(gp.svg.includes('2 signals'));
});

test('the μ designs of the comparison: D–K iteration, then its reduction; none without uncertain parameters', () => {
  const st = readState({ plant: 'lag', upar: { pct: { lag: { K: 20, T: 20 } } } }),
    r = analyze(st),
    w = robFreqs(r.w[0], r.w[r.w.length - 1]),
    mu = robustDesign('mu', st, r.G, w);
  assert.ok(mu && mu.n > 0);
  const red = robustDesign('mured', st, r.G, w, mu);
  assert.ok(red && red.n <= 4);
  assert.equal(robustDesign('mured', st, r.G, w, null), null);
  const none = readState({ plant: 'upole' });
  assert.equal(robustDesign('mu', none, analyze(none).G, w), null);
});

test('serveWork: the texts of the language the page sends', () => {
  const was = LANG,
    out: FromWorker[] = [];
  const port = {
    postMessage: (m: FromWorker) => out.push(m),
    onmessage: null as ((e: { data: ToWorker }) => void) | null,
  };
  serveWork(port);
  try {
    port.onmessage!({ data: { t: 'lang', lang: 'ja', dict: { Stop: { ja: '中止' } } } });
    assert.equal(LANG, 'ja');
    port.onmessage!({ data: { t: 'lang', lang: 'xx', dict: {} } });
    assert.equal(LANG, 'ja');
  } finally {
    setLangCode(was);
  }
  assert.deepEqual(out, [{ t: 'ready' }]);
});

test('computations that fail give no number rather than an error: μ of a reduced loop, the output feedback, a design', () => {
  const st = readState({ plant: 'msd', ctrl: 'pid', upar: { pct: { msd: { m: 15, k: 20 } } } }),
    r = analyze(st),
    us = ustructure(st, r.K) as UStructure,
    bad = ss([[NaN]], [[1]], [[1]], [[0]]);
  assert.ok(Number.isNaN(reducedMu(us, st.w, bad, [1, 2])));
  assert.equal(ofbCompare(bad, st.w), null);
  assert.equal(sdController(sdProblem(r.G, st.w, 10), r.K, NaN, 'discrete', 1), null);
});
