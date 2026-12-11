// A draggable, endless wall of paintings seen through a spherical lens.
// The wall is a flat, repeating grid. Every frame each visible tile is drawn as a
// finely subdivided quad, and the vertex shader bends it onto a hemisphere, so the
// centre reads large and the rim compresses, blurs (via mip bias) and glows.

const VS = `#version 300 es
in vec2 a_pos;
uniform vec2 u_center;
uniform vec2 u_size;
uniform float u_scale;
uniform float u_R;
uniform float u_k;
uniform vec2 u_res;
out vec2 v_uv;
out vec2 v_local;
out float v_th;
void main() {
  vec2 lp = (a_pos - 0.5) * u_size * u_scale;
  vec2 plane = u_center + lp;
  float dist = length(plane);
  float th = dist / (u_R * u_k);
  float sr = u_R * sin(min(th, 1.5707963));
  vec2 sp = dist > 1e-4 ? plane / dist * sr : vec2(0.0);
  v_uv = a_pos;
  v_local = lp;
  v_th = th;
  gl_Position = vec4(sp.x / (u_res.x * 0.5), -sp.y / (u_res.y * 0.5), 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec2 v_local;
in float v_th;
uniform sampler2D u_tex;
uniform float u_hasTex;
uniform float u_alpha;
uniform vec2 u_size;
uniform float u_scale;
uniform float u_imgAsp;
uniform float u_radius;
uniform vec3 u_fallback;
uniform vec3 u_rim;
uniform float u_hot;
out vec4 o;
float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 hb = u_size * u_scale * 0.5;
  float d = sdRound(v_local, hb, u_radius * u_scale);
  float aa = max(fwidth(d), 0.6);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  float tileAsp = u_size.x / u_size.y;
  vec2 uv = v_uv;
  if (u_imgAsp > tileAsp) uv.x = 0.5 + (uv.x - 0.5) * (tileAsp / u_imgAsp);
  else uv.y = 0.5 + (uv.y - 0.5) * (u_imgAsp / tileAsp);
  float bias = smoothstep(0.75, 1.5, v_th) * 3.0;
  vec3 col = u_fallback;
  if (u_hasTex > 0.5) col = mix(u_fallback, texture(u_tex, uv, bias).rgb, u_alpha);
  col = mix(col, col * 1.06 + 0.02, u_hot);
  float rim = smoothstep(0.5, 1.52, v_th);
  col = mix(col, u_rim, rim * rim * 0.9);
  float fade = 1.0 - smoothstep(1.36, 1.56, v_th);
  float a = mask * fade;
  o = vec4(col * a, a);
}`;

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const MAX_TEX = 512;
const CONCURRENCY = 8;

export class Sphere {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    this.items = [];
    this.cam = { x: 0, y: 0 };
    this.vel = { x: 0, y: 0 };
    this.drag = null;
    this.zoom = 1;          // sphere radius multiplier (intro)
    this.spread = 1;        // lens strength multiplier (drag "breathes" out)
    this.spreadTarget = 1;
    this.hover = null;
    this.hoverAmt = new Map();
    this.tex = new Map();
    this.queue = [];
    this.loading = 0;
    this.lastInput = performance.now();
    this.paused = false;
    this.reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.intro = null;
    this.fallback = hex(opts.fallback || "#e6dccb");
    this.rim = hex(opts.rim || "#fbf3e4");
    this.ok = this.initGL();
    this.bind();
    this.resize();
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
  }

  initGL() {
    const gl = this.canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return false;
    this.gl = gl;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.prog = p;
    this.u = {};
    ["u_center","u_size","u_scale","u_R","u_k","u_res","u_tex","u_hasTex","u_alpha","u_imgAsp","u_radius","u_fallback","u_rim","u_hot"].forEach(n => { this.u[n] = gl.getUniformLocation(p, n); });
    const SEG = 18, verts = [], idx = [];
    for (let y = 0; y <= SEG; y++) for (let x = 0; x <= SEG; x++) verts.push(x / SEG, y / SEG);
    for (let y = 0; y < SEG; y++) for (let x = 0; x < SEG; x++) { const i = y * (SEG + 1) + x; idx.push(i, i + 1, i + SEG + 1, i + 1, i + SEG + 2, i + SEG + 1); }
    this.count = idx.length;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, "a_pos"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.scratch = document.createElement("canvas");
    return true;
  }

  // ---------- layout ----------
  setItems(items, { introAnim = true, focusId = null } = {}) {
    this.items = items || [];
    const n = Math.max(1, this.items.length);
    this.cols = Math.max(4, Math.ceil(Math.sqrt(n * 1.15)));
    this.rows = Math.max(4, Math.ceil(n / this.cols));
    this.colShift = Array.from({ length: this.cols }, (_, c) => ((c * 0.618) % 1));
    // rotate the list so the focused work sits on the tile nearest the centre of the lens
    const fi = focusId ? this.items.findIndex(x => x.id === focusId) : -1;
    if (fi >= 0 && this.items.length) {
      const c = Math.floor(this.cam.x / this.cellW);
      const cm = ((c % this.cols) + this.cols) % this.cols;
      const r = Math.floor(this.cam.y / this.cellH - this.colShift[cm]);
      const rm = ((r % this.rows) + this.rows) % this.rows;
      const target = (rm * this.cols + cm + Math.floor(r / this.rows) * 3 + this.items.length * 1000) % this.items.length;
      const shift = ((fi - target) % this.items.length + this.items.length) % this.items.length;
      this.items = [...this.items.slice(shift), ...this.items.slice(0, shift)];
      // nudge the camera so that tile is dead centre
      const t = this.tileRect(c, r);
      this.cam.x = t.x + t.w / 2; this.cam.y = t.y + t.h / 2;
    }
    if (introAnim && !this.reduced) this.playIntro();
  }

  playIntro() {
    this.intro = { t0: performance.now(), dur: 1900, sx: this.cam.x, sy: this.cam.y, dx: -this.cellW * 2.4, dy: this.cellH * 1.1 };
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    const mobile = this.w < 720;
    this.R = mobile ? Math.min(this.w * 0.68, this.h * 0.46) : Math.min(this.h * 0.56, this.w * 0.44);
    this.k = mobile ? 0.86 : 0.92;
    this.cellW = this.R * (mobile ? 0.62 : 0.5);
    this.cellH = this.cellW * 1.28;
    this.gap = this.cellW * 0.065;
    this.radius = this.cellW * 0.055;
    if (this.opts.onLayout) this.opts.onLayout({ R: this.R, w: this.w, h: this.h });
  }

  tileAt(c, r) {
    const n = this.items.length; if (!n) return null;
    const cm = ((c % this.cols) + this.cols) % this.cols;
    const rm = ((r % this.rows) + this.rows) % this.rows;
    return this.items[(rm * this.cols + cm + Math.floor(r / this.rows) * 3 + n * 1000) % n];
  }

  // world-space rect of tile (c, r)
  tileRect(c, r) {
    const cm = ((c % this.cols) + this.cols) % this.cols;
    const x = c * this.cellW + this.gap / 2;
    const y = (r + this.colShift[cm]) * this.cellH + this.gap / 2;
    return { x, y, w: this.cellW - this.gap, h: this.cellH - this.gap };
  }

  // screen (relative to centre) -> world
  unproject(px, py) {
    const R = this.R * this.zoom, k = this.k * this.spread;
    const len = Math.hypot(px, py), d = len / R;
    if (d >= 0.995) return null;
    const dist = Math.asin(d) * R * k;
    const s = len > 1e-4 ? dist / len : 0;
    return { x: px * s + this.cam.x, y: py * s + this.cam.y };
  }
  project(wx, wy) {
    const R = this.R * this.zoom, k = this.k * this.spread;
    const x = wx - this.cam.x, y = wy - this.cam.y, dist = Math.hypot(x, y);
    const th = Math.min(dist / (R * k), Math.PI / 2), sr = R * Math.sin(th);
    const s = dist > 1e-4 ? sr / dist : 0;
    return { x: x * s + this.w / 2, y: y * s + this.h / 2 };
  }

  hit(clientX, clientY) {
    const b = this.canvas.getBoundingClientRect();
    const p = this.unproject(clientX - b.left - this.w / 2, clientY - b.top - this.h / 2);
    if (!p || !this.items.length) return null;
    const c = Math.floor(p.x / this.cellW);
    const cm = ((c % this.cols) + this.cols) % this.cols;
    const r = Math.floor(p.y / this.cellH - this.colShift[cm]);
    const t = this.tileRect(c, r);
    if (p.x < t.x || p.x > t.x + t.w || p.y < t.y || p.y > t.y + t.h) return null;
    return { item: this.tileAt(c, r), c, r };
  }

  screenRect(c, r) {
    const t = this.tileRect(c, r), b = this.canvas.getBoundingClientRect();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      if (i > 0 && i < 4 && j > 0 && j < 4) continue;
      const s = this.project(t.x + t.w * i / 4, t.y + t.h * j / 4);
      x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x); y1 = Math.max(y1, s.y);
    }
    return { left: x0 + b.left, top: y0 + b.top, width: x1 - x0, height: y1 - y0 };
  }

  // ---------- textures ----------
  texFor(item) {
    let t = this.tex.get(item.id);
    if (!t) { t = { state: "queued", alpha: 0, asp: 0.8 }; this.tex.set(item.id, t); this.queue.push(item); this.pump(); }
    return t;
  }
  pump() {
    while (this.loading < CONCURRENCY && this.queue.length) {
      const item = this.queue.shift();
      this.loading++;
      this.loadImage(item.img, true).catch(() => this.loadImage("/api/img?u=" + encodeURIComponent(item.img), false))
        .then(img => this.upload(item, img))
        .catch(() => { const t = this.tex.get(item.id); if (t) t.state = "failed"; })
        .finally(() => { this.loading--; this.pump(); });
    }
  }
  loadImage(src, cors) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.decoding = "async";
      im.onload = () => (im.naturalWidth ? res(im) : rej());
      im.onerror = rej;
      im.src = src;
    });
  }
  upload(item, img) {
    const gl = this.gl, t = this.tex.get(item.id); if (!t || !gl) return;
    const sc = Math.min(1, MAX_TEX / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
    const cv = this.scratch; cv.width = w; cv.height = h;
    const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0, w, h);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); }
    catch (e) { gl.deleteTexture(tex); t.state = "failed"; return; }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    t.tex = tex; t.asp = w / h; t.state = "ready";
    if (this.opts.onTexture) this.opts.onTexture(item);
  }
  readyFraction(ids) {
    if (!ids.length) return 1;
    let n = 0; ids.forEach(id => { const t = this.tex.get(id); if (t && (t.state === "ready" || t.state === "failed")) n++; });
    return n / ids.length;
  }
  // which items are on the visible face right now (for preloading before the intro)
  visibleItems() {
    const out = new Set();
    this.eachVisible((c, r, it) => out.add(it));
    return [...out];
  }

  // ---------- input ----------
  bind() {
    const cv = this.canvas;
    this.onDown = e => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      cv.setPointerCapture(e.pointerId);
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 };
      this.vel.x = this.vel.y = 0;
      this.lastInput = performance.now();
      this.intro = null;
      cv.classList.add("grabbing");
    };
    this.onMove = e => {
      if (this.drag && e.pointerId === this.drag.id) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y, now = performance.now();
        const dt = Math.max(1, now - this.drag.t);
        const gain = 1.35 * this.spread;
        this.cam.x -= dx * gain; this.cam.y -= dy * gain;
        this.vel.x = (-dx * gain / dt) * 16.7 * 0.6 + this.vel.x * 0.4;
        this.vel.y = (-dy * gain / dt) * 16.7 * 0.6 + this.vel.y * 0.4;
        this.drag.x = e.clientX; this.drag.y = e.clientY; this.drag.t = now;
        this.drag.moved = Math.max(this.drag.moved, Math.hypot(e.clientX - this.drag.sx, e.clientY - this.drag.sy));
        if (this.drag.moved > 6) this.spreadTarget = 1.12;
        this.lastInput = now;
      }
      this.pointer = { x: e.clientX, y: e.clientY };
    };
    this.onUp = e => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      const moved = this.drag.moved;
      if (performance.now() - this.drag.t > 80) { this.vel.x *= 0.2; this.vel.y *= 0.2; }
      this.drag = null;
      this.spreadTarget = 1;
      cv.classList.remove("grabbing");
      if (moved < 6 && this.opts.onOpen) {
        const h = this.hit(e.clientX, e.clientY);
        if (h && h.item) this.opts.onOpen(h.item, this.screenRect(h.c, h.r));
      }
    };
    this.onLeave = () => { this.pointer = null; };
    this.onWheel = e => {
      e.preventDefault();
      this.cam.x += e.deltaX * 0.9; this.cam.y += e.deltaY * 0.9;
      this.vel.x = e.deltaX * 0.12; this.vel.y = e.deltaY * 0.12;
      this.lastInput = performance.now(); this.intro = null;
    };
    cv.addEventListener("pointerdown", this.onDown);
    window.addEventListener("pointermove", this.onMove, { passive: true });
    window.addEventListener("pointerup", this.onUp);
    window.addEventListener("pointercancel", this.onUp);
    cv.addEventListener("pointerleave", this.onLeave);
    cv.addEventListener("wheel", this.onWheel, { passive: false });
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(cv);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    const cv = this.canvas;
    cv.removeEventListener("pointerdown", this.onDown);
    window.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerup", this.onUp);
    window.removeEventListener("pointercancel", this.onUp);
    cv.removeEventListener("pointerleave", this.onLeave);
    cv.removeEventListener("wheel", this.onWheel);
    this.ro && this.ro.disconnect();
    if (this.gl) this.tex.forEach(t => t.tex && this.gl.deleteTexture(t.tex));
    this.tex.clear();
  }

  setPaused(p) { this.paused = p; if (!p) { this.last = performance.now(); } }

  // ---------- frame ----------
  eachVisible(fn) {
    if (!this.items.length) return;
    const R = this.R * this.zoom, k = this.k * this.spread;
    const reach = R * k * Math.PI / 2 + this.cellH;
    const c0 = Math.floor((this.cam.x - reach) / this.cellW), c1 = Math.ceil((this.cam.x + reach) / this.cellW);
    for (let c = c0; c <= c1; c++) {
      const cm = ((c % this.cols) + this.cols) % this.cols;
      const r0 = Math.floor((this.cam.y - reach) / this.cellH - this.colShift[cm]) - 1;
      const r1 = Math.ceil((this.cam.y + reach) / this.cellH - this.colShift[cm]) + 1;
      for (let r = r0; r <= r1; r++) {
        const t = this.tileRect(c, r);
        const cx = t.x + t.w / 2 - this.cam.x, cy = t.y + t.h / 2 - this.cam.y;
        if (Math.hypot(cx, cy) - Math.hypot(t.w, t.h) / 2 > R * k * 1.56) continue;
        fn(c, r, this.tileAt(c, r), t, cx, cy);
      }
    }
  }

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(48, now - (this.last || now)) / 16.7; this.last = now;
    if (this.paused || !this.ok) return;

    // intro: lens grows from a bead to full size while the wall glides into place
    if (this.intro) {
      const p = Math.min(1, (now - this.intro.t0) / this.intro.dur);
      const e = 1 - Math.pow(1 - p, 4);
      this.zoom = 0.18 + 0.82 * e;
      this.cam.x = this.intro.sx + this.intro.dx * (1 - e);
      this.cam.y = this.intro.sy + this.intro.dy * (1 - e);
      if (p >= 1) { this.intro = null; this.lastInput = now; }
    } else {
      this.zoom += (1 - this.zoom) * 0.1 * dt;
      if (!this.drag) {
        const f = Math.pow(0.935, dt);
        this.vel.x *= f; this.vel.y *= f;
        // gentle drift when idle
        if (!this.reduced && now - this.lastInput > 2200) {
          const tx = 0.28, ty = 0.12, ease = 0.02 * dt;
          this.vel.x += (tx - this.vel.x) * ease; this.vel.y += (ty - this.vel.y) * ease;
        }
        this.cam.x += this.vel.x * dt; this.cam.y += this.vel.y * dt;
      }
    }
    this.spread += (this.spreadTarget - this.spread) * 0.12 * dt;

    // hover
    let hov = null;
    if (this.pointer && !this.drag && this.opts.onHover !== undefined) {
      const h = this.hit(this.pointer.x, this.pointer.y);
      hov = h ? h.c + ":" + h.r : null;
      if (hov !== this.hover) { this.hover = hov; this.opts.onHover && this.opts.onHover(h ? h.item : null); }
      this.canvas.style.cursor = this.drag ? "grabbing" : h ? "pointer" : "grab";
    } else if (this.hover && !this.pointer) { this.hover = null; this.opts.onHover && this.opts.onHover(null); }

    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.uniform1f(this.u.u_R, this.R * this.zoom);
    gl.uniform1f(this.u.u_k, this.k * this.spread);
    gl.uniform2f(this.u.u_res, this.w, this.h);
    gl.uniform1f(this.u.u_radius, this.radius);
    gl.uniform3fv(this.u.u_fallback, this.fallback);
    gl.uniform3fv(this.u.u_rim, this.rim);
    gl.uniform1i(this.u.u_tex, 0);
    gl.activeTexture(gl.TEXTURE0);

    const seen = new Set();
    this.eachVisible((c, r, item, t, cx, cy) => {
      const key = c + ":" + r; seen.add(key);
      const tx = this.texFor(item);
      if (tx.state === "ready") tx.alpha = Math.min(1, tx.alpha + 0.06 * dt);
      let h = this.hoverAmt.get(key) || 0;
      h += ((key === this.hover ? 1 : 0) - h) * 0.18 * dt;
      if (h > 0.002) this.hoverAmt.set(key, h); else this.hoverAmt.delete(key);
      gl.uniform2f(this.u.u_center, cx, cy);
      gl.uniform2f(this.u.u_size, t.w, t.h);
      gl.uniform1f(this.u.u_scale, 1 + 0.045 * h);
      gl.uniform1f(this.u.u_hot, h);
      gl.uniform1f(this.u.u_hasTex, tx.state === "ready" ? 1 : 0);
      gl.uniform1f(this.u.u_alpha, tx.alpha);
      gl.uniform1f(this.u.u_imgAsp, tx.asp || 0.8);
      if (tx.state === "ready") gl.bindTexture(gl.TEXTURE_2D, tx.tex);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    });
    if (this.hoverAmt.size > 40) for (const k of this.hoverAmt.keys()) if (!seen.has(k)) this.hoverAmt.delete(k);
  }
}
