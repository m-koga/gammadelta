// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Saving files, and the export of the results =================
   As LambdaPhi: saveFile saves a text or an image, through the viewer of claude.ai when the page is in one, else as a
   download. The items of the menu File under Export results save the time response and the frequency responses as
   CSV, the plant, the controller and the generalized plant for MATLAB/Octave or Python (095-export.ts), and the block diagram as an image
   (SVG, or PNG at twice its size on white). */
import { T } from './020-i18n.ts';
import { S } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { genPlantOf } from './093-genplant.ts';
import { partsOf } from './094-block-diagram.ts';
import { diagramOf } from './098-diagram.ts';
import { freqCSV, type MatrixLanguage, matricesText, stepCSV } from './095-export.ts';
import { $, hooks, toast } from './400-dom.ts';

// In the artifact viewer of claude.ai a page cannot download a file itself: the viewer's capability 'downloads'
// saves it (window.claude.use('downloads'); null: the viewer does not offer it). Elsewhere (a file on the disk,
// GitHub Pages) there is no window.claude, and the page downloads the file itself.
type Saver = { save: (r: { filename: string; data: string | Blob }) => Promise<unknown> };
type ClaudeApi = { use?: (name: string) => Promise<unknown> };
let saver: Promise<Saver | null> | null = null;
/** The capability of the viewer that saves files (null: the page is not in the viewer); asked once */
export function viewerSaver(): Promise<Saver | null> | null {
  const api = (globalThis as { claude?: ClaudeApi }).claude;
  if (!api || typeof api.use !== 'function') return null;
  saver ??= api
    .use('downloads')
    .then(x => (x && typeof (x as Saver).save === 'function' ? (x as Saver) : null))
    .catch(() => null);
  return saver;
}
/** Saves a text or an image as a file: through the viewer of claude.ai when the page is in one, else as a download */
export async function saveFile(filename: string, data: string | Blob, mime = 'application/json') {
  const viewer = viewerSaver();
  if (viewer) {
    const s = await viewer;
    if (!s) {
      toast(T('Files cannot be saved here'));
      return;
    }
    try {
      await s.save({ filename, data });
    } catch (e) {
      // the viewer said no: nothing to report
      if ((e as { code?: string })?.code !== 'declined') toast(T('The file could not be saved'));
    }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// the results of the settings now (null, with a message, when there are none)
function results(): Result | null {
  const r = hooks.result();
  if (!r || r.error) toast(T('The settings have an error: nothing to export.'));
  return r && !r.error ? r : null;
}
/** A file to save: its name, its text or image, and its type */
type FileOut = [string, string | Blob, string];
/** An item of Export results: its label in the menu and the file it makes (null: nothing) */
interface Export {
  label: string;
  file: () => FileOut | null | Promise<FileOut | null>;
}
// the block diagram of the settings as an SVG file of its own: its size given, without the parts that go to the
// settings
function blockSVG(): { svg: string; w: number; h: number } {
  const d = diagramOf(partsOf(S)),
    svg = d.svg
      .replace(/<rect class="dg-go"[^]*?<\/rect>/g, '')
      .replace('<svg ', `<svg width="${d.w}" height="${d.h}" `);
  return { svg, w: d.w, h: d.h };
}
// the block diagram as PNG: at twice its size, on white
async function blockPNG(): Promise<Blob | null> {
  const { svg, w, h } = blockSVG(),
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const out = document.createElement('canvas');
    out.width = 2 * w;
    out.height = 2 * h;
    const g = out.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, out.width, out.height);
    g.drawImage(img, 0, 0, out.width, out.height);
    return await new Promise(res => out.toBlob(b => res(b), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
function matrices(lang: MatrixLanguage): FileOut | null {
  const r = results();
  return (
    r && [
      lang === 'matlab' ? 'gammadelta_matrices.m' : 'gammadelta_matrices.py',
      matricesText(r, lang, genPlantOf(S, r)?.P),
      'text/plain',
    ]
  );
}
// T: Time response (CSV)
// T: Frequency responses (CSV)
// T: Block diagram (PNG)
// T: Block diagram (SVG)
// T: Plant, controller and generalized plant (MATLAB/Octave)
// T: Plant, controller and generalized plant (Python)
const EXPORTS: Record<string, Export> = {
  step: {
    label: 'Time response (CSV)',
    file: () => {
      const r = results(),
        text = r && stepCSV(r);
      if (r && !text) toast(T('The loop is unstable: there is no step response.'));
      return text ? ['gammadelta_time_response.csv', text, 'text/csv'] : null;
    },
  },
  freq: {
    label: 'Frequency responses (CSV)',
    file: () => {
      const r = results();
      return r && ['gammadelta_frequency_responses.csv', freqCSV(r), 'text/csv'];
    },
  },
  blockPng: {
    label: 'Block diagram (PNG)',
    file: async () => {
      const png = await blockPNG();
      return png && ['gammadelta_block_diagram.png', png, 'image/png'];
    },
  },
  blockSvg: {
    label: 'Block diagram (SVG)',
    file: () => ['gammadelta_block_diagram.svg', blockSVG().svg, 'image/svg+xml'],
  },
  matlab: { label: 'Plant, controller and generalized plant (MATLAB/Octave)', file: () => matrices('matlab') },
  python: { label: 'Plant, controller and generalized plant (Python)', file: () => matrices('python') },
};

/** Puts the items Export results into the menu File (once, at start-up) */
export function initExport() {
  const items = Object.entries(EXPORTS).map(([key, x]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.dataset.export = key;
    b.dataset.i18n = '';
    b.textContent = x.label;
    b.addEventListener('click', () => {
      void Promise.resolve(x.file()).then(f => f && saveFile(...f));
    });
    return b;
  });
  $('exportHead').after(...items);
}
