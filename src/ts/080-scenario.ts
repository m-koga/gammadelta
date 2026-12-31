// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Scenarios and links =================
   A scenario is the settings as JSON; a link carries it after '#' as lang=…&s=<base64url of the JSON>, which the
   textbook's links use too. */
import { isLang, type Lang } from './020-i18n.ts';
import { type State } from './060-state.ts';
import { readState } from './061-read-state.ts';

const toB64url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
};

/** The part of a link after '#' for a state and a language */
export const linkHash = (st: State, lang: Lang): string => `lang=${lang}&s=${toB64url(JSON.stringify(st))}`;

/** The state and language of the part of a link after '#' (null for what is missing or broken) */
export function readHash(hash: string): { state: State | null; lang: Lang | null } {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  let state: State | null = null;
  const s = q.get('s');
  if (s)
    try {
      state = readState(JSON.parse(fromB64url(s)));
    } catch (e) {
      state = null;
    }
  const l = q.get('lang');
  return { state, lang: isLang(l) ? l : null };
}
