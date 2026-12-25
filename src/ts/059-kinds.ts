// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of the settings =================
   The lists the settings choose from (the kinds of controller, the sections of the settings panel, the systems of the
   panel Norms and singular values, the kinds of design task) and the most items of their lists, apart from the
   settings themselves (060-state.ts), so that the files that only need a kind do not depend on the settings. */
/** The most parameters of the set of plants */
export const MAX_RANGES = 2;
/** The most factors of a varied parameter */
export const MAX_FACTORS = 8;
/** The sections of the settings (the cards; one shown at a time, chosen in the menu System setup) */
export const CARD_KEYS = ['plant', 'controller', 'uncertainty', 'spec', 'interval', 'simulation'] as const;
export type CardKey = (typeof CARD_KEYS)[number];
/** The systems whose norms the panel Norms and singular values shows */
export const NORM_SYSTEMS = ['G', 'L', 'S', 'T', 'KS', 'SI', 'TI'] as const;
export type NormSys = (typeof NORM_SYSTEMS)[number];
/** The kinds of design task (060 keeps the kind and number; 092 makes the task) */
export const TASK_KINDS = ['none', 'twoinertia', 'lagdelay'] as const;
export type TaskKind = (typeof TASK_KINDS)[number];
/** The kinds of controller */
export const CTRL_KINDS = ['pid', 'mixsyn', 'decouple', 'shape', 'hinfls'] as const;
export type CtrlKind = (typeof CTRL_KINDS)[number];
