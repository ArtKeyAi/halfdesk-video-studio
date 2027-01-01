// Video Studio's motion runtime: a tiny seekable timeline for HTML scenes, rendered frame by frame.
// Deterministic by design: nothing reads the clock or Math.random; every frame is a pure function of `t`.
// The easing functions are from Motion Canvas (MIT, https://github.com/motion-canvas/motion-canvas,
// packages/core/src/tweening/timingFunctions.ts), themselves from https://easings.net/. See THIRD_PARTY.md.
(() => {
  const ease = {
    linear: (v) => v,
    easeInSine: (v) => 1 - Math.cos((v * Math.PI) / 2),
    easeOutSine: (v) => Math.sin((v * Math.PI) / 2),
    easeInOutSine: (v) => -(Math.cos(Math.PI * v) - 1) / 2,
    easeInQuad: (v) => v * v,
    easeOutQuad: (v) => 1 - Math.pow(1 - v, 2),
    easeInOutQuad: (v) => (v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2),
    easeInCubic: (v) => v * v * v,
    easeOutCubic: (v) => 1 - Math.pow(1 - v, 3),
    easeInOutCubic: (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2),
    easeInQuart: (v) => v * v * v * v,
    easeOutQuart: (v) => 1 - Math.pow(1 - v, 4),
    easeInOutQuart: (v) => (v < 0.5 ? 8 * v * v * v * v : 1 - Math.pow(-2 * v + 2, 4) / 2),
    easeInQuint: (v) => v * v * v * v * v,
    easeOutQuint: (v) => 1 - Math.pow(1 - v, 5),
    easeInOutQuint: (v) => (v < 0.5 ? 16 * v * v * v * v * v : 1 - Math.pow(-2 * v + 2, 5) / 2),
    easeInExpo: (v) => (v === 0 ? 0 : Math.pow(2, 10 * v - 10)),
    easeOutExpo: (v) => (v === 1 ? 1 : 1 - Math.pow(2, -10 * v)),
    easeInOutExpo: (v) => (v === 0 ? 0 : v === 1 ? 1 : v < 0.5 ? Math.pow(2, 20 * v - 10) / 2 : (2 - Math.pow(2, -20 * v + 10)) / 2),
    easeInCirc: (v) => 1 - Math.sqrt(1 - Math.pow(v, 2)),
    easeOutCirc: (v) => Math.sqrt(1 - Math.pow(v - 1, 2)),
    easeInOutCirc: (v) => (v < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * v, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * v + 2, 2)) + 1) / 2),
    easeInBack: (v, s = 1.70158) => (s + 1) * v * v * v - s * v * v,
    easeOutBack: (v, s = 1.70158) => 1 + (s + 1) * Math.pow(v - 1, 3) + s * Math.pow(v - 1, 2),
    easeOutElastic: (v, s = 2.094395) => (v === 0 ? 0 : v === 1 ? 1 : Math.pow(2, -10 * v) * Math.sin((v * 10 - 0.75) * s) + 1),
    easeOutBounce: (v, n = 7.5625, d = 2.75) => {
      if (v < 1 / d) return n * v * v;
      if (v < 2 / d) return n * (v -= 1.5 / d) * v + 0.75;
      if (v < 2.5 / d) return n * (v -= 2.25 / d) * v + 0.9375;
      return n * (v -= 2.625 / d) * v + 0.984375;
    },
  };

  const REST = { x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, opacity: 1, blur: 0, reveal: 1, revealY: 1 };
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  function timeline() {
    const tracks = new Map(); // element -> prop -> segments
    const calls = [];
    let end = 0;
    const segmentsOf = (el, prop) => {
      if (!tracks.has(el)) tracks.set(el, new Map());
      const props = tracks.get(el);
      if (!props.has(prop)) props.set(prop, []);
      return props.get(prop);
    };
    const tl = {
      /** Animates props as [from, to] pairs between `at` and `at + dur` (seconds). */
      tween(el, props, at, dur = 0.6, easing = 'easeOutCubic') {
        if (!el) return tl;
        const fn = typeof easing === 'function' ? easing : ease[easing] ?? ease.easeOutCubic;
        for (const [prop, pair] of Object.entries(props)) {
          const [from, to] = Array.isArray(pair) ? pair : [REST[prop] ?? 0, pair];
          const list = segmentsOf(el, prop);
          list.push({ at, dur: Math.max(dur, 1e-6), from, to, fn });
          list.sort((a, b) => a.at - b.at);
        }
        end = Math.max(end, at + dur);
        return tl;
      },
      /** Each element of a list, `gap` seconds apart. */
      stagger(els, props, at, dur, gap = 0.06, easing) {
        [...els].forEach((el, i) => tl.tween(el, props, at + i * gap, dur, easing));
        return tl;
      },
      /** Sets props at once at `at`. */
      set(el, props, at = 0) {
        const pairs = Object.fromEntries(Object.entries(props).map(([k, v]) => [k, [v, v]]));
        return tl.tween(el, pairs, at, 1e-6, 'linear');
      },
      /** Calls fn(progress, t) for every frame from `at` for `dur`, eased. */
      call(fn, at, dur = 0, easing = 'linear') {
        const e = typeof easing === 'function' ? easing : ease[easing] ?? ease.linear;
        calls.push({ fn, at, dur, e });
        end = Math.max(end, at + dur);
        return tl;
      },
      /** Keeps the scene running until `t`, with nothing moving. */
      hold(t) {
        end = Math.max(end, t);
        return tl;
      },
      get duration() {
        return end;
      },
      seek(t) {
        for (const [el, props] of tracks) {
          const v = { ...REST };
          for (const [prop, segments] of props) {
            let value = segments[0].from;
            for (const s of segments) {
              if (t < s.at) break;
              value = s.from + (s.to - s.from) * s.fn(clamp01((t - s.at) / s.dur));
            }
            v[prop] = value;
          }
          const sx = v.scale * v.scaleX;
          const sy = v.scale * v.scaleY;
          el.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${sx}, ${sy}) rotate(${v.rotate}deg)`;
          el.style.opacity = String(clamp01(v.opacity));
          el.style.filter = v.blur > 0.01 ? `blur(${v.blur}px)` : '';
          if (props.has('reveal') || props.has('revealY')) {
            el.style.clipPath = `inset(${(1 - clamp01(v.revealY)) * 100}% ${(1 - clamp01(v.reveal)) * 100}% 0 0)`;
          }
        }
        for (const c of calls) {
          const p = c.dur > 0 ? clamp01((t - c.at) / c.dur) : t >= c.at ? 1 : 0;
          c.fn(c.e(p), t);
        }
      },
    };
    return tl;
  }

  /** Wraps each word of an element in a span (spaces kept), and returns the spans. */
  function words(el) {
    const text = el.textContent;
    el.textContent = '';
    const spans = [];
    text.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        el.appendChild(document.createTextNode(' '));
        return;
      }
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = part;
      el.appendChild(span);
      spans.push(span);
    });
    return spans;
  }

  function el(tag, className, text, parent) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  /** Makes the text of a box as large as fits (binary search), between min and max px. */
  function fit(node, { min = 24, max = 220, width, height } = {}) {
    let lo = min;
    let hi = max;
    const box = node.parentElement;
    const w = width ?? box.clientWidth;
    const h = height ?? box.clientHeight;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      node.style.fontSize = `${mid}px`;
      // Layout sizes are whole pixels and the box may be fractional: allow one pixel.
      if (node.scrollWidth <= w + 1 && node.scrollHeight <= h + 1) lo = mid;
      else hi = mid;
    }
    node.style.fontSize = `${Math.floor(lo)}px`;
    return Math.floor(lo);
  }

  const scenes = new Map();
  let current = null;

  window.Studio = { ease, timeline, words, el, fit, scene: (name, build) => scenes.set(name, build) };

  window.__studio = {
    templates: () => [...scenes.keys()],
    /** Builds a scene; resolves with its duration in seconds once fonts and images are ready. */
    async load({ template, props = {}, width, height, brand = {}, transparent = false }) {
      const build = scenes.get(template);
      if (!build) throw new Error(`No scene template named "${template}". Known: ${[...scenes.keys()].join(', ')}`);
      const root = document.getElementById('stage');
      root.innerHTML = '';
      root.style.width = `${width}px`;
      root.style.height = `${height}px`;
      document.documentElement.style.background = transparent ? 'transparent' : '';
      document.body.classList.toggle('transparent', transparent);
      const css = document.documentElement.style;
      if (brand.ink) css.setProperty('--ink', brand.ink);
      if (brand.paper) css.setProperty('--paper', brand.paper);
      if (brand.accent) css.setProperty('--accent', brand.accent);
      if (brand.accentInk) css.setProperty('--accent-ink', brand.accentInk);
      if (brand.font) css.setProperty('--font', brand.font);
      if (brand.fontUrl) {
        const face = new FontFace('Brand', `url("${brand.fontUrl}")`);
        document.fonts.add(await face.load());
        css.setProperty('--font', `Brand, ${brand.font ?? 'sans-serif'}`);
      }
      const tl = timeline();
      const ctx = { width, height, portrait: height > width, square: height === width, brand, transparent };
      await build(root, props, tl, ctx);
      await document.fonts.ready;
      await Promise.all([...root.querySelectorAll('img')].map((img) => img.decode().catch(() => undefined)));
      // Layout that depends on fonts (fit) runs again once they're in.
      if (typeof props.__afterFonts === 'function') props.__afterFonts();
      // The first scene of a video opens with its entrance done: its first frame is the cover.
      const lead = props.open && template !== 'kinetic' ? Math.min(0.9, tl.duration * 0.35) : 0;
      current = lead ? { get duration() { return tl.duration; }, seek: (t) => tl.seek(Math.max(t, lead)) } : tl;
      for (const a of document.getAnimations()) a.pause();
      current.seek(0);
      return { duration: Math.max(tl.duration, 0.04) };
    },
    seek(t) {
      if (!current) throw new Error('Load a scene first.');
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = t * 1000;
      }
      current.seek(t);
    },
  };
})();
