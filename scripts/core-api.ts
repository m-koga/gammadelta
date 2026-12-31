// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The public API of GammaDelta: the names other pages may rely on, kept from one version to the next. The core
// (gammadelta-core.js / .mjs, scripts/build-core.ts) holds every exported name of the computing layers, but only these
// are promised; the textbook "Hands-On Robust Control" (m-koga/gammadelta-textbook) uses them in its numbers
// (data/problems/, run on the page) and in its figures and Web edition (with the core). tests/core-api.test.ts checks
// that each is there. To rename or remove one, change the textbook in the same step, and say so in the change log.

/** The names of the core (also globals of the page), by topic */
export const CORE_API = {
  about: ['version', 'LANGUAGES', 'MODELS', 'T'],
  settings: ['S', 'defaultState', 'readState', 'SETTING_FIELDS', 'takes'],
  run: ['analyze', 'controllerOf', 'taskOf'],
  systems: ['eig', 'ss', 'tf', 'freq', 'series', 'parallel', 'scaled', 'tfEntry', 'margins'],
  norms: ['hinfnorm', 'balred', 'hankelSV'],
  uncertainty: ['fitWeightI', 'weightIGain', 'kharitonov', 'valueSet', 'intervalPolynomial'],
  design: ['genPlantOf'],
  // the second textbook: uncertain systems as LFTs, LMIs, the structured singular value and the margin of parameters
  lft: [
    'ureal',
    'ucomplex',
    'ufull',
    'uconst',
    'uadd',
    'umul',
    'uinv',
    'uscale',
    'ugrid',
    'ublocks',
    'usample',
    'uss',
    'lft',
  ],
  lmi: [
    'sdp',
    'lmi',
    'symVar',
    'lmiProblem',
    'lmiPlane',
    'lmiSolve',
    'lmiLoop',
    'brlNorm',
    'h2Lmi',
    'boxLmi',
    'vertexMatrices',
    'quadStab',
    'pdStab',
    'largestScaling',
    'provenAt',
    'residualize',
    'lmiDesign',
    'sfDesign',
    'sfClosedLoop',
    'sfPlants',
    'ofbCompare',
  ],
  // H2 control and the Kalman filter (chapter 9)
  h2: ['kalmanFilter', 'lqrGain', 'h2Control', 'samePoles', 'noisyEnd', 'noisyRun', 'errorRms', 'h2Panel'],
  // LQG and loop transfer recovery (chapter 10)
  lqg: ['lqgGeneral', 'loopMargins', 'ltrLoops'],
  // gain scheduling and LPV (chapter 11)
  lpv: ['lpvPolytope', 'pdlfDesign', 'rateOf', 'lpvDesign', 'lpvRun'],
  // model and controller reduction (chapter 12)
  reduction: [
    'stableSplit',
    'hankelApprox',
    'leftCoprime',
    'loopWeights',
    'reduceController',
    'reductionError',
    'hankelNorm',
    'stabilityMargin',
    'RED_METHODS',
  ],
  // sampled-data systems (chapter 13)
  sampled: [
    'sdPlant',
    'liftPlant',
    'toContinuous',
    'toDiscrete',
    'dhinfnorm',
    'sdNorm',
    'sdDesign',
    'sdStep',
    'SD_EVAL_N',
    'sdProblem',
    'sdEvaluate',
    'sdContinuous',
    'sdPeriods',
    'c2d',
  ],
  // the comparison of the robust designs (chapter 14)
  robcomp: ['ROB_DESIGNS', 'ROB_REDUCED_ORDER', 'robFreqs', 'robustDesign', 'tustinLimit', 'designMetrics'],
  mu: ['mu', 'muFreq', 'specRadius', 'paramMargin', 'dfit', 'hinfLmi', 'dkIteration'],
  // the loop M–Δ of the uncertain parameters of the settings (the panels of version 0.60)
  structured: [
    'uplant',
    'ustructure',
    'muAnalysis',
    'paramPlane',
    'boxBounds',
    'lftCheck',
    'vertexSteps',
    'rpPlant',
    'rpAnalysis',
    'dkSteps',
    'closeAt',
  ],
  // what the panels of the second textbook show, for the plots of its Web edition (each from the settings and their
  // results, as the panel computes it)
  panels: [
    'muPanel',
    'muFreqs',
    'rpOfSettings',
    'dkRun',
    'fitLog10',
    'lmiDesignSteps',
    'settingsLoops',
    'ltrCurves',
    'paramMarginOf',
    'reductionCurves',
    'reducedMu',
    'sdController',
    'weightsOf',
    'RED_NAMES',
    'NORM_NAMES',
    'LMI_EXAMPLES',
  ],
  // the self-check exercises: a problem of a kind and a number, its answers, and the check of an entry
  exercises: ['QUIZ_NAMES', 'quizProblem', 'quizAnswers', 'quizOk'],
} as const;

/** The globals of the page only (the textbook's numbers and links): the results of the last update and the opening
 *  of a scenario from the address */
export const PAGE_API = ['lastResult', 'loadScenarioFromURL'] as const;

/** A computation by the core, and its value (the shared tests/core-api.test.ts runs it in the ES module in Node):
 *  the H∞ norm of the complementary sensitivity of the first example, rounded */
export const CORE_SAMPLE = {
  run: (C: any): unknown => C.analyze(C.defaultState()).norms.T.toFixed(3),
  value: '0.998',
};

/** Every name of the core's public API */
export const coreApiNames = (): string[] => Object.values(CORE_API).flat();
