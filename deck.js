/*
 * GUDDLING 발표 덱
 * - 순서: slides.js의 DECK. 같은 열은 위아래로, 열이 바뀌면 옆으로 넘어가요.
 * - 넘기기: → ↓ 스페이스 PageDown 클릭(화면 오른쪽 3/4) 스크롤 / 뒤로: ← ↑ PageUp 클릭(왼쪽 1/4)
 * - F: 전체 화면, Home/End: 처음/끝, 주소 끝 #4-2 = 4번째 열 2번째 장
 * - 물결: 커서를 움직이면 지나간 자리가 물처럼 일렁여요 (WebGL, 안 되는 컴퓨터에서는 그냥 꺼져요)
 */
(function () {
  'use strict';
  const D = window.DECK || [];
  const track = document.getElementById('track'), frame = document.getElementById('frame');
  const mapEl = document.getElementById('map'), countEl = document.getElementById('count');

  // 열 안 순번 붙이기
  const rowOf = {}; D.forEach((s) => { rowOf[s.col] = (rowOf[s.col] || 0) + 1; s.row = rowOf[s.col]; s.src = `slides/c${String(s.col).padStart(2, '0')}-r${String(s.row).padStart(2, '0')}.jpg`; });

  // 장표 만들기
  const els = D.map((s, i) => {
    if (s.video && s.overlay) { // 영상 + 위층 PNG (위층이 없으면 장표 이미지로)
      const box = document.createElement('div'); box.className = 'slide slide-video';
      const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = i < 6 ? 'auto' : 'metadata'; v.src = s.video;
      const ov = new Image(); ov.className = 'overlay'; ov.alt = s.title; ov.draggable = false; ov.src = s.overlay;
      ov.onerror = () => { ov.onerror = null; ov.src = s.src; v.remove(); box.classList.remove('slide-video'); };
      box.append(v, ov); box.video = v; track.appendChild(box); return box;
    }
    const img = new Image(); img.className = 'slide'; img.alt = s.title; img.decoding = 'async'; img.draggable = false;
    img.loading = i < 3 ? 'eager' : 'lazy';
    img.onerror = () => { const d = document.createElement('div'); d.className = 'slide missing'; d.textContent = `${s.col}-${s.row} ${s.title} (이미지 없음)`; d.style.transform = img.style.transform; img.replaceWith(d); els[i] = d; };
    img.src = s.src; track.appendChild(img); return img;
  });

  // 위치 지도
  const cols = [...new Set(D.map((s) => s.col))];
  const dots = [];
  cols.forEach((c) => {
    const col = document.createElement('div'); col.className = 'col';
    D.forEach((s, i) => { if (s.col !== c) return; const dot = document.createElement('i'); dot.title = `${s.col}-${s.row} ${s.title}`; dot.onclick = (e) => { e.stopPropagation(); go(i); }; col.appendChild(dot); dots[i] = dot; });
    mapEl.appendChild(col);
  });

  let cur = -1;
  const place = (i, ref, animate) => {
    const s = D[i], r = D[ref], el = els[i];
    let x = 0, y = 0;
    if (s.col < r.col) x = -100; else if (s.col > r.col) x = 100; else y = (s.row - r.row) * 100;
    el.style.transition = animate ? '' : 'none';
    el.style.transform = `translate(${x}%, ${y}%)`;
    el.style.visibility = 'visible';
  };
  function go(n, instant) {
    n = Math.max(0, Math.min(D.length - 1, n));
    if (n === cur) return;
    const prev = cur; cur = n;
    // 옮겨 갈 장은 먼저 출발 자리로 (애니메이션 없이), 다음 프레임에 제자리로
    els.forEach((el, i) => { if (i !== cur && i !== prev) { place(i, cur, false); el.style.visibility = 'hidden'; } });
    if (prev >= 0 && !instant) { place(cur, prev, false); void els[cur].offsetWidth; place(cur, cur, true); place(prev, cur, true); }
    else { place(cur, cur, false); if (prev >= 0) place(prev, cur, false); }
    els.forEach((el, i) => { if (el.video) { if (i === cur) { el.video.currentTime = 0; el.video.play().catch(() => {}); } else el.video.pause(); } });
    dots.forEach((d, i) => d.classList.toggle('on', i === cur));
    countEl.textContent = `${D[cur].col}-${D[cur].row} · ${cur + 1} / ${D.length}`;
    history.replaceState(null, '', `#${D[cur].col}-${D[cur].row}`);
    [cur + 1, cur + 2].forEach((k) => { if (els[k] && els[k].loading === 'lazy') els[k].loading = 'eager'; });
    water.onSlide(els[cur], D[cur], instant ? 0 : 720);
  }
  const next = () => go(cur + 1), prev = () => go(cur - 1);

  // 처음 위치: 주소의 #열-장
  const fromHash = () => { const m = location.hash.match(/^#(\d+)-(\d+)$/); if (!m) return 0; const i = D.findIndex((s) => s.col === +m[1] && s.row === +m[2]); return i < 0 ? 0 : i; };

  // 입력
  let uiTimer = 0;
  const showUI = () => { document.body.classList.add('ui'); clearTimeout(uiTimer); uiTimer = setTimeout(() => document.body.classList.remove('ui'), 1800); };
  const firstDone = () => document.body.classList.remove('first');
  addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === 'Home') go(0); else if (e.key === 'End') go(D.length - 1);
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
  addEventListener('hashchange', () => go(fromHash()));

  /* ── 물결 (WebGL) ───────────────────────────────────────── */
  const water = (function () {
    const cv = document.getElementById('water');
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false });
    const noop = { onSlide() {} };
    if (!gl || matchMedia('(prefers-reduced-motion: reduce)').matches) return noop;
    const MAX = 24;
    const vs = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; uv.y = 1.0 - uv.y; gl_Position = vec4(p, 0.0, 1.0); }';
    const fs = `precision mediump float;
      varying vec2 uv; uniform sampler2D tex; uniform float now, aspect, power;
      uniform vec3 rip[${MAX}];
      void main(){
        vec2 q = uv; vec2 off = vec2(0.0); float shade = 0.0;
        for (int i = 0; i < ${MAX}; i++) {
          vec3 r = rip[i]; float age = now - r.z; if (r.z <= 0.0 || age > 2.4) continue;
          vec2 d = (uv - r.xy) * vec2(aspect, 1.0); float dist = length(d);
          float front = age * 0.32;                              // 퍼져 나가는 물결 앞자리
          float ring = exp(-pow((dist - front) * 26.0, 2.0));    // 고리 모양
          float fade = (1.0 - age / 2.4) * exp(-dist * 2.5);
          float w = sin((dist - front) * 90.0) * ring * fade;
          off += normalize(d + 1e-5) * w * 0.012 * power / vec2(aspect, 1.0);
          shade += w * 0.10 * power;
        }
        vec4 c = texture2D(tex, q + off);
        gl_FragColor = vec4(c.rgb * (1.0 + shade), 1.0);
      }`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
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

    const rips = new Float32Array(MAX * 3); let head = 0, ready = false, power = 0.4, lastAdd = 0, raf = 0, lockUntil = 0, lastMove = -9;
    const t0 = performance.now(); const T = () => (performance.now() - t0) / 1000;
    const resize = () => { const r = frame.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); gl.viewport(0, 0, cv.width, cv.height); };
    addEventListener('resize', resize); resize();

    function draw() {
      raf = 0; const now = T();
      gl.uniform1f(uNow, now); gl.uniform1f(uAsp, cv.width / cv.height); gl.uniform1f(uPow, power); gl.uniform3fv(uRip, rips);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (now - lastMove < 2.5) raf = requestAnimationFrame(draw); else cv.classList.remove('on');
    }
    frame.addEventListener('mousemove', (e) => {
      if (!ready || performance.now() < lockUntil) return;
      const now = T(); if (now - lastAdd < 0.04) return; lastAdd = now; lastMove = now;
      const r = frame.getBoundingClientRect();
      rips[head * 3] = (e.clientX - r.left) / r.width; rips[head * 3 + 1] = (e.clientY - r.top) / r.height; rips[head * 3 + 2] = now;
      head = (head + 1) % MAX;
      cv.classList.add('on'); if (!raf) raf = requestAnimationFrame(draw);
    });
    return {
      onSlide(el, s, delay) {
        ready = false; cv.classList.remove('on'); rips.fill(0); lockUntil = performance.now() + delay;
        power = s.ripple ? 1 : 0.4;
        if (s.video && el.classList.contains('slide-video')) return; // 영상 장은 물결 없이
        const upload = () => { if (!(el instanceof HTMLImageElement) || !el.naturalWidth) return; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, el); ready = true; };
        if (el.complete) setTimeout(upload, delay); else el.addEventListener('load', () => setTimeout(upload, Math.max(0, lockUntil - performance.now())), { once: true });
      },
    };
  })();

  go(fromHash(), true);
  setTimeout(firstDone, 6000);
})();
