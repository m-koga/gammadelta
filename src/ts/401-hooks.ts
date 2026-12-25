// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Hooks: the named moments where a later file adds what it does =================
   As LambdaPhi: a file may import only from the files before it. When a later file has to act at a moment an earlier
   one knows, the later file adds a handler here with on(), and the earlier file runs them with emit(). */

/** The hooks and the arguments of their handlers */
export interface Hooks {
  /** the panels were shown, hidden, moved or resized (the layout, its menus and windows, the bar of a smartphone):
   *  draw the views again */
  viewsChanged: [];
  /** the language of the page changed (460-language.ts): texts made by scripts written again */
  languageChanged: [];
}
type HookName = keyof Hooks;
const handlers: { [K in HookName]?: ((...a: Hooks[K]) => void)[] } = {};
/** Runs fn at the moment name */
export function on<K extends HookName>(name: K, fn: (...a: Hooks[K]) => void) {
  ((handlers[name] ??= []) as ((...a: Hooks[K]) => void)[]).push(fn);
}
/** Runs the handlers of the moment name, in the order they were added */
export function emit<K extends HookName>(name: K, ...a: Hooks[K]) {
  (handlers[name] as ((...a: Hooks[K]) => void)[] | undefined)?.forEach(fn => fn(...a));
}
