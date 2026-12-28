// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Languages: the languages of the page =================
   The one list of the languages, in the order of the language menu (the dictionary src/i18n.json has an entry for
   each language but English). tag: lang attribute; name: its name in the menu; font: the font of the plots */
export const LANGUAGES = {
  ja: { tag: 'ja', name: '日本語', font: '"Noto Sans JP",sans-serif' },
  en: { tag: 'en', name: 'English', font: '"Noto Sans JP",sans-serif' },
  zh: { tag: 'zh-Hans', name: '中文（简体）', font: '"Noto Sans SC","Noto Sans JP",sans-serif' },
  ko: { tag: 'ko', name: '한국어', font: '"Noto Sans KR","Noto Sans JP",sans-serif' },
  th: { tag: 'th', name: 'ไทย', font: '"Noto Sans Thai","Noto Sans JP",sans-serif' },
  fr: { tag: 'fr', name: 'Français', font: '"Noto Sans JP",sans-serif' },
  de: { tag: 'de', name: 'Deutsch', font: '"Noto Sans JP",sans-serif' },
  es: { tag: 'es', name: 'Español', font: '"Noto Sans JP",sans-serif' },
  pt: { tag: 'pt', name: 'Português', font: '"Noto Sans JP",sans-serif' },
  ru: { tag: 'ru', name: 'Русский', font: '"Noto Sans JP",sans-serif' },
} as const satisfies Record<string, { tag: string; name: string; font: string }>;
