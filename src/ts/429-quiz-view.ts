// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Self-check exercise: the problem, the entries, the check, the steps =================
   As LambdaPhi: the exercise chosen in the menu Exercises (492-panel-menus.ts) is shown here: its number (another
   number, or a new problem at random), the statement and what is asked, an entry for each answer, Check (each entry
   right or wrong), Show the answer, the steps of the solution one at a time, and Try it in the simulator (the problem
   put in the settings, with the panel that shows its answer). The kinds: 073–076. */
import { LANG, T } from './020-i18n.ts';
import { QUIZ_NAMES } from './052-quiz-kinds.ts';
import { S, setState, type State } from './060-state.ts';
import { n4, parseEntry, type QuizAnswer, type QuizLine, quizOk } from './073-quiz-base.ts';
import { QUIZZES, quizAnswers, quizProblem, quizSettings } from './077-quiz.ts';
import { $, el, hooks } from './400-dom.ts';
import { addView } from './408-panel-views.ts';
import { buildSettings } from './420-settings.ts';
import type { QuizType } from './052-quiz-kinds.ts';

// the exercise and language the panel shows (kind:number:language), whether the answer is shown, the steps shown
let shownKey = '',
  answerShown = false,
  stepN = 0,
  shown: { kind: QuizType; n: number } = { kind: 'sens1', n: 1 };
const def = () => QUIZZES[shown.kind],
  problem = () => quizProblem(shown.kind, shown.n),
  answers = () => quizAnswers(shown.kind, problem());
// an answer as text
const answerText = (a: QuizAnswer) => [a.v].flat().map(n4).join(', ');
// a line of the statement or of the steps, in the language of the page
const lineText = (l: QuizLine) => T(l.t, l.v);

// the entries of the answers, emptied
function buildInputs() {
  $('quizInputs').replaceChildren(
    ...answers().flatMap((a, i) => {
      const label = el('label', '', T(a.label)),
        input = el('input');
      label.htmlFor = `quizIn${i}`;
      Object.assign(input, { type: 'text', id: `quizIn${i}`, inputMode: 'decimal', spellcheck: false });
      return [label, input];
    }),
  );
}
// the steps shown so far, and the button: Show the steps, then Next step while some remain
function renderSteps() {
  const steps = def().steps(problem());
  $('quizSteps').replaceChildren(...steps.slice(0, stepN).map(s => el('li', '', lineText(s))));
  // T: Show the steps
  // T: Next step
  $('quizStepsBtn').textContent = stepN === 0 ? T('Show the steps') : T('Next step');
  $<HTMLButtonElement>('quizStepsBtn').disabled = stepN >= steps.length;
}
// T: All right: well done!
// T: {n} of {m} right.
// Check: each entry right or wrong (with the true values once the answer is shown)
function check() {
  const rows = answers().map((a, i) => {
    const e = parseEntry($<HTMLInputElement>(`quizIn${i}`).value);
    return { ok: e !== null && quizOk(a, e), a };
  });
  const n = rows.filter(r => r.ok).length,
    out: HTMLElement[] = rows.map(r => {
      const p = el('div');
      p.append(
        el('b', r.ok ? 'ok' : 'err', r.ok ? '✓' : '✗'),
        ` ${T(r.a.label)}${answerShown ? ': ' + answerText(r.a) : ''}`,
      );
      return p;
    });
  out.push(el('b', '', n === rows.length ? T('All right: well done!') : T('{n} of {m} right.', { n, m: rows.length })));
  $('quizOut').replaceChildren(...out);
}
// T: Answer
// Show the answer: every true value
function showAnswer() {
  answerShown = true;
  $('quizOut').replaceChildren(
    el('b', '', T('Answer')),
    ...answers().map(a => el('div', '', `${T(a.label)}: ${answerText(a)}`)),
  );
}

// T: Self-check exercise {n}: {name}
// T: Choose a self-check exercise in the menu Exercises.
/** Draws the panel (a note without an exercise); the entries are kept while the exercise and the language stay the
 *  same */
function drawQuiz(st: State) {
  const on = st.quiz.kind !== 'none';
  $('quizBody').hidden = !on;
  $('quizNone').hidden = on;
  if (st.quiz.kind === 'none') return;
  shown = { kind: st.quiz.kind, n: st.quiz.n };
  if (document.activeElement !== $('quizN')) $<HTMLInputElement>('quizN').value = String(shown.n);
  const key = `${shown.kind}:${shown.n}:${LANG}`;
  if (key === shownKey) return;
  const sameProblem = shownKey.startsWith(`${shown.kind}:${shown.n}:`);
  shownKey = key;
  $('quizTitle').textContent = T('Self-check exercise {n}: {name}', { n: shown.n, name: T(QUIZ_NAMES[shown.kind]) });
  const p = problem();
  $('quizData').replaceChildren(...p.lines.map(l => el('div', '', lineText(l))));
  $('quizAsk').textContent = T(def().ask, Object.fromEntries(Object.entries(p.x).map(([k, v]) => [k, n4(v)])));
  if (!sameProblem) {
    answerShown = false;
    stepN = 0;
    buildInputs();
    $('quizOut').replaceChildren();
  } else {
    // another language: the labels, the result and the steps in it, the entries kept
    answers().forEach((a, i) => {
      const l = $('quizInputs').querySelector(`label[for="quizIn${i}"]`);
      if (l) l.textContent = T(a.label);
    });
    if (answerShown) showAnswer();
    else if ($('quizOut').childElementCount) check();
  }
  renderSteps();
}

// another exercise of the same kind
function setNumber(n: number) {
  if (S.quiz.kind === 'none' || !(n >= 1 && n <= 9999)) return;
  S.quiz = { ...S.quiz, n };
  hooks.update();
}
// the controls of the panel
function initQuiz() {
  $('quizN').addEventListener('change', () => {
    setNumber(Math.round(Number($<HTMLInputElement>('quizN').value)));
    $<HTMLInputElement>('quizN').value = String(S.quiz.n);
  });
  $('quizNew').addEventListener('click', () => {
    let n = S.quiz.n;
    while (n === S.quiz.n) n = 1 + Math.floor(Math.random() * 9999);
    setNumber(n);
  });
  $('quizCheck').addEventListener('click', check);
  $('quizShow').addEventListener('click', showAnswer);
  $('quizStepsBtn').addEventListener('click', () => {
    stepN++;
    renderSteps();
  });
  // the problem in the settings, its exercise and the panels kept, the panel with the answer shown
  $('quizUse').addEventListener('click', () => {
    if (S.quiz.kind === 'none') return;
    setState(quizSettings(S.quiz.kind, S.quiz.n, S).st);
    buildSettings();
    hooks.update();
  });
}

addView('quiz', { draw: (_r, st) => drawQuiz(st), init: initQuiz });
