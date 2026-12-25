// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The Markdown of the user manual (docs/manual/manual.<lang>.md) as HTML, for the page (the dialog of the manual) and
// for the generated table of contents. Only what the manual uses: headings (with the ids GitHub gives them),
// paragraphs, lists (one level, - or 1.), tables (\| for a bar in a cell), block quotes, **bold**, *italic*, `code`, [links](…) and images.
// In the page, images are left out (the page stays one small file) and a link to another file becomes its text.

/** The id GitHub gives a heading */
export const slug = (text: string): string =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The inline marks of a line of text */
function inline(text: string, page: boolean): string {
  const codes: string[] = [];
  let s = text.replace(/`([^`]+)`/g, (_, c: string) => `\u0000${codes.push(c) - 1}\u0000`);
  s = esc(s)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt: string, src: string) =>
      page ? '' : `<img src="${src}" alt="${alt}">`,
    )
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t: string, href: string) =>
      href.startsWith('#') || /^https?:/.test(href)
        ? `<a href="${href}"${href.startsWith('#') ? '' : ' target="_blank" rel="noopener"'}>${t}</a>`
        : page
          ? t
          : `<a href="${href}">${t}</a>`,
    )
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => `<code>${esc(codes[Number(i)])}</code>`);
}

/** The HTML of a Markdown text (page: for the page, without images and links to other files) */
export function mdToHtml(md: string, page = true): string {
  const lines = md.replace(/<!--[\s\S]*?-->/g, '').split('\n'),
    out: string[] = [];
  let i = 0;
  const para: string[] = [];
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '), page)}</p>`);
    para.length = 0;
  };
  while (i < lines.length) {
    const line = lines[i];
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      flush();
      const n = h[1].length;
      out.push(`<h${n} id="${esc(slug(h[2]))}">${inline(h[2], page)}</h${n}>`);
      i++;
    } else if (/^\s*$/.test(line)) {
      flush();
      i++;
    } else if (/^\|/.test(line)) {
      flush();
      const rows: string[][] = [];
      while (i < lines.length && /^\|/.test(lines[i])) {
        if (!/^\|[\s:|-]+\|$/.test(lines[i]))
          rows.push(
            lines[i]
              .replace(/^\||\|$/g, '')
              .replace(/\\\|/g, '\u0001')
              .split('|')
              .map(c => c.trim().replace(/\u0001/g, '|')),
          );
        i++;
      }
      const [head, ...body] = rows;
      out.push(
        `<table><tr>${head.map(c => `<th>${inline(c, page)}</th>`).join('')}</tr>${body
          .map(r => `<tr>${r.map(c => `<td>${inline(c, page).replace(/&lt;br&gt;/g, '<br>')}</td>`).join('')}</tr>`)
          .join('')}</table>`,
      );
    } else if (/^\s*(-|\d+\.)\s/.test(line)) {
      flush();
      const ordered = /^\s*\d+\./.test(line),
        items: string[] = [];
      while (i < lines.length && /^\s*(-|\d+\.)\s/.test(lines[i])) {
        let item = lines[i].replace(/^\s*(-|\d+\.)\s+/, '');
        i++;
        // the following lines of an item, indented
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*(-|\d+\.)\s/.test(lines[i]))
          item += ' ' + lines[i++].trim();
        items.push(`<li>${inline(item, page)}</li>`);
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.join('')}</${tag}>`);
    } else if (/^>/.test(line)) {
      flush();
      const q: string[] = [];
      while (i < lines.length && /^>/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote><p>${inline(q.join(' '), page)}</p></blockquote>`);
    } else {
      para.push(line.trim());
      i++;
    }
  }
  flush();
  return out.join('\n');
}
