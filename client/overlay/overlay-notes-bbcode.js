/*
 * Continues overlay-notes.js (the Notes card): a note's BBCode drawn as Steam's editor draws it, and
 * the editor's page written back as BBCode as Steam's writer does (sp.js). Published as
 * `window.__seOverlayCardsParts.notesBB` ({ render, written, nodeOf }), read by the card when it's made.
 */
((SE) => {
  const parts = (window.__seOverlayCardsParts ||= {});
  const { el } = SE;

  /* ---------- A note's BBCode drawn, as Steam's editor draws it (sp.js) ---------- */

  // An escaped [ ] or \ first, so `\\[b]` is a backslash and a tag: left as text, which text() unescapes the same way
  const TAG = /\\([[\]\\])|\[(\/?)([a-z0-9*]+)((?:[= ][^\]]*)?)\]/gi;
  const KINDS_OF = {
    p: 'p', h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h5', b: 'b', i: 'i', u: 'u', strike: 's', c: 'code',
    code: 'pre', list: 'ul', olist: 'ol', '*': 'li', url: 'a', color: 'span', bgcolor: 'span', br: 'br',
    img: 'img', cloudimg: 'img', video: 'span',
  };
  const KEPT = new Set(['img', 'cloudimg', 'video']); // written back as they were: the editor can't make them
  const EMPTY = new Set(['br', ...KEPT]); // nothing inside
  const LINES = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'b', 'i', 'u', 'strike', 'c', 'url', 'color', 'bgcolor']); // a line break is a <br>
  const COLOR = /^(?:#[0-9a-f]{3,8}|[a-z]+)$/i;
  const hexOf = (rgb) => `#${(rgb.match(/\d+/g) || []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
  const argsOf = (text) => {
    if (text.startsWith('=')) return { '': text.slice(1).replace(/^\x22(.*)\x22$/, '$1') };
    const args = {};
    for (const [, key, value] of text.matchAll(/(\w+)=\x22([^\x22]*)\x22/g)) args[key] = value;
    return args;
  };
  const nodeOf = (tag, kind, whole, rest) => {
    const args = argsOf(rest.trim());
    const link = tag === 'url' && /^https?:\/\//i.test(args['']);
    const node = el(tag === 'url' && !link ? 'span' : kind);
    if (rest) node.dataset.bbArgs = rest; // written back as it was (a line's alignment, a colour)
    if (/^(?:p|h\d)$/.test(tag) && /^(?:center|right|justify)$/.test(args.align)) node.style.textAlign = args.align;
    if (link) node.href = args[''];
    else if (tag === 'url') node.dataset.bbTag = 'url'; // another kind of address (steam://run/…): kept as written, not followed
    if (tag === 'color' || tag === 'bgcolor') {
      node.dataset.bbTag = tag;
      if (COLOR.test(args[''])) node.style[tag === 'color' ? 'color' : 'backgroundColor'] = args[''];
    }
    if (KEPT.has(tag)) {
      node.dataset.bb = `${whole}[/${tag}]`;
      node.contentEditable = 'false';
    }
    if (kind === 'img') {
      // A picture of the note's own is kept by Steam under /gamenotes/ (sp.js ResolveImageURL)
      const src = tag === 'cloudimg' ? `/gamenotes/${args.src}` : args.src || '';
      node.alt = '';
      if (/^(?:https?:\/\/|\/gamenotes\/)/i.test(src)) node.src = new URL(src, location.href).href; // whole, for the windows too
    }
    return node;
  };
  const render = (bb) => {
    const root = el('div');
    const stack = [{ tag: '', node: root }];
    const text = (part) => {
      const { tag, node } = stack.at(-1);
      const plain = part.replace(/\\([[\]\\])/g, '$1');
      if (tag === 'code') node.append(plain);
      else if (LINES.has(tag)) plain.split('\n').forEach((line, i) => node.append(...(i ? [el('br')] : []), ...(line ? [line] : [])));
      else if (plain.trim()) node.append(plain); // between blocks: only words
    };
    let at = 0;
    for (const match of bb.matchAll(TAG)) {
      if (match[1]) continue;
      text(bb.slice(at, match.index));
      at = match.index + match[0].length;
      const [whole, , closing, name, rest] = match;
      const tag = name.toLowerCase();
      if (!(tag in KINDS_OF)) {
        text(whole);
        continue;
      }
      if (closing) {
        const i = stack.findLastIndex((one) => one.tag === tag);
        if (i > 0) stack.length = i;
        continue;
      }
      // A list's item closes the one before it, as Steam writes them
      if (tag === '*') {
        const i = stack.findLastIndex((one) => ['*', 'list', 'olist'].includes(one.tag));
        if (i > 0 && stack[i].tag === '*') stack.length = i;
      }
      const node = nodeOf(tag, KINDS_OF[tag], whole, rest);
      stack.at(-1).node.append(node);
      if (!EMPTY.has(tag)) stack.push({ tag, node });
    }
    text(bb.slice(at));
    // An empty line holds its height, as the editor's do
    if (!root.firstChild) root.append(el('p'));
    for (const line of root.querySelectorAll('p, h1, h2, h3, h4, h5')) if (!line.firstChild) line.append(el('br'));
    return root;
  };

  /* ---------- The editor's page written back as BBCode, as Steam's writer does (sp.js) ---------- */

  const esc = (text) => text.replace(/ /g, ' ').replace(/(\\|\[)/g, '\\$1');
  const MARKS = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 'strike', STRIKE: 'strike', DEL: 'strike', CODE: 'c' };
  const BLOCKS = /^(?:P|DIV|H[1-5]|PRE|UL|OL|BLOCKQUOTE)$/;
  const inlineBB = (node) => {
    let out = '';
    for (const child of node.childNodes) {
      if (child.nodeType === 3) out += esc(child.data);
      else if (child.nodeType !== 1) continue;
      else if (child.dataset.bb) out += child.dataset.bb;
      else if (child.tagName === 'BR') out += child === node.lastChild ? '' : '\n'; // the last only holds an empty line open
      else {
        const inner = inlineBB(child);
        const mark = MARKS[child.tagName];
        const href = child.tagName === 'A' && child.getAttribute('href');
        const tag = child.dataset.bbTag;
        if (mark) out += inner && `[${mark}]${inner}[/${mark}]`;
        // What would end the tag's argument, as an address's own escapes
        else if (href && /^https?:\/\//i.test(href)) out += `[url=${href.replace(/[\]\x22\\ ]/g, encodeURIComponent)}]${inner}[/url]`;
        else if (tag) out += `[${tag}${child.dataset.bbArgs || ''}]${inner}[/${tag}]`;
        // Chromium's foreColor (styleWithCSS off)
        else if (child.tagName === 'FONT' && COLOR.test(child.getAttribute('color') || '')) out += inner && `[color=${child.getAttribute('color')}]${inner}[/color]`;
        // Chromium's hiliteColor: a span's background, as rgb()
        else if (child.tagName === 'SPAN' && child.style.backgroundColor) out += inner && `[bgcolor=${hexOf(child.style.backgroundColor)}]${inner}[/bgcolor]`;
        else out += inner; // Chromium's own spans, a block where a line was
      }
    }
    return out;
  };
  // A code block's text, its line breaks as new lines
  const codeText = (node) => [...node.childNodes].map((child) => (child.nodeName === 'BR' ? '\n' : child.nodeType === 1 ? codeText(child) : child.data)).join('');
  const blockBB = (node) => {
    const name = node.tagName;
    const args = node.dataset.bbArgs || '';
    if (/^H[1-5]$/.test(name)) return `[${name.toLowerCase()}${args}]${inlineBB(node)}[/${name.toLowerCase()}]`;
    if (name === 'PRE') return `[code]${esc(codeText(node).replace(/\n$/, ''))}[/code]`;
    if (name === 'UL' || name === 'OL') {
      const tag = name === 'UL' ? 'list' : 'olist';
      // A list Chromium's indent puts beside the items goes inside the item before it, as Steam keeps it
      return `[${tag}]${[...node.children].map((item) => (item.tagName === 'LI' ? `[*]${blocksBB(item)}` : blockBB(item))).join('')}[/${tag}]`;
    }
    return `[p${name === 'P' ? args : ''}]${inlineBB(node)}[/p]`;
  };
  // Blocks in order: words loose between them make a paragraph
  function blocksBB(parent) {
    let out = '';
    let loose = null;
    const flush = () => {
      if (loose && (loose.textContent.trim() || loose.querySelector('[data-bb]'))) out += `[p]${inlineBB(loose)}[/p]`;
      loose = null;
    };
    for (const child of parent.childNodes) {
      if (child.nodeType === 1 && BLOCKS.test(child.tagName)) {
        flush();
        out += blockBB(child);
      } else (loose ??= parent.ownerDocument.createElement('div')).append(child.cloneNode(true));
    }
    flush();
    return out;
  }
  // Steam's content and title: a note with nothing in it is saved empty, its name its first line
  const written = (page) => {
    const blank = !page.textContent.trim() && !page.querySelector('[data-bb]');
    return {
      content: blank ? '' : blocksBB(page),
      title: (page.firstElementChild || page).textContent.split('\n')[0].trim(),
    };
  };

  parts.notesBB = { render, written, nodeOf };
})(window.__se);
