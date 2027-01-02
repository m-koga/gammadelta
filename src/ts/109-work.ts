// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The heavy computations of the panels, and the worker that runs them =================
   The computations that take from a few hundred milliseconds to some tens of seconds (μ, the LMIs, D–K iteration,
   the reduction, the sampled-data designs, the comparison of the designs), each a function of data that can be sent
   to another thread (numbers, arrays and objects of them): the page (411-worker.ts) runs them by name in a Web Worker,
   so that it stays responsive and a computation can be stopped; where there is no worker, it calls the same functions
   itself. serveWork answers the messages of the page in the worker: a call by name (a generator, as D–K iteration,
   is kept and asked for its next value), and the language of the texts. */
import { I18N, isLang, setLangCode } from './020-i18n.ts';
import type { Plant, SS } from './034-ss.ts';
import type { State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { muPanel, type UStructure } from './099-structured.ts';
import { boxLmi, brlNorm, h2Lmi, lmiLoop, pdStab, provenAt } from './100-lmi-analysis.ts';
import { lmiDesign, ofbCompare } from './101-lmi-design.ts';
import { paramMarginOf } from './103-lqg-ltr.ts';
import { lpvPanel } from './104-lpv.ts';
import { reducedMu } from './105-reduction.ts';
import { sdController, sdEvaluate } from './106-sampled.ts';
import { designMetrics, robustDesign, type RobDesign } from './107-robcomp.ts';
import { dkRun } from './108-dk-run.ts';

/** The LMIs of the panel Analysis with LMIs for the loop of the settings (its plant G and controller K): the loop
 *  functions, the norm of the system chosen by the bounded real lemma and by the LMI of H2, and the box */
function lmiAnalysis(st: State, G: SS, K: SS, error: boolean) {
  const loop = lmiLoop(st, { G, K, error } as unknown as Result),
    S1 = loop.loop[st.lmian.sys as 'T'];
  return {
    loop,
    norms: S1.n ? { brl: brlNorm(S1), h2: h2Lmi(S1) } : null,
    box: loop.us ? boxLmi(loop.us) : null,
  };
}

/** A design of the panel Comparison of the robust designs, with the time it took (ms) and its measures */
function robustRow(kind: RobDesign, st: State, G: SS, w: number[], muK: SS | null, us: UStructure | null) {
  const t0 = performance.now(),
    K = robustDesign(kind, st, G, w, muK),
    ms = performance.now() - t0;
  let m: ReturnType<typeof designMetrics> | null = null;
  try {
    m = K ? designMetrics(st, G, K, us, w) : null;
  } catch {
    m = null;
  }
  return { K, ms, m };
}

/** The sampled-data norm of a controller of the sweep of the period (NaN when it cannot be made) */
function sweepPoint(P: Plant, G: SS, K: SS, h: number, kind: 'tustin' | 'discrete' | 'sampled', N: number): number {
  const Ki = sdController(P, K, h, kind, N);
  return Ki ? sdEvaluate(P, G, Ki, h, 0).sd : NaN;
}

/** The computations the page runs in a worker, by name: each takes and gives data that can be sent between threads */
export const WORK = {
  mu: muPanel,
  lmiAnalysis,
  /** the largest scaling up to f proven by the parameter-dependent test (0 if none) */
  lmiPd: (us: UStructure, f: number) => provenAt(us, pdStab, f),
  lmiDesign,
  ofbCompare,
  /** the margins k_m of the real parameters of some controllers */
  paramMargins: (st: State, Ks: (SS | null)[]) => Ks.map(K => paramMarginOf(st, K)),
  lpvPanel,
  reducedMu,
  sdController,
  sweepPoint,
  robustRow,
  /** the iterations of D–K iteration (a generator: the page asks for one at a time) */
  dkRun,
};
/** The name of a computation */
export type WorkName = keyof typeof WORK;

/** A message from the page to the worker */
export type ToWorker =
  | { t: 'lang'; lang: string; dict: Record<string, Record<string, string>> }
  | { t: 'call'; id: number; name: WorkName; args: unknown[] }
  | { t: 'next'; id: number };
/** A message from the worker to the page: ready, a result (a value, or the next value of a generator), an error */
export type FromWorker =
  | { t: 'ready' }
  | { t: 'value'; id: number; value: unknown; done?: boolean }
  | { t: 'error'; id: number; message: string };

/** The port of the worker: its global scope, or a stand-in in the tests */
interface Port {
  postMessage(m: FromWorker): void;
  onmessage: ((e: { data: ToWorker }) => void) | null;
}

const isGenerator = (v: unknown): v is Generator =>
  typeof v === 'object' && v !== null && typeof (v as Generator).next === 'function';

/** Answers the messages of the page on the port (in the worker: serveWork(self)); says it is ready */
export function serveWork(port: Port) {
  const gens = new Map<number, Generator>();
  const answer = (id: number, f: () => FromWorker) => {
    let m: FromWorker;
    try {
      m = f();
    } catch (e) {
      gens.delete(id);
      m = { t: 'error', id, message: e instanceof Error ? e.message : String(e) };
    }
    port.postMessage(m);
  };
  port.onmessage = ({ data: m }) => {
    if (m.t === 'lang') {
      Object.assign(I18N, m.dict);
      if (isLang(m.lang)) setLangCode(m.lang);
    } else if (m.t === 'call')
      answer(m.id, () => {
        const f = WORK[m.name] as (...a: unknown[]) => unknown,
          v = f(...m.args);
        if (isGenerator(v)) {
          gens.set(m.id, v);
          return { t: 'value', id: m.id, value: null };
        }
        return { t: 'value', id: m.id, value: v };
      });
    else if (m.t === 'next')
      answer(m.id, () => {
        const g = gens.get(m.id);
        if (!g) throw new Error('no such run');
        const n = g.next();
        if (n.done) gens.delete(m.id);
        return { t: 'value', id: m.id, value: n.value, done: !!n.done };
      });
  };
  port.postMessage({ t: 'ready' });
}
