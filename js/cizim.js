/* Önder Ofset — çizimler.
   Kütüğün halkaları, kutunun açınımı, baskı resmi ve logo tek yerden gelir:
   aynı açınım WebGL kutusunu, SVG teknik çizimini ve kutu baskısını üretir. */
(function () {
  const YIL = Math.max(20, Math.min(60, new Date().getFullYear() - 1993)); // her halka bir yıl

  /* ---------- gövde eğrileri (yarıçap, yükseklik) ---------- */
  const GLN = 241;
  const top = (r) => Array.from({ length: GLN }, (_, i) => { const a = (i / (GLN - 1)) * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r]; });
  const diz = (knots) => Array.from({ length: GLN }, (_, i) => {
    const v = i / (GLN - 1); let k = 0; while (k < knots.length - 2 && v > knots[k + 1][0]) k++;
    const a = knots[k], b = knots[k + 1], t = (v - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  });
  const gl = { damla: top(0.66), balon: top(0.82), tabaka: diz([[0, 0, -1], [0.25, 1, -1], [0.75, 1, 1], [1, 0, 1]]) };
  const names = Object.keys(gl);

  // Tabaka 78 x 60 cm, yarı ölçü (dar ekranda dik durur)
  const CM = 0.025, tabaka = (dik) => (dik ? [30 * CM, 39 * CM] : [39 * CM, 30 * CM]);

  /* ---------- kutu açınımı ---------- */
  const W = 0.8, H = 1.1, D = 0.45, g = 0.1, t = 0.16, f = 0.3;
  const x1 = W / 2, x2 = x1 + D, x3 = x2 + W, l1 = -x1, l2 = l1 - D, l3 = l2 - g, yt = H / 2, yb = -yt;
  const KUTU = {
    W, H, D, x0: l3, x1: x3, y0: yb - D - t, y1: yt + D + t,
    kesim: [[l1, yt], [l1, yt + D], [l1 + 0.05, yt + D + t], [x1 - 0.05, yt + D + t], [x1, yt + D], [x1, yt], [x1 + 0.03, yt + f], [x2 - 0.07, yt + f], [x2, yt], [x3, yt], [x3, yb], [x2, yb], [x2 - 0.07, yb - f], [x1 + 0.03, yb - f], [x1, yb], [x1, yb - D], [x1 - 0.05, yb - D - t], [l1 + 0.05, yb - D - t], [l1, yb - D], [l1, yb], [l1 - 0.03, yb - f], [l2 + 0.07, yb - f], [l2, yb], [l3, yb + 0.07], [l3, yt - 0.07], [l2, yt], [l2 + 0.07, yt + f], [l1 - 0.03, yt + f]],
    kirim: [[l2, yb, l2, yt], [l1, yb, l1, yt], [x1, yb, x1, yt], [x2, yb, x2, yt], [l2, yt, x2, yt], [l2, yb, x2, yb], [l1, yt + D, x1, yt + D], [l1, yb - D, x1, yb - D]]
  };
  KUTU.w = KUTU.x1 - KUTU.x0; KUTU.h = KUTU.y1 - KUTU.y0;

  // Paneller: köşeler sol alt, sağ alt, sağ üst, sol üst. [ebeveyn, eksen, menteşe, yön, başla, bitir, açı]
  const PAN = [
    { q: [[l1, yb], [x1, yb], [x1, yt], [l1, yt]] },
    { q: [[x1, yb], [x2, yb], [x2, yt], [x1, yt]], up: 0, ax: "y", at: x1, s: 1, a: 0, b: 0.44 },
    { q: [[x2, yb], [x3, yb], [x3, yt], [x2, yt]], up: 1, ax: "y", at: x2, s: 1, a: 0.08, b: 0.52 },
    { q: [[l2, yb], [l1, yb], [l1, yt], [l2, yt]], up: 0, ax: "y", at: l1, s: -1, a: 0, b: 0.44 },
    { q: [[l3, yb + 0.07], [l2, yb], [l2, yt], [l3, yt - 0.07]], up: 3, ax: "y", at: l2, s: -1, a: 0.1, b: 0.4, k: 0.985 },
    { q: [[x1, yt], [x2, yt], [x2 - 0.07, yt + f], [x1 + 0.03, yt + f]], up: 1, ax: "x", at: yt, s: -1, a: 0.5, b: 0.66 },
    { q: [[l2, yt], [l1, yt], [l1 - 0.03, yt + f], [l2 + 0.07, yt + f]], up: 3, ax: "x", at: yt, s: -1, a: 0.5, b: 0.66 },
    { q: [[x1 + 0.03, yb - f], [x2 - 0.07, yb - f], [x2, yb], [x1, yb]], up: 1, ax: "x", at: yb, s: 1, a: 0.44, b: 0.58 },
    { q: [[l2 + 0.07, yb - f], [l1 - 0.03, yb - f], [l1, yb], [l2, yb]], up: 3, ax: "x", at: yb, s: 1, a: 0.44, b: 0.58 },
    { q: [[l1, yb - D], [x1, yb - D], [x1, yb], [l1, yb]], up: 0, ax: "x", at: yb, s: 1, a: 0.54, b: 0.8 },
    { q: [[l1 + 0.05, yb - D - t], [x1 - 0.05, yb - D - t], [x1, yb - D], [l1, yb - D]], up: 9, ax: "x", at: yb - D, s: 1, a: 0.5, b: 0.7, k: 0.97 },
    { q: [[l1, yt], [x1, yt], [x1, yt + D], [l1, yt + D]], up: 0, ax: "x", at: yt, s: -1, a: 0.68, b: 1 },
    { q: [[l1, yt + D], [x1, yt + D], [x1 - 0.05, yt + D + t], [l1 + 0.05, yt + D + t]], up: 11, ax: "x", at: yt + D, s: -1, a: 0.6, b: 0.84, k: 0.97 }
  ];
  const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const mul = (A, B) => { const C = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) C[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c] + (c === 3 ? A[r * 4 + 3] : 0); return C; };
  const buf = new Float32Array(PAN.length * 6 * 8), mats = [];
  // Katlama 0 (düz) .. 1 (kapalı kutu): konum, normal, baskı koordinatı
  function koli(fold) {
    let n = 0;
    PAN.forEach((p, i) => {
      if (p.up === undefined) mats[i] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
      else {
        const a = p.s * ease((fold - p.a) / (p.b - p.a)) * (Math.PI / 2) * (p.k || 1), c = Math.cos(a), s = Math.sin(a), h = p.at;
        const L = p.ax === "y" ? [c, 0, s, h - c * h, 0, 1, 0, 0, -s, 0, c, s * h] : [1, 0, 0, 0, 0, c, -s, h - c * h, 0, s, c, -s * h];
        mats[i] = mul(mats[p.up], L);
      }
      const M = mats[i], k = ease(fold / 0.5), ox = (-(KUTU.x0 + KUTU.x1) / 2) * (1 - k), oz = (D / 2) * k;
      [0, 1, 2, 0, 2, 3].forEach((j) => {
        const [x, y] = p.q[j];
        buf[n++] = M[0] * x + M[1] * y + M[3] + ox; buf[n++] = M[4] * x + M[5] * y + M[7]; buf[n++] = M[8] * x + M[9] * y + M[11] + oz;
        buf[n++] = M[2]; buf[n++] = M[6]; buf[n++] = M[10];
        buf[n++] = (x - KUTU.x0) / KUTU.w; buf[n++] = (KUTU.y1 - y) / KUTU.h;
      });
    });
    return buf;
  }
  // Açınım -> SVG yolu. u birim başına piksel
  const acinim = (cx, cy, u) => "M" + KUTU.kesim.map(([x, y]) => `${(cx + x * u).toFixed(2)} ${(cy - y * u).toFixed(2)}`).join("L") + "Z";
  const kirim = (cx, cy, u) => KUTU.kirim.map(([a, b, c, d]) => `M${(cx + a * u).toFixed(2)} ${(cy - b * u).toFixed(2)}L${(cx + c * u).toFixed(2)} ${(cy - d * u).toFixed(2)}`).join("");

  /* ---------- halkalar ---------- */
  const wob = (a) => 1 + 0.035 * Math.sin(2 * a + 0.6) + 0.025 * Math.sin(3 * a + 2.1) + 0.012 * Math.sin(5 * a + 0.4);
  const halkaR = (k, R) => R * 0.9 * Math.pow((k + 0.55) / YIL, 0.94);
  function halka(cx, cy, r, k, n = 64) {
    let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, q = r * wob(a) * (1 + 0.006 * Math.sin(7 * a + k * 0.7)); d += (i ? "L" : "M") + (cx + Math.cos(a) * q).toFixed(1) + " " + (cy - Math.sin(a) * q).toFixed(1); }
    return d + "Z";
  }

  /* ---------- logo ve amblem ---------- */
  const LOGO = { w: 411.7, h: 68.8, d: "M14.3 17.5L22.3 18.4L24.3 19.1L27.3 21.3L30.5 26.5L31.7 32.5L31.7 54.5L30.6 59.5L28.7 63.5L26.3 65.9L23.3 67.6L18.3 68.8L13.3 68.8L9.3 67.9L5.3 65.9L2.3 62.5L0.9 59.5L0.1 55.5L0 31.5L1.1 26.5L3.2 22.5L5.3 20.5L9.3 18.4ZM7.7 0.5L8.3 0L23.3 2.1L23.8 3.5L23.8 10.5L23.3 11L8.3 8.8L7.7 7.5ZM14.3 26.1L11.6 27.5L9.9 30.5L9.9 55.5L11.1 58.5L12.6 59.5L15.3 60.1L17.3 60L18.3 59.9L20.4 58.5L21.7 55.5L21.8 31.5L20.8 28.5L19.3 27L17.3 26.2ZM45.2 18.5L46.3 18.1L55.3 18.1L55.7 18.5L68.3 46.5L68.8 44.5L69 18.5L69.3 18.1L77.4 18.5L77.7 67.5L76.3 68.1L69.3 68.1L68 67.5L55.5 39.5L54.3 37.8L54 38.5L54 67.5L53.3 68.1L46.3 68.1L45 67.5ZM92.2 18.5L107.3 18.1L112.3 19L115.3 20.1L118.3 22.3L120.7 25.5L122.7 32.5L122.8 51.5L121.6 58.5L118.8 63.5L114.3 66.7L110.3 67.8L93.3 68.1L92 67.5ZM102.3 27L101.8 27.5L101.8 58.5L102.3 59.5L106.3 59.4L108.3 58.9L110.8 57.5L112.5 54.5L112.9 51.5L112.7 32.5L111.3 29.5L108.3 27.3ZM136 18.5L136.3 18.1L161.3 18.1L161.7 18.5L161.8 26.5L161.3 27L146.3 27L145.7 27.5L145.7 37.5L146.3 38L157.3 38L158 38.5L158 45.5L157.3 46.8L146.3 46.8L145.7 47.5L145.7 56.5L145.7 58.5L146.3 59.5L161.3 59.5L162.3 59.8L162.7 60.5L162.3 67.9L136.3 68.1L135.8 67.5ZM175.9 18.5L176.3 18.1L191.3 18.1L196.3 19L201.3 21.3L203.6 23.5L204.8 25.5L206.3 30.5L206.3 35.5L205.5 39.5L203.3 43.1L199.1 46.5L208.1 67.5L207.3 68.1L198.3 68.1L197.3 66.8L189.8 48.5L189.3 48L186.3 48L185.3 48.5L185.3 67.5L184.3 68.1L176.3 68.1L175.7 67.5ZM186.3 26.1L185.7 26.5L185.3 27.5L185.7 39.5L191.3 39.8L194.6 38.5L195.5 37.5L196.7 34.5L196.7 31.5L195.4 28.5L193.3 27L190.3 26.1ZM233.3 17.5L240.3 18.2L245.3 20.9L247.6 23.5L248.6 25.5L249.6 28.5L250 32.5L250 53.5L249.7 57.5L248.8 60.5L246.3 64.3L243.3 66.9L236.3 68.8L231.3 68.7L227.3 67.9L223.3 65.5L222.1 64.5L219.8 60.5L218.7 55.5L218.7 31.5L219.9 25.5L221.8 22.5L224.3 20L228.3 18.2ZM232.3 26.3L230 27.5L228.8 29.5L228.3 31.5L228.4 55.5L229 57.5L231.3 59.7L236.3 59.9L238.3 59L239.6 57.5L240.3 54.5L240.2 31.5L239.8 29.5L238.3 27.3L235.3 26.1ZM263.2 18.5L264.3 18.1L287.3 18.1L287.8 18.5L288 26.5L287.3 27L273.3 27L272.8 27.5L272.8 37.5L273.3 38L283.3 38L284.7 38.5L284.4 46.5L279.3 46.8L273.3 46.8L272.8 47.5L272.8 67.5L272.3 68.1L264.3 68.1L263 67.5ZM311.3 17.5L318.3 18.1L322.8 20.5L326.3 24.5L327.8 27.5L328.3 31.5L328.3 33.5L327.3 34.1L320.3 34.1L319.7 33.5L319.7 31.5L318.4 28.5L317.3 27.3L314.3 26.1L311.3 26.1L309.3 27L307.1 29.5L306.7 31.5L307 33.5L308.5 35.5L310.3 36.7L318.3 39.2L322.3 41.1L325.7 44.5L327.7 48.5L328.3 55.5L326.7 61.5L324.5 64.5L321.3 66.9L319.3 67.9L315.3 68.8L309.3 68.6L306.3 67.7L303.3 65.9L300.1 62.5L299 60.5L297.8 55.5L297.8 51.5L298.3 50.8L305.3 50.8L306.7 51.5L306.9 56.5L308.3 58.7L310.3 59.9L314.3 60.1L316.3 59.7L318.3 58L319.1 56.5L319.7 52.5L318.8 49.5L315.3 47.4L307.3 44.9L303.3 42.7L300.3 39.5L298.1 34.5L298.1 28.5L299.1 25.5L301.1 22.5L305.3 19.1ZM343 18.5L343.3 18.1L368.3 18.1L368.8 18.5L369 26.5L368.3 27L353.3 27L352.7 27.5L352.7 37.5L353.3 38L364.3 38L365 38.5L365 45.5L364.3 46.8L353.3 46.8L352.7 47.5L352.7 56.5L352.7 58.5L353.3 59.5L368.3 59.5L369.3 59.8L369.7 60.5L369.3 67.9L343.3 68.1L342.8 67.5ZM380 18.5L380.3 18.1L410.3 18.1L411.4 18.5L411.7 26.5L411.3 26.8L401.3 27L400.7 27.5L400.7 56.5L400.7 67.5L400.3 67.9L391.3 68.1L390.8 67.5L390.8 27.5L390.3 27L380.3 27L379.8 26.5Z" };
  // Amblem 512 x 512: harfler logodaki Ò ve O ile aynı oranda
  const AMBLEM = `<circle cx="256" cy="256" r="238" fill="none" stroke="currentColor" stroke-width="26"/><g fill="none" stroke="currentColor" stroke-width="37"><rect x="147.5" y="188.5" width="81" height="154" rx="37"/><rect x="283.5" y="188.5" width="81" height="154" rx="37"/></g><path fill="currentColor" d="M158.8 105L216.8 112.7L217.5 145.8L157.6 137Z"/>`;
  function amblem(x, cx, cy, r, color) {
    const k = r / 251; x.save(); x.translate(cx - 256 * k, cy - 256 * k); x.scale(k, k); x.strokeStyle = x.fillStyle = color;
    x.lineWidth = 26; x.beginPath(); x.arc(256, 256, 238, 0, 7); x.stroke(); x.lineWidth = 37;
    [147.5, 283.5].forEach((q) => { x.beginPath(); x.roundRect(q, 188.5, 81, 154, 37); x.stroke(); });
    x.beginPath(); x.moveTo(158.8, 105); x.lineTo(216.8, 112.7); x.lineTo(217.5, 145.8); x.lineTo(157.6, 137); x.fill(); x.restore();
  }
  function logo(x, cx, cy, w, color) { const k = w / LOGO.w; x.save(); x.translate(cx - w / 2, cy - (43 * k)); x.scale(k, k); x.fillStyle = color; x.fill(new Path2D(LOGO.d), "evenodd"); x.restore(); }

  /* ---------- kutunun baskısı (alfa = bıçağın içi) ---------- */
  function kutuBaski() {
    const c = document.createElement("canvas"), S = 620; c.width = Math.round(KUTU.w * S); c.height = Math.round(KUTU.h * S); const x = c.getContext("2d");
    const X = (v) => (v - KUTU.x0) * S, Y = (v) => (KUTU.y1 - v) * S;
    x.beginPath(); KUTU.kesim.forEach(([a, b], i) => (i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b)))); x.closePath(); x.save(); x.clip();
    x.fillStyle = "#fbfcff"; x.fillRect(0, 0, c.width, c.height);
    // halkalar ön yüzün ortasından bütün kutuya yayılır
    x.lineJoin = "round";
    for (let k = 4; k < 44; k++) { x.strokeStyle = "#e4022c"; x.lineWidth = 3 + 11 * Math.pow(Math.abs(Math.sin(k * 1.7 + 0.5)), 1.5); x.stroke(new Path2D(halka(X(0), Y(0.06), 30 + k * 27, k, 120))); }
    // üst ve alt kapak düz kırmızı
    x.fillStyle = "#e4022c"; [[l1, yt + D + t, x1, yt], [l1, yb, x1, yb - D - t]].forEach(([a, b, d, e]) => x.fillRect(X(a), Y(b), X(d) - X(a), Y(e) - Y(b)));
    amblem(x, X(0), Y(yt + D / 2), 92, "#fff"); amblem(x, X(0), Y(yb - D / 2), 92, "#fff");
    // ön yüz: amblem ve logo
    x.fillStyle = "#fbfcff"; x.beginPath(); x.arc(X(0), Y(0.06), 158, 0, 7); x.fill(); amblem(x, X(0), Y(0.06), 140, "#e4022c");
    x.fillStyle = "#e4022c"; x.fillRect(X(l1), Y(yb + 0.2), X(x1) - X(l1), 0.2 * S); logo(x, X(0), Y(yb + 0.1), 0.6 * S, "#fff");
    // arka yüz: slogan
    const bx = X((x2 + x3) / 2); x.fillStyle = "#fbfcff"; x.fillRect(X(x2), Y(yt), X(x3) - X(x2), H * S); x.fillStyle = "#e4022c"; x.textAlign = "center"; x.font = `800 74px Anybody, "Arial Black", sans-serif`; ["Kütükten", "kutuya"].forEach((s, i) => x.fillText(s, bx, Y(0.1) + i * 80, W * S * 0.76)); x.font = `500 34px Instrument, sans-serif`; x.fillText("Bursa, 1993", bx, Y(-0.22));
    // renk kontrol şeridi, yan yüz
    ["#00a3e0", "#e5007d", "#ffe500", "#111216"].forEach((q, i) => { x.fillStyle = q; x.beginPath(); x.arc(X(l2 + 0.1 + i * 0.083), Y(yb + 0.1), 20, 0, 7); x.fill(); });
    x.restore(); return c;
  }

  /* ---------- baskı resmi: Uludağ, orman, teleferik ---------- */
  const RW = 2048, RH = 1576; let resimT = null;
  function resim() {
    if (resimT) return resimT;
    const c = document.createElement("canvas"); c.width = RW; c.height = RH; const x = c.getContext("2d");
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const gr = (y0, y1, st) => { const q = x.createLinearGradient(0, y0, 0, y1); st.forEach((a) => q.addColorStop(a[0], a[1])); return q; };
    x.fillStyle = gr(0, 1020, [[0, "#0f7fc2"], [0.28, "#58b7de"], [0.5, "#f7a5c0"], [0.72, "#ff9a5c"], [1, "#ffe27a"]]); x.fillRect(0, 0, RW, RH);
    // güneş: yaş halkaları gibi
    const sx = 1330, sy = 560;
    for (let k = YIL - 1; k >= 0; k--) { const r = halkaR(k, 330); x.fillStyle = k % 2 ? "#ff4f3d" : "#ffd23d"; x.globalAlpha = k > 25 ? 0.35 : 1; x.fill(new Path2D(halka(sx, sy, r, k, 90))); }
    x.globalAlpha = 1; x.fillStyle = "#fff3b8"; x.beginPath(); x.arc(sx, sy, 26, 0, 7); x.fill();
    // bulutlar
    for (let i = 0; i < 13; i++) { const cx = rnd() * RW, cy = 120 + rnd() * 560, w = 130 + rnd() * 300, h = 10 + rnd() * 16; x.fillStyle = cy < 400 ? "rgba(255,255,255,.78)" : "rgba(255,226,190,.75)"; x.beginPath(); x.ellipse(cx, cy, w, h, 0, 0, 7); x.ellipse(cx + w * 0.35, cy - h * 1.3, w * 0.5, h, 0, 0, 7); x.ellipse(cx - w * 0.3, cy - h * 0.9, w * 0.35, h * 0.8, 0, 0, 7); x.fill(); }
    // Uludağ
    const dag = (pts, st, kar) => {
      x.fillStyle = gr(Math.min(...pts.map((p) => p[1])), 1250, st); x.beginPath(); x.moveTo(-20, RH); pts.forEach((p) => x.lineTo(p[0], p[1])); x.lineTo(RW + 20, RH); x.fill();
      if (kar) pts.forEach((p, i) => { if (!p[2]) return; const a = pts[i - 1], b = pts[i + 1], k = p[2]; x.fillStyle = "#fbfdff"; x.beginPath(); x.moveTo(p[0], p[1]); const L = (q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; const l = L(b, k), r = L(a, k); x.lineTo(l[0], l[1]); const n = 7; for (let j = 1; j < n; j++) { const f = j / n; x.lineTo(l[0] + (r[0] - l[0]) * f, l[1] + (r[1] - l[1]) * f + (j % 2 ? 46 : -14) * (0.6 + rnd() * 0.7)); } x.lineTo(r[0], r[1]); x.closePath(); x.fill(); x.fillStyle = "rgba(70,90,190,.3)"; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(l[0], l[1]); x.lineTo(l[0] + (r[0] - l[0]) * 0.32, l[1] + (r[1] - l[1]) * 0.32 + 34); x.closePath(); x.fill(); });
    };
    dag([[-20, 900], [180, 760], [330, 690, 0.5], [470, 770], [640, 590], [840, 430, 0.5], [1010, 560], [1120, 640], [1290, 780], [1500, 760], [1660, 700, 0.4], [1850, 800], [2068, 760]], [[0, "#5a68c9"], [0.5, "#a666b8"], [1, "#f28f9e"]], true);
    dag([[-20, 980], [160, 930], [380, 860], [560, 930], [780, 850], [1000, 900], [1240, 960], [1480, 880], [1760, 940], [2068, 850]], [[0, "#34549f"], [1, "#7a5ea8"]], false);
    // teleferik direkleri ve hattı
    x.strokeStyle = "#1d2740"; x.lineWidth = 5; x.beginPath(); x.moveTo(-20, 1010); x.lineTo(2068, 470); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(-20, 1034); x.lineTo(2068, 494); x.stroke();
    [[300, 927], [980, 751], [1700, 565]].forEach(([a, b]) => { x.lineWidth = 11; x.beginPath(); x.moveTo(a - 30, RH); x.lineTo(a, b - 8); x.lineTo(a + 30, RH); x.stroke(); x.lineWidth = 5; for (let y = b + 60; y < 1250; y += 60) { const q = ((y - b) / (RH - b)) * 30; x.beginPath(); x.moveTo(a - q, y); x.lineTo(a + q, y + 44); x.moveTo(a + q, y); x.lineTo(a - q, y + 44); x.stroke(); } x.lineWidth = 12; x.beginPath(); x.moveTo(a - 46, b + 10); x.lineTo(a + 46, b - 14); x.stroke(); });
    // çam: kat kat, kenarı dişli
    const cam = (px, py, h, a, b) => {
      const n = Math.max(5, Math.round(h / 34)); x.fillStyle = a; x.beginPath(); x.moveTo(px, py - h);
      const R = []; for (let i = 1; i <= n; i++) { const f2 = i / n, w = h * 0.23 * Math.pow(f2, 0.85) * (0.86 + rnd() * 0.28), y = py - h + h * f2 * 0.96; R.push([w, y]); }
      R.forEach(([w, y]) => { x.lineTo(px + w, y); x.lineTo(px + w * 0.46, y - h * 0.012); }); x.lineTo(px, py); R.reverse().forEach(([w, y]) => { x.lineTo(px - w * 0.46, y - h * 0.012); x.lineTo(px - w, y); }); x.closePath(); x.fill();
      x.fillStyle = b; x.beginPath(); x.moveTo(px, py - h); R.reverse().forEach(([w, y]) => { x.lineTo(px - w, y); x.lineTo(px - w * 0.4, y - h * 0.012); }); x.lineTo(px - h * 0.012, py); x.closePath(); x.fill();
    };
    const sira = (n, y, dy, h, dh, a, b) => { for (let i = 0; i < n; i++) cam((i + rnd()) * (RW / n), y + rnd() * dy, h + rnd() * dh, a[Math.floor(rnd() * a.length)], b); };
    sira(70, 1060, 40, 90, 60, ["#3f6fa8", "#4a7db0"], "rgba(255,190,170,.28)");
    x.fillStyle = "#2c6d86"; x.fillRect(0, 1080, RW, RH);
    sira(58, 1170, 60, 150, 90, ["#25707f", "#2f8284", "#1f6478"], "rgba(255,200,120,.3)");
    x.fillStyle = "#17544f"; x.fillRect(0, 1200, RW, RH);
    sira(40, 1330, 70, 240, 130, ["#15564c", "#1c6a4e", "#0f4844"], "rgba(250,214,90,.24)");
    x.fillStyle = "#0c3530"; x.fillRect(0, 1360, RW, RH);
    sira(24, 1580, 60, 360, 230, ["#0a2c2a", "#0e3a2f", "#082422"], "rgba(120,200,90,.16)");
    // yakın çerçeve
    [[70, 1640, 980], [250, 1680, 700], [1930, 1660, 900], [1760, 1690, 620]].forEach(([a, b, h]) => cam(a, b, h, "#051a1a", "rgba(40,120,90,.3)"));
    // kuşlar
    x.strokeStyle = "#1a2340"; x.lineWidth = 6; x.lineCap = "round"; [[560, 330, 30], [640, 290, 22], [480, 280, 18], [720, 360, 16], [1740, 250, 24], [1810, 290, 16]].forEach(([a, b, r]) => { x.beginPath(); x.moveTo(a - r, b - r * 0.35); x.quadraticCurveTo(a - r * 0.4, b - r * 0.7, a, b); x.quadraticCurveTo(a + r * 0.4, b - r * 0.7, a + r, b - r * 0.35); x.stroke(); });
    return (resimT = c);
  }
  function kabin() {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
    x.strokeStyle = "#1d2740"; x.lineWidth = 9; x.beginPath(); x.moveTo(128, 6); x.lineTo(128, 84); x.moveTo(104, 10); x.lineTo(152, 10); x.stroke();
    x.fillStyle = "#e4022c"; x.beginPath(); x.roundRect(40, 84, 176, 142, 34); x.fill(); x.fillStyle = "#ffffff"; x.fillRect(40, 178, 176, 12);
    x.fillStyle = "#bfe6f7"; [[56, 100, 42], [107, 100, 42], [158, 100, 42]].forEach(([a, b, w]) => { x.beginPath(); x.roundRect(a, b, w, 62, 10); x.fill(); }); x.fillStyle = "#8f0019"; x.fillRect(62, 222, 132, 8);
    return c;
  }

  /* ---------- düz siluetler (raf ve kayan yazı) ---------- */
  const SIL = {
    kutu: [190, 200, (c) => `<path fill="${c}" d="M8 52L98 12L182 44V150L96 192L8 152Z"/><path d="M8 52L96 88L182 44M96 88V192M52 70L140 28" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>`],
    canta: [160, 210, (c) => `<path fill="${c}" d="M14 62H146L156 206H4Z"/><path fill="none" stroke="${c}" stroke-width="9" d="M48 64V40Q48 8 80 8T112 40V64"/><path d="M14 62H146M122 62L134 206" fill="none" stroke="#fff" stroke-width="5"/><circle cx="48" cy="80" r="6" fill="#fff"/><circle cx="104" cy="80" r="6" fill="#fff"/>`],
    etiket: [130, 220, (c) => `<path fill="${c}" fill-rule="evenodd" d="M36 46H94L126 84V216H4V84ZM65 66a13 13 0 1 0 .1 0Z"/><path d="M65 76C58 40 88 34 80 4" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M26 132H104M26 154H104M26 176H74" stroke="#fff" stroke-width="7"/>`],
    katalog: [250, 170, (c) => `<path fill="${c}" d="M125 32C96 8 44 4 6 14V148C46 138 96 142 125 166C154 142 204 138 244 148V14C206 4 154 8 125 32Z"/><path d="M125 32V166M28 42C56 38 84 42 104 54M28 66C56 62 84 66 104 78M28 90C56 86 84 90 104 102M146 54C166 42 194 38 222 42V96C194 92 166 96 146 108Z" fill="none" stroke="#fff" stroke-width="5"/>`],
    dilim: [210, 210, (c) => `<path fill="${c}" d="${halka(105, 105, 94, 0, 80)}"/>` + [0.2, 0.34, 0.47, 0.59, 0.7, 0.8, 0.89].map((q, i) => `<path d="${halka(105, 105, 94 * q, i, 60)}" fill="none" stroke="#fff" stroke-width="${i % 2 ? 3 : 4.6}"/>`).join("") + `<path d="M105 105L176 62" stroke="#fff" stroke-width="4"/>`],
    cam: [160, 240, (c) => `<path fill="${c}" d="M80 4L112 62L98 60L128 112L110 108L144 164L120 158L154 212H90V236H70V212H6L40 158L16 164L50 108L32 112L62 60L48 62Z"/>`],
    tabaka: [230, 180, (c) => `<path fill="${c}" d="M6 8H224V126L176 174H6Z"/><path d="M224 126H176V174M30 34H118V100H30ZM140 34H200M140 54H200M140 74H180M30 124H150M30 144H120" fill="none" stroke="#fff" stroke-width="5"/>`]
  };
  const oran = (n) => SIL[n][0] / SIL[n][1];
  const sil = (n, c) => { const [w, h, f2] = SIL[n]; return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${f2(c)}</svg>`; };

  /* ---------- işler ---------- */
  const ISLER = [
    { id: "ceylan", ad: "Ceylan", musteri: "Ceylan Fırın", is: "Pasta kutuları", hizmet: "Gıda kutuları", tur: "kutu", odak: [0.42, 0.5], bg: ["#ffd5cd", "#ffb3a8", "#fff0ea"], ink: "#8a0014", metin: "Saplı pasta kutusundan kurabiye kutusuna aynı aile. Kırmızı zeminde ton üstüne ton bir desen." },
    { id: "bargello", ad: "Bargello", musteri: "Bargello", is: "Niche parfüm çantası", hizmet: "Karton poşetler", tur: "tanıtım", odak: [0.45, 0.6], bg: ["#1b1a20", "#0c0b10", "#3d3440"], ink: "#ecc67e", metin: "Siyah karton, özel kesim sap yeri ve ortada tek bir altın halka." },
    { id: "nexa", ad: "Nexa", musteri: "GBC Nexa", is: "Katalog", hizmet: "Broşür ve kataloglar", tur: "katalog", odak: [0.66, 0.6], bg: ["#0d7684", "#08525f", "#2aa9ae"], ink: "#f1fffe", metin: "Yatay bir proje kataloğu. Turkuaz kapakta bina çizimleri zemine karışıyor." },
    { id: "secen", ad: "Seçen", musteri: "Seçen Çiftliği", is: "Peynir kutusu", hizmet: "Gıda kutuları", tur: "kutu", odak: [0.5, 0.5], bg: ["#cfe8b4", "#a9d387", "#f0f8dc"], ink: "#3b1f78", metin: "Beyaz kutunun eteğinde yeşil bir çiftlik ufku, üstünde bir keçi silueti." },
    { id: "nutties", foto: "felicita", ad: "Nutties", musteri: "Nutties", is: "Çikolata kutusu", hizmet: "Gıda kutuları", tur: "kutu", odak: [0.35, 0.5], bg: ["#ffc6da", "#ff9dc0", "#ffe9ef"], ink: "#6a0f3c", metin: "Pembe zeminde papatyalar. Yukarı doğru genişleyen dik bir kutu." },
    { id: "oyun", foto: "turkiye", ad: "Oyun", musteri: "Toli Games", is: "Oyun seti", hizmet: "Oyun kartları ve kutu", tur: "tanıtım", odak: [0.45, 0.45], bg: ["#ffa033", "#f9821c", "#ffcb62"], ink: "#3a1200", metin: "Ülke haritası kutunun kapağında, şehirler kartların üstünde. Hepsi aynı tasarım dilinde." },
    { id: "ozdilek", ad: "Özdilek", musteri: "Özdilek", is: "Lokum kutusu", hizmet: "Gıda kutuları", tur: "kutu", odak: [0.5, 0.6], bg: ["#1c76b8", "#10528d", "#62aee2"], ink: "#ffffff", metin: "Kapaklı kutu. Çini desenini andıran mavi ve kırmızı iki seri." },
    { id: "viva", ad: "Viva", musteri: "Viva İskele", is: "Katalog", hizmet: "Broşür ve kataloglar", tur: "katalog", odak: [0.55, 0.6], bg: ["#0e3b34", "#08251f", "#1f6456"], ink: "#ead08c", metin: "Koyu yeşil kapakta tek bir altın işaret. Gerisi sessiz." }
  ];
  ISLER.forEach((p) => (p.foto = p.foto || p.id));
  const fotolar = {}, bekleyen = [];
  // fotolar.js açılıştan sonra yüklenir ve buraya teslim eder
  function fotoYukle(o) {
    Promise.all(Object.keys(o).map((k) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = () => { fotolar[k] = { img: i, w: o[k][0], h: o[k][1], src: o[k][2] }; r(); }; i.src = o[k][2]; }))).then(() => { fotoYukle.hazir = true; bekleyen.splice(0).forEach((f2) => f2()); });
  }
  const fotoBekle = (f2) => (fotoYukle.hazir ? f2() : bekleyen.push(f2));

  /* ---------- tram (halftone) — iki tuval de bunu kullanır ---------- */
  const TRAM = `
  const vec3 KAGIT=vec3(.965,.975,.992);
  const vec3 MC=vec3(0.,.63,.885),MM=vec3(.9,0.,.49),MY=vec3(1.,.9,.02),MK=vec3(.07,.07,.09);
  vec4 ayir(vec3 c){ float k=1.-max(c.r,max(c.g,c.b)); k=pow(k,1.45); return vec4(clamp(1.-c/max(1.-k,.001),0.,1.),k); }
  float nokta(float cov,vec2 q){ vec2 g=q-floor(q)-.5; float w=clamp((fwidth(q.x)+fwidth(q.y))*.85,.02,1.); float s=.5+.25*(cos(g.x*6.28318)+cos(g.y*6.28318)); return mix(smoothstep(-w,w,s-1.+cov)*smoothstep(0.,.05,cov),cov,smoothstep(.55,1.,w)); }
  mat2 aci(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
  const float AC=.2618,AM=1.309,AY=0.,AK=.7854;`;

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  window.ONDER = { YIL, GLN, gl, names, tabaka, KUTU, koli, acinim, kirim, halka, halkaR, LOGO, AMBLEM, amblem, logo, kutuBaski, resim, kabin, RW, RH, sil, oran, ISLER, fotolar, fotoYukle, fotoBekle, TRAM, TRAMSIK: 168, hex };
})();
