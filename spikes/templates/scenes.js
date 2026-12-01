// Video Studio's motion scene templates. Each builds its DOM on the stage and its moves on the timeline.
// Rules (from bang-motion's laws, MIT): one continuous scene, text that lives in it, no slides; deterministic or dead.
(() => {
  const { el, words, fit, scene } = window.Studio;

  // A title card: an accent bar wipes in, the title rises word by word, the subtitle follows, then it all leaves.
  scene('title', (root, props, tl, ctx) => {
    const card = el('div', 'layer title-card', null, root);
    const bar = el('div', 'bar', null, card);
    const h1 = el('h1', null, props.title ?? 'Untitled', card);
    const sub = props.subtitle ? el('p', null, props.subtitle, card) : null;
    const maxWidth = ctx.width * 0.82;
    fit(h1, { min: 40, max: ctx.portrait ? 150 : 140, width: maxWidth, height: ctx.height * 0.42 });
    if (sub) fit(sub, { min: 22, max: Math.round(parseFloat(h1.style.fontSize) * 0.34), width: maxWidth, height: ctx.height * 0.16 });
    const hold = props.hold ?? 2.2;
    tl.tween(bar, { scaleX: [0, 1] }, 0, 0.5, 'easeOutQuint');
    tl.stagger(words(h1), { y: [ctx.height * 0.06, 0], opacity: [0, 1] }, 0.12, 0.7, 0.07, 'easeOutQuint');
    if (sub) tl.tween(sub, { y: [24, 0], opacity: [0, 1] }, 0.55, 0.6, 'easeOutCubic');
    const out = 0.9 + hold;
    if (props.exit !== false) tl.tween(card, { y: [0, -ctx.height * 0.04], opacity: [1, 0] }, out, 0.45, 'easeInCubic');
    tl.hold(out + (props.exit !== false ? 0.45 : 0));
  });

  // Kinetic words: the script's words pop in on their own beat, a few to a screen, with key words marked.
  // props.words: [{ text, start }] in seconds (from the voice), or props.text with props.duration to spread it.
  scene('kinetic', (root, props, tl, ctx) => {
    const box = el('div', 'layer kinetic', null, root);
    let list = props.words;
    if (!list) {
      const parts = String(props.text ?? '').split(/\s+/).filter(Boolean);
      const total = props.duration ?? Math.max(2, parts.length * 0.32);
      const step = total / Math.max(parts.length, 1);
      list = parts.map((text, i) => ({ text, start: i * step }));
    }
    const emphasis = new Set((props.emphasis ?? []).map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '')));
    const perScreen = props.perScreen ?? (ctx.portrait ? 3 : 5);
    const screens = [];
    let currentScreen = [];
    list.forEach((word, i) => {
      currentScreen.push(word);
      const sentenceEnd = /[.!?…]$/.test(word.text);
      if (currentScreen.length >= perScreen || sentenceEnd || i === list.length - 1) {
        screens.push(currentScreen);
        currentScreen = [];
      }
    });
    const end = props.duration ?? (list.length ? list[list.length - 1].start + 0.9 : 1);
    screens.forEach((group, s) => {
      const screen = el('div', 'screen', null, box);
      const line = el('div', 'line', null, screen);
      const spans = group.map((word) => {
        const span = el('span', 'w', word.text, line);
        line.appendChild(document.createTextNode(' '));
        if (emphasis.has(word.text.toLowerCase().replace(/[^\p{L}\p{N}']/gu, ''))) span.classList.add('em');
        return span;
      });
      fit(line, { min: 48, max: ctx.portrait ? 170 : 150, width: ctx.width * 0.84, height: ctx.height * (ctx.portrait ? 0.4 : 0.5) });
      const start = group[0].start;
      const next = s + 1 < screens.length ? screens[s + 1][0].start : end;
      tl.set(screen, { opacity: 0 }, 0);
      tl.set(screen, { opacity: 1 }, start);
      spans.forEach((span, i) => {
        tl.tween(span, { y: [ctx.height * 0.03, 0], scale: [0.72, 1], opacity: [0, 1] }, group[i].start, 0.32, 'easeOutBack');
      });
      if (s + 1 < screens.length) tl.tween(screen, { opacity: [1, 0], scale: [1, 0.96] }, Math.max(start, next - 0.1), 0.1, 'easeInQuad');
    });
    tl.hold(end);
  });
})();
