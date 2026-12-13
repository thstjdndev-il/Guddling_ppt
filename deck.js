/*
 * GUDDLING 발표 덱
 * - 순서: slides.js의 DECK. 같은 열은 위아래로, 열이 바뀌면 옆으로 넘어가요.
 * - 장마다 레이어(layers.js)가 scenes.js 순서대로 나와요. 클릭 단계가 남아 있으면 넘기기가 먼저 그 단계를 보여 줘요.
 * - 넘기기: → ↓ 스페이스 PageDown 클릭(화면 오른쪽 3/4) 스크롤 / 뒤로: ← ↑ PageUp 클릭(왼쪽 1/4)
 * - F: 전체 화면, Home/End: 처음/끝, 주소 끝 #4-2 = 4번째 열 2번째 장
 * - 물결: 장이 다 나온 뒤 커서를 움직이면 일렁여요 (WebGL, 안 되는 컴퓨터에서는 꺼져요)
 */
(function () {
  'use strict';
  const D = window.DECK || [], L = window.LAYERS || {}, SC = window.SCENES || {};
  const W = 1920, H = 1080, GAP = 450, STAG = 70;
  const EASE = 'cubic-bezier(.2,.75,.2,1)', SLIDE_MS = 700;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = document.getElementById('track'), frame = document.getElementById('frame');
  const mapEl = document.getElementById('map'), countEl = document.getElementById('count');
  const pad = (n) => String(n).padStart(2, '0');
  const rowOf = {};
  D.forEach((s) => { rowOf[s.col] = (rowOf[s.col] || 0) + 1; s.row = rowOf[s.col]; s.key = `c${pad(s.col)}r${pad(s.row)}`; s.flat = `slides/c${pad(s.col)}-r${pad(s.row)}.jpg`; s.spec = SC[s.key] || {}; });
  const LAYER_OF = {}; // 'c04r02-07' -> 레이어 데이터 (morph 출발점)
  Object.values(L).forEach((sl) => sl.layers.forEach((d) => { LAYER_OF[d.k] = d; }));

  /* ── 장 만들기 ───────────────────────────────────────── */
  function textEl(d) {
    const t = d.text, el = document.createElement('div');
    el.className = 'tx' + (t.ar === 'W' ? ' nowrap' : '');
    el.style.textAlign = { L: 'left', C: 'center', R: 'right', J: 'justify' }[t.a] || 'left';
    t.sg.forEach(([chars, fam, size, lh, ls, color, tcase, deco]) => {
      const sp = document.createElement('span');
      const [family, style] = fam.split('|');
      sp.textContent = chars;
      sp.style.fontFamily = `"${family}", "Pretendard", sans-serif`;
      sp.style.fontWeight = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Italic: 400, Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800, Black: 900 }[style.replace(' Italic', '')] || 400;
      sp.style.fontSize = size + 'px';
      sp.style.lineHeight = lh < 0 ? (-lh / 100) : lh > 0 ? lh + 'px' : 'normal';
      sp.style.letterSpacing = ls + 'px';
      if (color) sp.style.color = color;
      if (tcase === 'U') sp.style.textTransform = 'uppercase';
      if (tcase === 'L') sp.style.textTransform = 'lowercase';
      if (deco === 'U') sp.style.textDecoration = 'underline'; else if (deco === 'S') sp.style.textDecoration = 'line-through';
      if (style.includes('Italic')) sp.style.fontStyle = 'italic';
      el.appendChild(sp);
    });
    if (t.stroke) { el.style.webkitTextStroke = `${t.stroke[1]}px ${t.stroke[0]}`; }
    // 줄 높이는 가장 큰 조각 기준 (피그마와 같게)
    const big = t.sg.reduce((a, b) => (b[2] > a[2] ? b : a));
    el.style.fontSize = big[2] + 'px'; el.style.lineHeight = big[3] < 0 ? (-big[3] / 100) : big[3] > 0 ? big[3] + 'px' : 'normal';
    return el;
  }

  function build(s, i) {
    const sc = document.createElement('div'); sc.className = 'scene';
    const cv = document.createElement('div'); cv.className = 'canvas'; sc.appendChild(cv);
    const data = L[s.key];
    s.layers = [];
    if (!data) { // 레이어가 없으면 장표 이미지 한 장으로
      const img = new Image(); img.dataset.src = s.flat; img.className = 'ly'; Object.assign(img.style, { left: 0, top: 0, width: W + 'px', height: H + 'px' });
      cv.appendChild(img); s.layers.push({ id: '00', d: { k: s.key + '-00', t: 'img', x: 0, y: 0, w: W, h: H }, el: img });
    } else {
      sc.style.background = data.bg || '#000';
      data.layers.forEach((d) => {
        let el;
        if (d.t === 'video') { el = document.createElement('video'); el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto'; el.dataset.src = 'slides/overview-bg.mp4'; }
        else if (d.text) el = textEl(d);
        else if (d.css != null) { el = document.createElement('div'); el.style.cssText = d.css; }
        else if (d.html) { el = document.createElement('div'); el.innerHTML = d.html; }
        else if (d.overlay) { el = document.createElement('div'); el.dataset.bg = `${d.overlay}, url(${d.src}) center / cover no-repeat`; if (d.css_img) el.style.cssText = d.css_img; }
        else { el = new Image(); el.alt = ''; el.decoding = 'async'; el.draggable = false; el.dataset.src = d.src; if (d.css_img) el.style.cssText = d.css_img; }
        if (d.blend) el.style.mixBlendMode = d.blend;
        el.classList.add('ly');
        Object.assign(el.style, { left: d.x + 'px', top: d.y + 'px', width: d.w + 'px', height: d.h + 'px' });
        cv.appendChild(el);
        s.layers.push({ id: d.k.slice(-2), d, el });
      });
    }
    s.byId = {}; s.layers.forEach((l) => { s.byId[l.id] = l; });
    // 단계: '|'마다 나뉨, 각 단계는 묶음 목록
    // 'NN-MM' = NN번부터 MM번까지 한 묶음(카드 하나처럼 함께)
    const expand = (t) => { const m = /^(\d+)-(\d+)$/.exec(t); if (!m) return [t]; const r = []; for (let i = +m[1]; i <= +m[2]; i++) r.push(String(i).padStart(2, '0')); return r; };
    s.beats = [[]];
    (s.spec.seq || []).forEach((tok) => {
      if (tok === '|') { s.beats.push([]); return; }
      const parts = [].concat(tok), g = parts.flatMap(expand);
      g.tight = parts.some((p) => /-/.test(p));
      s.beats[s.beats.length - 1].push(g);
    });
    if (!s.beats[s.beats.length - 1].length && s.beats.length > 1) s.beats.pop();
    const inSeq = new Set(s.beats.flat(2));
    s.layers.forEach((l) => { l.base = !inSeq.has(l.id); l.o = l.d.o == null ? 1 : l.d.o; });
    s.el = sc; s.cv = cv;
    track.appendChild(sc);
    return sc;
  }
  D.forEach(build);

  const load = (i) => { const s = D[i]; if (!s || s.loaded) return; s.loaded = true; s.layers.forEach((l) => { if (l.el.dataset.src) l.el.src = l.el.dataset.src; if (l.el.dataset.bg) l.el.style.background = l.el.dataset.bg; }); };

  /* ── 크기: 1920x1080 캔버스를 화면에 맞춰 줄임 ───────────── */
  const fit = () => { const k = frame.clientWidth / W; D.forEach((s) => { s.cv.style.transform = `scale(${k})`; }); };
  addEventListener('resize', fit); fit();

  /* ── 레이어 나오기 ───────────────────────────────────── */
  const sig = (d) => [d.nm, d.text ? JSON.stringify(d.text.sg) : (d.css || d.html || ''), Math.round(d.x), Math.round(d.y), Math.round(d.w), Math.round(d.h), d.o || 1, d.t].join('|');
  const fxOf = (s, l) => (s.spec.fx || {})[l.id] || (l.d.text ? 'rise' : 'fade');
  const stopAnims = (l) => l.el.getAnimations().forEach((a) => a.cancel());

  function scrollKeys(l) { const dy = Math.min(420, Math.max(0, l.d.h - H) * 0.25 + 260); return [{ opacity: 0, transform: 'translateY(0)' }, { opacity: l.o, transform: 'translateY(0)', offset: 0.1 }, { opacity: l.o, transform: `translateY(${-dy}px)` }]; }

  function finalState(s, l) {
    stopAnims(l); l.el.style.opacity = l.o; l.el.style.transform = '';
    if (fxOf(s, l) === 'scroll') l.el.style.transform = scrollKeys(l)[2].transform;
  }

  function appear(s, l, delay) {
    const el = l.el, o = l.o, fx = fxOf(s, l);
    finalState(s, l);
    if (reduce) return 0;
    const m = (s.spec.morph || {})[l.id];
    let kf, dur = 700, ease = EASE;
    if (m) {
      const [src, o0] = Array.isArray(m) ? m : [m, null];
      const a = LAYER_OF[src];
      if (a) {
        const op0 = o0 == null ? (a.o == null ? 1 : a.o) : o0;
        if (a.text && l.d.text) {
          // 글자: 가로세로 비율 그대로, 글자 크기 비율만큼 (가운데 맞춤)
          const fs = (t) => Math.max(...t.sg.map((g) => g[2]));
          const k = fs(a.text) / fs(l.d.text);
          const dx = (a.x + a.w / 2) - (l.d.x + l.d.w / 2), dy = (a.y + a.h / 2) - (l.d.y + l.d.h / 2);
          kf = [{ transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: op0 }, { transform: 'none', opacity: o }];
          el.style.transformOrigin = '50% 50%';
        } else {
          const sx = a.w / l.d.w, sy = a.h / l.d.h, dx = a.x - l.d.x, dy = a.y - l.d.y;
          kf = [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: op0 }, { transform: 'none', opacity: o }];
          el.style.transformOrigin = '0 0';
        }
        dur = 1000; ease = 'cubic-bezier(.65,0,.25,1)';
      }
    }
    if (!kf) {
      el.style.transformOrigin = fx === 'pop' ? '0% 100%' : '50% 50%';
      kf = {
        rise: [{ opacity: 0, transform: 'translateY(56px)' }, { opacity: o, transform: 'none' }],
        up: [{ opacity: 0, transform: 'translateY(420px)' }, { opacity: o, transform: 'none' }],
        left: [{ opacity: 0, transform: 'translateX(-90px)' }, { opacity: o, transform: 'none' }],
        right: [{ opacity: 0, transform: 'translateX(90px)' }, { opacity: o, transform: 'none' }],
        pop: [{ opacity: 0, transform: 'translateY(18px) scale(.86)' }, { opacity: o, transform: 'none' }],
        zoom: [{ opacity: 0, transform: 'scale(1.08)' }, { opacity: o, transform: 'none' }],
        fade: [{ opacity: 0 }, { opacity: o }],
        scroll: scrollKeys(l),
      }[fx] || [{ opacity: 0 }, { opacity: o }];
      if (fx === 'pop') { dur = 520; ease = 'cubic-bezier(.34,1.5,.64,1)'; }
      if (fx === 'up') dur = 1000;
      if (fx === 'scroll') { dur = 7000; ease = 'cubic-bezier(.45,0,.3,1)'; }
    }
    const an = el.animate(kf, { duration: dur, delay, easing: ease, fill: 'backwards' });
    an.id = fx === 'scroll' ? 'deco' : 'build';
    if (el.tagName === 'VIDEO') setTimeout(() => { if (D[cur] === s) { el.currentTime = 0; el.play().catch(() => {}); } }, delay);
    return delay + (fx === 'scroll' ? 900 : dur);
  }

  // 장을 처음 모습으로 (seq 레이어 숨김)
  function reset(s) {
    s.layers.forEach((l) => { finalState(s, l); if (!l.base) l.el.style.opacity = 0; if (l.el.tagName === 'VIDEO') l.el.pause(); });
    s.beat = 0;
  }
  // 장을 다 나온 모습으로
  function complete(s) {
    s.layers.forEach((l) => finalState(s, l));
    s.beat = s.beats.length;
    s.layers.forEach((l) => { if (l.el.tagName === 'VIDEO') l.el.play().catch(() => {}); });
  }

  let busyUntil = 0, buildTimer = 0;
  function playBeat(s, b, delay0, kept) {
    let end = 0;
    (s.beats[b] || []).forEach((group, gi) => {
      let j = 0;
      group.forEach((id) => {
        const l = s.byId[id]; if (!l || (kept && kept.has(l))) return;
        end = Math.max(end, appear(s, l, delay0 + gi * GAP + (j++) * (group.tight ? 8 : STAG)));
      });
    });
    s.beat = b + 1;
    busyUntil = performance.now() + end;
    clearTimeout(buildTimer);
    buildTimer = setTimeout(() => { if (D[cur] === s && s.beat >= s.beats.length) water.arm(s); }, end + 50);
  }
  function fastForward(s) {
    s.layers.forEach((l) => l.el.getAnimations().forEach((a) => { if (a.id === 'build') a.finish(); }));
    busyUntil = 0;
    if (s.beat >= s.beats.length) { clearTimeout(buildTimer); water.arm(s); }
  }

  /* ── 장 넘기기 ───────────────────────────────────────── */
  const mapDots = [];
  [...new Set(D.map((s) => s.col))].forEach((c) => {
    const col = document.createElement('div'); col.className = 'col';
    D.forEach((s, i) => { if (s.col !== c) return; const dot = document.createElement('i'); dot.title = `${s.col}-${s.row} ${s.title}`; dot.onclick = (e) => { e.stopPropagation(); go(i, { jump: true }); }; col.appendChild(dot); mapDots[i] = dot; });
    mapEl.appendChild(col);
  });

  let cur = -1, hideTimer = 0;
  const offset = (s, r) => (s.col < r.col ? 'translate(-100%,0)' : s.col > r.col ? 'translate(100%,0)' : `translate(0,${(s.row - r.row) * 100}%)`);
  const setPos = (s, tf, anim) => { s.el.style.transition = anim ? `transform ${SLIDE_MS}ms cubic-bezier(.77,0,.18,1)` : 'none'; s.el.style.transform = tf; };

  function go(n, opt = {}) {
    n = Math.max(0, Math.min(D.length - 1, n));
    if (n === cur) return;
    const prevI = cur, p = D[prevI], s = D[n];
    const fwd = prevI < 0 || n > prevI;
    cur = n;
    water.disarm(); clearTimeout(hideTimer); clearTimeout(buildTimer);
    [n - 1, n, n + 1, n + 2].forEach(load);
    D.forEach((o, i) => { if (i !== n && i !== prevI) { o.el.style.visibility = 'hidden'; o.layers.forEach((l) => { if (l.el.tagName === 'VIDEO') l.el.pause(); }); } });
    s.el.style.visibility = 'visible';
    const adjacent = p && Math.abs(n - prevI) === 1 && p.col === s.col && !opt.jump;
    const inplace = adjacent && (fwd ? s.spec.enter === 'inplace' : p.spec.enter === 'inplace');
    const build = fwd && !reduce;
    if (build) reset(s); else complete(s);

    if (!p || opt.instant || reduce) {
      setPos(s, 'none', false); if (p) p.el.style.visibility = 'hidden';
      if (build) playBeat(s, 0, 300); else water.arm(s);
    } else if (inplace) {
      // 제자리: 같은 레이어는 그대로 두고, 나머지만 바꿔요
      setPos(s, 'none', false); setPos(p, 'none', false);
      s.el.style.zIndex = 2; p.el.style.zIndex = 1;
      const bg = s.el.style.background; s.el.style.background = 'transparent';
      const pSig = new Map(); p.layers.forEach((l) => { if (l.el.style.opacity !== '0') pSig.set(sig(l.d), l); });
      const kept = new Set();
      s.layers.forEach((l) => { const m = pSig.get(sig(l.d)); if (m) { kept.add(l); finalState(s, l); m.keep = true; } });
      // 넘어가는 레이어(morph 출발점)는 바로 숨김
      const morphSrc = new Set(Object.values(s.spec.morph || {}).map((m) => [].concat(m)[0]));
      p.layers.forEach((l) => {
        const k = l.keep; l.keep = false; if (k) return;
        if (fwd && morphSrc.has(l.d.k)) { l.el.style.opacity = 0; return; }
        l.el.animate([{ opacity: l.el.style.opacity }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' });
      });
      if (build) {
        // 바로 보이는 레이어(base)는 살짝 페이드, 나머지는 순서대로
        s.layers.forEach((l) => { if (l.base && !kept.has(l)) l.el.animate([{ opacity: 0 }, { opacity: l.o }], { duration: 450, easing: 'ease-out' }); });
        playBeat(s, 0, 220, kept);
      } else {
        s.layers.forEach((l) => { if (!kept.has(l)) l.el.animate([{ opacity: 0 }, { opacity: l.o }], { duration: 400, easing: 'ease-out' }); });
        setTimeout(() => water.arm(s), 450);
      }
      hideTimer = setTimeout(() => { p.el.style.visibility = 'hidden'; s.el.style.background = bg; s.el.style.zIndex = ''; p.layers.forEach((l) => l.el.getAnimations().forEach((a) => a.cancel())); reset(p); }, 520);
    } else {
      // 장이 움직이지 않아요: ① 지금 장의 내용이 빠지고 ② 배경이 바뀌고 ③ 새 내용이 나와요
      setPos(s, 'none', false); setPos(p, 'none', false);
      p.el.style.zIndex = 1; s.el.style.zIndex = 2;
      const OUT = 260, BG = 650;
      p.layers.forEach((l) => { if (!l.base) l.el.animate([{ opacity: l.el.style.opacity || l.o }, { opacity: 0 }], { duration: OUT, easing: 'ease-in', fill: 'forwards' }); });
      s.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: BG, delay: OUT * 0.6, easing: 'ease-in-out', fill: 'backwards' });
      if (build) playBeat(s, 0, OUT * 0.6 + BG * 0.85); else setTimeout(() => water.arm(s), OUT + BG);
      hideTimer = setTimeout(() => {
        p.el.style.visibility = 'hidden'; s.el.style.zIndex = '';
        p.layers.forEach((l) => { l.el.getAnimations().forEach((a) => a.cancel()); if (l.el.tagName === 'VIDEO') l.el.pause(); });
        reset(p);
      }, OUT + BG + 40);
    }
    mapDots.forEach((d, i) => d.classList.toggle('on', i === cur));
    countEl.textContent = `${s.col}-${s.row} · ${cur + 1} / ${D.length}`;
    history.replaceState(null, '', `#${s.col}-${s.row}`);
  }

  let lockUntil = 0;
  function next() {
    const now = performance.now(); if (now < lockUntil) return;
    const s = D[cur];
    if (now < busyUntil) { fastForward(s); return; }
    if (s.beat < s.beats.length) { water.disarm(); playBeat(s, s.beat, 0); return; }
    if (cur < D.length - 1) { lockUntil = now + 380; go(cur + 1); }
  }
  function prev() {
    const now = performance.now(); if (now < lockUntil) return;
    if (cur > 0) { lockUntil = now + 380; go(cur - 1); }
  }

  /* ── 입력 ───────────────────────────────────────────── */
  const fromHash = () => { const m = location.hash.match(/^#(\d+)-(\d+)$/); if (!m) return 0; const i = D.findIndex((s) => s.col === +m[1] && s.row === +m[2]); return i < 0 ? 0 : i; };
  let uiTimer = 0;
  const showUI = () => { document.body.classList.add('ui'); clearTimeout(uiTimer); uiTimer = setTimeout(() => document.body.classList.remove('ui'), 1800); };
  const firstDone = () => document.body.classList.remove('first');
  addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === 'Home') go(0, { jump: true }); else if (e.key === 'End') go(D.length - 1, { jump: true });
    else if (e.key === 'f' || e.key === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
    else return;
    firstDone(); showUI();
  });
  let wheelAcc = 0, wheelLock = 0;
  addEventListener('wheel', (e) => {
    e.preventDefault();
    const now = performance.now(); if (now < wheelLock) return;
    wheelAcc += e.deltaY + e.deltaX;
    if (Math.abs(wheelAcc) > 60) { wheelAcc > 0 ? next() : prev(); wheelAcc = 0; wheelLock = now + 750; firstDone(); showUI(); }
  }, { passive: false });
  frame.addEventListener('click', (e) => { const r = frame.getBoundingClientRect(); (e.clientX - r.left) < r.width * 0.25 ? prev() : next(); firstDone(); });
  let tx = 0, ty = 0;
  addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) > 40) { (dx + dy < 0) ? next() : prev(); firstDone(); } }, { passive: true });
  addEventListener('mousemove', showUI);
  addEventListener('hashchange', () => go(fromHash(), { jump: true }));

  /* ── 물결 (WebGL): 다 나온 장의 장표 이미지를 일렁이게 ─────── */
  const water = (function () {
    const cv = document.getElementById('water');
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false });
    const noop = { arm() {}, disarm() {} };
    if (!gl || reduce) return noop;
    const MAX = 24;
    const vs = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; uv.y = 1.0 - uv.y; gl_Position = vec4(p, 0.0, 1.0); }';
    const fs = `precision mediump float;
      varying vec2 uv; uniform sampler2D tex; uniform float now, aspect, power;
      uniform vec3 rip[${MAX}];
      void main(){
        vec2 off = vec2(0.0); float shade = 0.0;
        for (int i = 0; i < ${MAX}; i++) {
          vec3 r = rip[i]; float age = now - r.z; if (r.z <= 0.0 || age > 2.4) continue;
          vec2 d = (uv - r.xy) * vec2(aspect, 1.0); float dist = length(d);
          float front = age * 0.32;
          float ring = exp(-pow((dist - front) * 26.0, 2.0));
          float fade = (1.0 - age / 2.4) * exp(-dist * 2.5);
          float w = sin((dist - front) * 90.0) * ring * fade;
          off += normalize(d + 1e-5) * w * 0.012 * power / vec2(aspect, 1.0);
          shade += w * 0.10 * power;
        }
        vec4 c = texture2D(tex, uv + off);
        gl_FragColor = vec4(c.rgb * (1.0 + shade), 1.0);
      }`;
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return noop;
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    const uNow = U('now'), uAsp = U('aspect'), uPow = U('power'), uRip = U('rip');
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const rips = new Float32Array(MAX * 3); let head = 0, ready = false, power = 0.4, lastAdd = 0, raf = 0, lastMove = -9, token = 0;
    const t0 = performance.now(); const T = () => (performance.now() - t0) / 1000;
    const resize = () => { const r = frame.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); gl.viewport(0, 0, cv.width, cv.height); };
    addEventListener('resize', resize); resize();
    const imgs = {};
    function draw() {
      raf = 0; const now = T();
      gl.uniform1f(uNow, now); gl.uniform1f(uAsp, cv.width / cv.height); gl.uniform1f(uPow, power); gl.uniform3fv(uRip, rips);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (now - lastMove < 2.5) raf = requestAnimationFrame(draw); else cv.classList.remove('on');
    }
    frame.addEventListener('mousemove', (e) => {
      if (!ready) return;
      const now = T(); if (now - lastAdd < 0.04) return; lastAdd = now; lastMove = now;
      const r = frame.getBoundingClientRect();
      rips[head * 3] = (e.clientX - r.left) / r.width; rips[head * 3 + 1] = (e.clientY - r.top) / r.height; rips[head * 3 + 2] = now;
      head = (head + 1) % MAX;
      cv.classList.add('on'); if (!raf) raf = requestAnimationFrame(draw);
    });
    return {
      disarm() { token++; ready = false; cv.classList.remove('on'); rips.fill(0); },
      arm(s) {
        this.disarm();
        if (s.spec.noRipple || s.layers.some((l) => l.el.tagName === 'VIDEO')) return;
        const my = token; power = s.ripple ? 1 : 0.4;
        const img = imgs[s.flat] || (imgs[s.flat] = Object.assign(new Image(), { src: s.flat }));
        const up = () => { if (my !== token || !img.naturalWidth) return; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); ready = true; };
        if (img.complete) up(); else img.addEventListener('load', up, { once: true });
      },
    };
  })();

  window.__deck = { D, go, next, complete: () => { const s = D[cur]; s.beats.forEach((_, b) => { if (b >= s.beat) playBeat(s, b, 0); }); fastForward(s); } }; // 확인용
  const start = () => go(fromHash(), { instant: true });
  (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).then(start);
  setTimeout(firstDone, 6000);
})();
