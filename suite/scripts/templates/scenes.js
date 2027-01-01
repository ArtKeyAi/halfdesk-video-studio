// Video Studio's motion scene templates. Each builds its DOM on the stage and its moves on the timeline.
// Laws (adapted from bang-motion, MIT): one continuous scene, text that lives in it, never a slide; deterministic or
// dead: every frame is a function of t. Colours, the font and the logo come from the brand kit, never from props.
(() => {
  const { el, words, fit, scene } = window.Studio;

  /** The area text may use: away from the platform's buttons and captions in 9:16, a title-safe margin in 16:9. */
  function safe(ctx) {
    if (ctx.portrait) return { top: ctx.height * 0.14, bottom: ctx.height * 0.24, side: ctx.width * 0.08 };
    return { top: ctx.height * 0.08, bottom: ctx.height * 0.1, side: ctx.width * 0.07 };
  }

  function frame(root, ctx, className = '') {
    const s = safe(ctx);
    const box = el('div', `layer ${className}`, null, root);
    box.style.padding = `${s.top}px ${s.side}px ${s.bottom}px`;
    return box;
  }

  /** A slow drift in the background, so a text scene is never a still. */
  function backdrop(root, ctx, tl, duration) {
    if (ctx.transparent) return;
    const ring = el('div', 'backdrop-ring', null, root);
    const size = Math.max(ctx.width, ctx.height) * 0.9;
    Object.assign(ring.style, { width: `${size}px`, height: `${size}px`, left: `${ctx.width * 0.45}px`, top: `${-size * 0.35}px` });
    tl.tween(ring, { x: [0, -ctx.width * 0.06], y: [0, ctx.height * 0.03], rotate: [0, 8] }, 0, Math.max(duration, 1), 'linear');
  }

  function logo(root, ctx, tl, at = 0) {
    if (!ctx.brand.logoUrl) return null;
    const img = el('img', 'brand-logo', null, root);
    img.src = ctx.brand.logoUrl;
    const s = safe(ctx);
    const h = Math.round(Math.min(ctx.width, ctx.height) * 0.06);
    Object.assign(img.style, { height: `${h}px`, left: `${s.side}px`, top: `${ctx.portrait ? s.top * 0.55 : s.top}px` });
    tl.tween(img, { opacity: [0, 1] }, at, 0.4, 'easeOutCubic');
    return img;
  }

  // An opening title or a chapter card.
  scene('title', (root, props, tl, ctx) => {
    const box = frame(root, ctx, 'title-card');
    const bar = el('div', 'bar', null, box);
    const h1 = el('h1', null, props.title ?? 'Untitled', box);
    const sub = props.subtitle ? el('p', null, props.subtitle, box) : null;
    const s = safe(ctx);
    const width = ctx.width - s.side * 2;
    const size = fit(h1, { min: 40, max: ctx.portrait ? 150 : 140, width, height: (ctx.height - s.top - s.bottom) * 0.6 });
    if (sub) {
      fit(sub, { min: 22, max: Math.round(size * 0.36), width, height: ctx.height * 0.16 });
      sub.style.marginTop = `${Math.round(size * 0.28)}px`;
    }
    const hold = props.hold ?? (props.seconds ? Math.max(0.4, props.seconds - 1.35) : 2.2);
    const out = 0.9 + hold;
    const total = out + (props.exit === false ? 0 : 0.45);
    backdrop(root, ctx, tl, total);
    logo(root, ctx, tl, 0.2);
    tl.tween(bar, { scaleX: [0, 1] }, 0, 0.5, 'easeOutQuint');
    tl.stagger(words(h1), { y: [ctx.height * 0.05, 0], opacity: [0, 1] }, 0.12, 0.7, 0.07, 'easeOutQuint');
    if (sub) tl.tween(sub, { y: [24, 0], opacity: [0, 1] }, 0.55, 0.6, 'easeOutCubic');
    if (props.exit !== false) tl.tween(box, { y: [0, -ctx.height * 0.03], opacity: [1, 0] }, out, 0.45, 'easeInCubic');
    tl.hold(total);
  });

  // Kinetic words: the script's words pop in on their own beat, a few to a screen, with key words marked.
  // props.words: [{ text, start }] in seconds (from the voice), or props.text with props.duration to spread it.
  scene('kinetic', (root, props, tl, ctx) => {
    let list = props.words;
    if (!list) {
      const parts = String(props.text ?? '').split(/\s+/).filter(Boolean);
      const total = props.duration ?? Math.max(2, parts.length * 0.32);
      const step = total / Math.max(parts.length, 1);
      list = parts.map((text, i) => ({ text, start: i * step }));
    }
    const end = props.duration ?? (list.length ? list[list.length - 1].start + 0.9 : 1);
    backdrop(root, ctx, tl, end);
    const box = el('div', 'layer kinetic', null, root);
    const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');
    const emphasis = new Set((props.emphasis ?? []).map(norm));
    const perScreen = props.perScreen ?? (ctx.portrait ? 3 : 5);
    const screens = [];
    let current = [];
    list.forEach((word, i) => {
      current.push(word);
      if (current.length >= perScreen || /[.!?…]["')]?$/.test(word.text) || i === list.length - 1) {
        screens.push(current);
        current = [];
      }
    });
    const s = safe(ctx);
    screens.forEach((group, n) => {
      const screen = el('div', 'screen', null, box);
      screen.style.padding = `${s.top}px ${s.side}px ${s.bottom}px`;
      const line = el('div', 'line', null, screen);
      const spans = group.map((word) => {
        const span = el('span', 'w', word.text, line);
        line.appendChild(document.createTextNode(' '));
        if (emphasis.has(norm(word.text))) span.classList.add('em');
        return span;
      });
      fit(line, { min: 48, max: ctx.portrait ? 170 : 150, width: ctx.width - s.side * 2, height: (ctx.height - s.top - s.bottom) * 0.8 });
      const start = group[0].start;
      const next = n + 1 < screens.length ? screens[n + 1][0].start : end;
      if (!(props.open && n === 0)) tl.set(screen, { opacity: 0 }, 0);
      tl.set(screen, { opacity: 1 }, props.open && n === 0 ? 0 : start);
      if (!(props.open && n === 0)) spans.forEach((span, i) => tl.tween(span, { y: [ctx.height * 0.025, 0], scale: [0.7, 1], opacity: [0, 1] }, group[i].start, 0.3, 'easeOutBack'));
      if (n + 1 < screens.length) tl.tween(screen, { opacity: [1, 0], scale: [1, 0.97] }, Math.max(start + 0.05, next - 0.1), 0.1, 'easeInQuad');
    });
    tl.hold(end);
  });

  // A name, a place or a number on a panel, over footage (render with transparent: true).
  scene('lower-third', (root, props, tl, ctx) => {
    const s = safe(ctx);
    const panel = el('div', 'lower-third', null, root);
    const accent = el('div', 'lt-accent', null, panel);
    const text = el('div', 'lt-text', null, panel);
    const name = el('div', 'lt-name', props.name ?? '', text);
    const role = props.role ? el('div', 'lt-role', props.role, text) : null;
    const base = Math.round(Math.min(ctx.width, ctx.height) * (ctx.portrait ? 0.062 : 0.05));
    name.style.fontSize = `${base}px`;
    if (role) role.style.fontSize = `${Math.round(base * 0.56)}px`;
    panel.style.left = `${s.side}px`;
    panel.style.maxWidth = `${ctx.width - s.side * 2}px`;
    if (ctx.portrait) panel.style.top = `${ctx.height * 0.6}px`;
    else panel.style.bottom = `${s.bottom + ctx.height * 0.04}px`;
    accent.style.width = `${Math.max(6, Math.round(base * 0.12))}px`;
    const hold = props.seconds ?? 4;
    tl.tween(panel, { reveal: [0, 1] }, 0, 0.5, 'easeOutQuint');
    tl.tween(accent, { scaleY: [0, 1] }, 0.05, 0.4, 'easeOutCubic');
    tl.tween(name, { y: [base * 0.6, 0], opacity: [0, 1] }, 0.18, 0.45, 'easeOutCubic');
    if (role) tl.tween(role, { y: [base * 0.4, 0], opacity: [0, 1] }, 0.3, 0.45, 'easeOutCubic');
    tl.tween(panel, { reveal: [1, 0], opacity: [1, 0] }, hold - 0.4, 0.4, 'easeInCubic');
    tl.hold(hold);
  });

  // A real, sourced quote, and who said it.
  scene('quote', (root, props, tl, ctx) => {
    const box = frame(root, ctx, 'quote');
    const mark = el('div', 'quote-mark', '“', box);
    const q = el('blockquote', null, props.quote ?? '', box);
    const by = props.by ? el('div', 'quote-by', `— ${props.by}`, box) : null;
    const s = safe(ctx);
    const size = fit(q, { min: 36, max: ctx.portrait ? 92 : 84, width: ctx.width - s.side * 2, height: (ctx.height - s.top - s.bottom) * 0.62 });
    mark.style.fontSize = `${size * 2.4}px`;
    if (by) by.style.fontSize = `${Math.round(size * 0.45)}px`;
    const spans = words(q);
    const readTime = Math.max(2.5, spans.length * 0.28);
    const total = props.seconds ?? readTime + 1.6;
    backdrop(root, ctx, tl, total);
    tl.tween(mark, { y: [-size * 0.4, 0], opacity: [0, 1] }, 0, 0.6, 'easeOutBack');
    tl.stagger(spans, { opacity: [0.08, 1] }, 0.25, 0.35, Math.min(0.12, (readTime * 0.6) / spans.length), 'easeOutCubic');
    if (by) tl.tween(by, { x: [-30, 0], opacity: [0, 1] }, 0.25 + Math.min(readTime * 0.6, spans.length * 0.12) + 0.2, 0.5, 'easeOutCubic');
    tl.tween(box, { opacity: [1, 0] }, total - 0.35, 0.35, 'easeInCubic');
    tl.hold(total);
  });

  // Three to five points, each arriving in turn; the earlier ones step back.
  scene('list', (root, props, tl, ctx) => {
    const items = (props.items ?? []).slice(0, 6);
    const box = frame(root, ctx, 'list');
    const s = safe(ctx);
    const title = props.title ? el('h2', null, props.title, box) : null;
    const ul = el('ol', null, null, box);
    const rows = items.map((item, i) => {
      const li = el('li', null, null, ul);
      el('span', 'list-n', String(i + 1), li);
      el('span', 'list-t', item, li);
      return li;
    });
    const height = ctx.height - s.top - s.bottom;
    const size = fit(ul, { min: 30, max: ctx.portrait ? 84 : 72, width: ctx.width - s.side * 2, height: height * (title ? 0.72 : 0.92) });
    if (title) fit(title, { min: 30, max: Math.round(size * 1.3), width: ctx.width - s.side * 2, height: height * 0.2 });
    const each = props.each ?? 1.6;
    const total = props.seconds ?? 0.6 + items.length * each + 1.2;
    backdrop(root, ctx, tl, total);
    if (title) tl.tween(title, { y: [30, 0], opacity: [0, 1] }, 0, 0.5, 'easeOutCubic');
    rows.forEach((row, i) => {
      const at = 0.5 + i * each;
      tl.tween(row, { x: [-ctx.width * 0.04, 0], opacity: [0, 1] }, at, 0.45, 'easeOutQuint');
      if (i + 1 < rows.length) tl.tween(row, { opacity: [1, 0.38] }, at + each, 0.3, 'easeOutCubic');
    });
    tl.tween(box, { opacity: [1, 0] }, total - 0.35, 0.35, 'easeInCubic');
    tl.hold(total);
  });

  // One number that matters, counting up, with its source (required: no unsourced numbers on screen).
  scene('stat', (root, props, tl, ctx) => {
    const box = frame(root, ctx, 'stat center');
    const inner = el('div', 'stat-inner', null, box);
    const value = el('div', 'stat-value', String(props.value ?? ''), inner);
    const label = el('div', 'stat-label', props.label ?? '', inner);
    const source = el('div', 'stat-source', props.source ? `Source: ${props.source}` : 'Source needed', inner);
    const s = safe(ctx);
    const size = fit(value, { min: 80, max: ctx.portrait ? 300 : 260, width: ctx.width - s.side * 2, height: (ctx.height - s.top - s.bottom) * 0.45 });
    label.style.fontSize = `${Math.round(size * 0.24)}px`;
    source.style.fontSize = `${Math.max(18, Math.round(size * 0.11))}px`;
    const m = /^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/.exec(String(props.value ?? ''));
    const total = props.seconds ?? 3.6;
    backdrop(root, ctx, tl, total);
    if (m) {
      const [, pre, num, post] = m;
      const target = parseFloat(num.replace(/,/g, ''));
      const decimals = (num.split('.')[1] ?? '').length;
      const grouped = num.includes(',');
      tl.call((p) => {
        const n = target * p;
        const shown = grouped ? n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : n.toFixed(decimals);
        value.textContent = `${pre}${shown}${post}`;
      }, 0.15, 1.2, 'easeOutExpo');
    }
    tl.tween(value, { scale: [0.86, 1], opacity: [0, 1] }, 0, 0.5, 'easeOutBack');
    tl.tween(label, { y: [20, 0], opacity: [0, 1] }, 0.6, 0.5, 'easeOutCubic');
    tl.tween(source, { opacity: [0, 0.75] }, 1.0, 0.5, 'easeOutCubic');
    tl.tween(box, { opacity: [1, 0] }, total - 0.3, 0.3, 'easeInCubic');
    tl.hold(total);
  });

  // One or two words that land hard: full frame, or over footage (transparent).
  scene('callout', (root, props, tl, ctx) => {
    const box = frame(root, ctx, 'callout center');
    const word = el('div', 'callout-text', props.text ?? '', box);
    const line = el('div', 'callout-line', null, box);
    const s = safe(ctx);
    const size = fit(word, { min: 60, max: ctx.portrait ? 220 : 200, width: ctx.width - s.side * 2, height: (ctx.height - s.top - s.bottom) * 0.5 });
    line.style.height = `${Math.max(8, Math.round(size * 0.08))}px`;
    line.style.width = `${Math.min(ctx.width - s.side * 2, word.scrollWidth)}px`;
    const total = props.seconds ?? 1.8;
    tl.tween(word, { scale: [1.35, 1], opacity: [0, 1], rotate: [-3, 0] }, 0, 0.35, 'easeOutBack');
    tl.tween(line, { scaleX: [0, 1] }, 0.25, 0.35, 'easeOutQuint');
    tl.tween(box, { opacity: [1, 0] }, total - 0.25, 0.25, 'easeInCubic');
    tl.hold(total);
  });

  // This vs that: before and after, side by side (16:9) or stacked (9:16).
  scene('compare', (root, props, tl, ctx) => {
    const box = frame(root, ctx, `compare ${ctx.portrait ? 'stacked' : ''}`);
    const make = (text, label, side) => {
      const half = el('div', `half ${side}`, null, box);
      if (label) el('div', 'half-label', label, half);
      el('div', 'half-text', text ?? '', half);
      return half;
    };
    const left = make(props.left, props.leftLabel ?? 'Before', 'left');
    const right = make(props.right, props.rightLabel ?? 'After', 'right');
    const s = safe(ctx);
    const w = ctx.portrait ? ctx.width - s.side * 2 : (ctx.width - s.side * 2) / 2 - 24;
    const h = ctx.portrait ? (ctx.height - s.top - s.bottom) / 2 - 24 : (ctx.height - s.top - s.bottom) * 0.8;
    for (const half of [left, right]) {
      const text = half.querySelector('.half-text');
      const size = fit(text, { min: 30, max: 110, width: w - 48, height: h * 0.7 });
      const label = half.querySelector('.half-label');
      if (label) label.style.fontSize = `${Math.max(18, Math.round(size * 0.42))}px`;
    }
    const total = props.seconds ?? 4.2;
    backdrop(root, ctx, tl, total);
    tl.tween(left, { reveal: [0, 1], opacity: [0, 1] }, 0, 0.55, 'easeOutQuint');
    tl.tween(right, { reveal: [0, 1], opacity: [0, 1] }, 1.2, 0.55, 'easeOutQuint');
    tl.tween(left, { opacity: [1, 0.45] }, 1.3, 0.4, 'easeOutCubic');
    tl.tween(box, { opacity: [1, 0] }, total - 0.3, 0.3, 'easeInCubic');
    tl.hold(total);
  });

  // The last seconds: what to watch next. In 16:9 it leaves room for YouTube's end-screen elements on the right.
  scene('end-screen', (root, props, tl, ctx) => {
    const box = frame(root, ctx, `end-screen ${ctx.portrait ? 'portrait' : ''}`);
    const text = el('div', 'end-text', null, box);
    const title = el('h2', null, props.title ?? 'Thanks for watching', text);
    const cta = props.cta ? el('p', null, props.cta, text) : null;
    const s = safe(ctx);
    const width = ctx.portrait ? ctx.width - s.side * 2 : (ctx.width - s.side * 2) * 0.42;
    text.style.width = `${width}px`;
    const size = fit(title, { min: 36, max: ctx.portrait ? 120 : 96, width, height: (ctx.height - s.top - s.bottom) * 0.45 });
    if (cta) cta.style.fontSize = `${Math.round(size * 0.38)}px`;
    const total = props.seconds ?? (ctx.portrait ? 3 : 8);
    backdrop(root, ctx, tl, total);
    logo(root, ctx, tl, 0.1);
    tl.tween(title, { y: [30, 0], opacity: [0, 1] }, 0.1, 0.6, 'easeOutQuint');
    if (cta) tl.tween(cta, { y: [20, 0], opacity: [0, 1] }, 0.4, 0.5, 'easeOutCubic');
    if (!ctx.portrait) {
      // Where YouTube's end-screen video and subscribe elements usually go (16:9): kept empty, softly framed.
      const slots = el('div', 'end-slots', null, box);
      const video = el('div', 'slot video', null, slots);
      const video2 = el('div', 'slot video', null, slots);
      const sub = el('div', 'slot round', null, slots);
      tl.stagger([video, video2, sub], { opacity: [0, 1], scale: [0.94, 1] }, 0.3, 0.5, 0.12, 'easeOutCubic');
    }
    tl.hold(total);
  });

  // The brand's intro: the logo or the channel's name, in about two and a half seconds.
  scene('intro', (root, props, tl, ctx) => {
    const box = frame(root, ctx, 'intro center');
    const inner = el('div', 'intro-inner', null, box);
    let mark = null;
    if (ctx.brand.logoUrl) {
      mark = el('img', 'intro-logo', null, inner);
      mark.src = ctx.brand.logoUrl;
      mark.style.height = `${Math.round(Math.min(ctx.width, ctx.height) * 0.18)}px`;
    }
    const name = el('div', 'intro-name', props.name ?? ctx.brand.name ?? '', inner);
    const s = safe(ctx);
    const size = fit(name, { min: 40, max: ctx.portrait ? 120 : 110, width: ctx.width - s.side * 2, height: ctx.height * 0.18 });
    const line = el('div', 'intro-line', null, inner);
    line.style.width = `${Math.min(ctx.width - s.side * 2, name.scrollWidth * 1.1)}px`;
    line.style.height = `${Math.max(6, Math.round(size * 0.08))}px`;
    line.style.marginTop = `${Math.round(size * 0.35)}px`;
    const total = props.seconds ?? 2.6;
    if (mark) tl.tween(mark, { scale: [0.8, 1], opacity: [0, 1] }, 0, 0.6, 'easeOutBack');
    tl.stagger(words(name), { y: [40, 0], opacity: [0, 1] }, mark ? 0.3 : 0.05, 0.55, 0.06, 'easeOutQuint');
    tl.tween(line, { scaleX: [0, 1] }, 0.45, 0.6, 'easeInOutCubic');
    tl.tween(inner, { opacity: [1, 0], scale: [1, 1.04] }, total - 0.4, 0.4, 'easeInCubic');
    tl.hold(total);
  });

  // A thumbnail: one to four big words over a frame or a photo, with the key word in the accent colour.
  // props: { text, layout: left | right | center | brand, image (file URL) }. Leaves its measurements on window.__thumb.
  scene('thumbnail', (root, props, tl, ctx) => {
    const page = ctx.brand.look === 'editorial';
    const layout = page ? (props.image ? 'page' : 'page plain') : ['left', 'right', 'center'].includes(props.layout) && props.image ? props.layout : props.image ? 'left' : 'brand';
    const box = el('div', `thumb ${layout}`, null, root);
    if (props.image) {
      const img = el('img', 'thumb-img', null, box);
      img.src = props.image;
      if (layout === 'left') img.style.objectPosition = '70% center';
      if (layout === 'right') img.style.objectPosition = '30% center';
      if (page) {
        // A card on the white page: under the words on a tall cover, beside them (and off the edge) on a wide one.
        const tall = ctx.height >= ctx.width;
        const m = Math.round(Math.min(ctx.width, ctx.height) * 0.07);
        const flip = props.layout === 'right';
        Object.assign(img.style, tall
          ? { left: `${m}px`, top: `${ctx.height * 0.42}px`, width: `${ctx.width - m * 2}px`, height: `${ctx.height * (ctx.portrait ? 0.44 : 0.5)}px` }
          : { left: flip ? `${-m}px` : `${ctx.width * 0.52}px`, top: `${m}px`, width: `${ctx.width * 0.48 + m}px`, height: `${ctx.height - m * 2}px` });
      }
    }
    el('div', 'thumb-scrim', null, box);
    const text = el('div', 'thumb-text', null, box);
    // The words sit in a block inside the flex box, so they keep their spaces and wrap.
    const block = el('div', 'thumb-words', null, text);
    // *Starred* marks the words to light; else the longest word does.
    const raw = String(props.text ?? '').trim();
    const plain = raw.replace(/\*/g, '');
    const parts = plain.split(/\s+/).filter(Boolean);
    const longest = [...parts].sort((a, b) => b.length - a.length)[0] ?? '';
    const pieces = /\*[^*]+\*/.test(raw) ? raw.split(/(\*[^*]+\*)/) : plain.split(new RegExp(`(${longest.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`)).map((piece, i) => (i === 1 ? `*${piece}*` : piece));
    for (const piece of pieces.filter(Boolean)) {
      const lit = piece.startsWith('*') && piece.endsWith('*') && piece.length > 2;
      if (lit) el('span', 'hl', piece.slice(1, -1), block);
      else block.appendChild(document.createTextNode(piece.replace(/\*/g, '')));
    }
    const margin = Math.round(Math.min(ctx.width, ctx.height) * 0.07);
    const width = layout === 'center' || layout === 'brand' ? ctx.width - margin * 2 : ctx.width * 0.56;
    Object.assign(text.style, { width: `${width}px`, top: `${margin}px`, bottom: `${margin}px`, display: 'flex', alignItems: 'center' });
    if (layout === 'right') text.style.right = `${margin}px`;
    else text.style.left = `${margin}px`;
    if (page && props.image) {
      if (ctx.height >= ctx.width) Object.assign(text.style, { width: `${ctx.width - margin * 2}px`, bottom: 'auto', height: `${ctx.height * 0.42 - margin * 2}px`, alignItems: 'flex-end' });
      else Object.assign(text.style, { width: `${ctx.width * 0.52 - margin * 2}px`, left: props.layout === 'right' ? `${ctx.width * 0.48 + margin}px` : `${margin}px` });
    }
    if (page && !props.image) Object.assign(text.style, { width: `${ctx.width - margin * 2}px`, left: `${margin}px` });
    if (layout === 'center' || layout === 'brand') {
      text.style.justifyContent = 'center';
      text.style.textAlign = 'center';
    }
    if (layout === 'right') {
      text.style.justifyContent = 'flex-end';
      text.style.textAlign = 'right';
    }
    // The words fill their side: sized in a block, then placed.
    const measure = el('div', page ? 'thumb-text on-page' : 'thumb-text', plain, root);
    const room = page ? parseFloat(text.style.width) : width;
    const depth = page && props.image && ctx.height >= ctx.width ? ctx.height * 0.42 - margin * 2 : (ctx.height - margin * 2) * (ctx.portrait ? 0.5 : 0.86);
    Object.assign(measure.style, { position: 'absolute', visibility: 'hidden', width: `${room}px`, display: 'block' });
    const size = fit(measure, { min: 40, max: ctx.portrait ? 260 : 220, width: room, height: depth });
    measure.remove();
    text.style.fontSize = `${size}px`;
    if (ctx.brand.logoUrl && !page) {
      const logo = el('img', 'thumb-logo', null, box);
      logo.src = ctx.brand.logoUrl;
      const h = Math.round(Math.min(ctx.width, ctx.height) * 0.09);
      Object.assign(logo.style, { height: `${h}px`, top: `${margin * 0.6}px`, [layout === 'right' ? 'left' : 'right']: `${margin * 0.6}px` });
    }
    tl.hold(0.04);
    window.__thumb = () => {
      const range = document.createRange();
      range.selectNodeContents(block);
      const rects = [...range.getClientRects()];
      const left = Math.min(...rects.map((r) => r.left));
      const top = Math.min(...rects.map((r) => r.top));
      const right = Math.max(...rects.map((r) => r.right));
      const bottom = Math.max(...rects.map((r) => r.bottom));
      return { fontSize: size, words: parts.length, box: { x: left, y: top, w: right - left, h: bottom - top }, color: getComputedStyle(text).color, layout };
    };
  });
})();
