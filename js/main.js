/* Önder Ofset — sahne yönetimi (GSAP)
   Kaydırma konumu tek bir "hikâye" durumuna çevrilir; WebGL, SVG ve metin hep o durumu okur. */
(function () {
  // yenilemede hep baştan: ScrollTrigger kaydırma hafızasını geri yüklemesin
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  gsap.registerPlugin(ScrollTrigger, SplitText, MorphSVGPlugin, DrawSVGPlugin, Flip, CustomEase);
  const U = window.ONDER, G = U.gfx, V = U.view;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const root = document.documentElement;
  const clamp = gsap.utils.clamp, map = (p, a, b) => clamp(0, 1, (p - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const rgb = (a) => `rgb(${a.map((v) => Math.round(v * 255)).join(",")})`;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  CustomEase.create("baski", "M0,0 C0.16,0.9 0.2,1 1,1");

  /* ---------- hareket tercihi ---------- */
  let pref = null; try { pref = localStorage.getItem("onder-hareket"); } catch (e) {}
  const motion = pref ? pref === "1" : !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (motion) root.classList.add("force-motion");
  const tog = $(".motion-toggle"); tog.textContent = motion ? "Hareketi azalt" : "Hareketi aç";
  tog.addEventListener("click", () => { try { localStorage.setItem("onder-hareket", motion ? "0" : "1"); } catch (e) {} scrollTo(0, 0); location.reload(); });

  /* ---------- içerik üretimi ---------- */
  $(".yil").textContent = U.YIL;
  $(".logo").innerHTML = `<svg viewBox="0 0 ${U.LOGO.w} ${U.LOGO.h}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${U.LOGO.d}"/></svg>`;
  $$(".amblem").forEach((e) => (e.innerHTML = `<svg viewBox="0 0 512 512">${U.AMBLEM}</svg>`));

  $(".batch-grid").innerHTML = Array.from("S".repeat(40) + "H".repeat(28) + "L".repeat(28) + "+".repeat(4)).map((c) => `<span data-k="${c}">${c}</span>`).join("");

  // kayan yazı: her satır üç mürekkeple ayrı ayrı basılır, üst üste gelince siyah olur
  $$(".marquee i").forEach((i) => (i.innerHTML = U.sil(i.dataset.form, "currentColor")));
  const rows = $$(".marquee").map((m) => {
    const set = document.createElement("div"); set.className = "marquee-set"; set.append(...m.childNodes);
    const layers = ["c", "m", "y"].map((ink, k) => { const d = document.createElement("div"); d.className = "marquee-in ink-" + ink; for (let n = 0; n < 3; n++) { const q = set.cloneNode(true); if (n || k) q.setAttribute("aria-hidden", "true"); d.append(q); } m.append(d); return d; });
    return { layers, set: $(".marquee-set", layers[0]), dir: +m.dataset.dir, x: 0, f: Math.random() * 6 };
  });

  const CC = "#00a3e0", MM = "#e5007d", YY = "#ffe500";
  const SHELF = [["kutu", CC, 43, 12, 88, 0.35], ["canta", YY, 55, 34, 84, 0.8], ["etiket", MM, 70, 5, 66, 0.55], ["cam", CC, 78, 30, 100, 1.2], ["katalog", YY, 60, 60, 52, 0.45], ["dilim", MM, 82, 2, 56, 0.7], ["tabaka", MM, 40, 78, 46, 1.35]];
  const narrow = innerWidth < 760;
  $(".shelf-items").innerHTML = SHELF.map(([f, c, l, t, h, sp]) => {
    const H = h * (narrow ? 0.52 : 1) * 0.94;
    return `<div data-speed="${sp}" style="left:${narrow ? (l - 38) * 1.5 - 8 : l}%;top:${narrow ? 34 + t * 0.62 : t}%;height:${H}vh;width:${H * U.oran(f)}vh">${U.sil(f, c)}</div>`;
  }).join("");

  const PIECES = U.ISLER, grid = $(".grid");
  grid.innerHTML = PIECES.map((p, i) => `<a class="card${i === 0 ? " big" : p.id === "oyun" ? " wide" : ""}" href="#eser-${p.id}" data-id="${p.id}" data-flip-id="${p.id}" data-t="${p.tur}" aria-label="${p.musteri}, ${p.is}. İşi aç">
    <span class="card-in"><span class="card-ph"><canvas></canvas></span><span class="card-t"><b>${p.musteri}</b><span>${p.is}</span></span><span class="card-k" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span></a>`).join("");
  const cards = $$(".card").map((el, i) => { const cv = $("canvas", el); return { el, p: PIECES[i], inner: $(".card-in", el), cv, ctx: cv.getContext("2d"), dots: $$(".card-k i", el), t: motion ? 0 : 1, go: !motion, hot: 0, over: false, ptr: [0.5, 0.5], dirty: true }; });
  function cardSize() { cards.forEach((c) => { const r = c.cv.parentNode, d = Math.min(devicePixelRatio || 1, 1.5), w = Math.min(1100, Math.round(r.clientWidth * d)), h = Math.round((w * r.clientHeight) / Math.max(1, r.clientWidth)); if (w > 4 && (Math.abs(c.cv.width - w) > 2 || Math.abs(c.cv.height - h) > 2)) { c.cv.width = w; c.cv.height = h; c.dirty = true; } }); }

  const MOVES = [["Parallax scrolling", "raf"], ["Morphing", "montaj"], ["Magnetic hover", "son"], ["Liquid animation", "giris"], ["Glassmorphism", "katlama"], ["3D tilt", "koleksiyon"], ["Text reveal", "yonga"], ["Clip-path reveal", "baski-acilis"], ["Stagger animation", "harman"], ["Elastic animation", "iplik"], ["Scroll-triggered animation", "kesim"], ["Infinite marquee", "renk"], ["Gradient flow", "hamur"], ["Blur reveal", "tabaka"], ["Image distortion", "baski"], ["Particle animation", "yonga"], ["Kinetic typography", "hamur"], ["SVG path animation", "katlama"], ["FLIP animation", "koleksiyon"], ["Page transition", "eser-ceylan"], ["ASCII hybrid", "ascii"]];
  $(".moves").innerHTML = MOVES.map(([n, h], i) => `<li><a href="#${h}">${n}<span aria-hidden="true">${i < MOVES.length - 1 ? "," : "."}</span></a></li>`).join("");

  /* ---------- hikâye: renkler ve durumlar ---------- */
  const PAL = [
    { c: ["#e4022c", "#c00022", "#f31a3c"], ink: "#ffffff" }, // 0 Önder kırmızısı
    { c: ["#133a2e", "#0a211b", "#24614a"], ink: "#f3f6fb" }, // 1 orman
    { c: ["#ffd21a", "#ffb300", "#ffec70"], ink: "#1a1206" }, // 2 sarı, pişirme
    { c: ["#cfe4ee", "#a9cfe0", "#f2fafc"], ink: "#12303f" }, // 3 su
    { c: ["#f3f6fb", "#e0e8f3", "#ffffff"], ink: "#c90027" }, // 4 kağıt
    { c: ["#0079b0", "#005684", "#1ba3d8"], ink: "#ffffff" }  // 5 camgöbeği
  ].map((p) => ({ c: p.c.map(U.hex), ink: U.hex(p.ink) }));

  // [bölüm, ilerleme, ekran kayması, değişenler, dar ekranda değişenler]
  const KEYS = [
    ["#giris", 0, 0, { shape: "kutuk", x: 0, y: -0.03, s: 0.98, rx: 1.02, ry: 0, rz: 0.72, spin: 1, cut: 0, noise: 0, bend: 0, pap: 0, ble: 0, sand: 0, wet: 0, film: 0, fold: 0, fire: 0, word: 1, wo: 0, wk: 1, ara: 0.27, drip: 0, ascii: 0, lens: 1, pal: 0, nem: 50 }, { ara: 0, s: 0.54, y: -0.2, rz: 0.46 }],
    ["#giris", 0.24, 0, { rx: 0.46, rz: 1.3, s: 1.02 }, { s: 0.6, y: -0.06, rz: 0.5, rx: 0.55 }],
    ["#giris", 0.32, 0, { cut: 0.02 }],
    ["#giris", 0.94, 0, { cut: 1, rx: 0.5, rz: 1.22, drip: 0.5, pal: 0.25, lens: 0.5 }, { s: 0.58, y: 0.02, rz: 0.42 }],
    ["#giris", 1, 0, { drip: 0.8, ascii: 0.5, pal: 0.4 }],
    ["#yonga", 0, -0.3, { word: 0, ascii: 1, lens: 0, pal: 0.85, spin: 0.4, rz: 0.5, rx: 0.5, s: 0.86 }, { y: -0.1, rz: 0.42, s: 0.58 }],
    ["#yonga", 0.06, 0, { ascii: 1, sand: 0, pal: 1, rz: 0.16, rx: 0.42, x: 0.05, y: 0.04 }, { s: 0.58, y: -0.28 }],
    ["#yonga", 0.16, 0, { ascii: 0, sand: 0.16 }],
    ["#yonga", 0.52, 0, { sand: 1, nem: 48 }],
    ["#yonga", 0.99, 0, { sand: 1, nem: 62, pal: 1 }],
    ["#yonga", 1, 0, { shape: "damla", x: 0, s: 1.15, y: -0.02, rx: 0.1, rz: 0, ble: 0.15, wet: 0.2 }, { s: 0.82, y: -0.05 }],
    ["#hamur", 0, -0.2, { sand: 1, wet: 0.6, pal: 1.35, nem: 80 }],
    ["#hamur", 0.3, 0, { sand: 0, wet: 1, noise: 0.1, pal: 2, ble: 0.3, nem: 96 }],
    ["#hamur", 1, 0, { s: 1.3, noise: 0.14, ble: 0.9, nem: 99 }, { s: 0.95 }],
    ["#tabaka", 0, 0.05, { shape: "balon", x: 0.46, s: 0.34, noise: 0.06, pal: 2.8, ble: 1, nem: 99 }, { x: 0, y: 0.5, s: 0.3 }],
    ["#tabaka", 0.2, 0, { s: 0.5, pal: 3, spin: 0 }, { s: 0.34 }],
    ["#tabaka", 0.44, 0, { s: 0.86, noise: 0.05, nem: 80 }, { s: 0.5 }],
    ["#tabaka", 0.9, 0, { shape: "tabaka", s: 0.94, ry: -0.5, rx: 0.16, rz: 0.05, noise: 0, bend: 0.11, pap: 1, nem: 6 }, { x: 0, y: 0.42, s: 0.62 }],
    ["#kalip", 0, -0.1, { x: 0.13, y: 0.04, s: 0.92, ry: 0, rx: 0, rz: 0, bend: 0.02, pal: 3.8, nem: 5 }, { x: -0.06, y: 0.2, s: 0.56 }],
    ["#kalip", 0.05, 0, { pal: 4, bend: 0 }],
    ["#kalip", 0.2, 0, {}],
    ["#kalip", 0.25, 0, { x: -0.13 }, { x: -0.06 }],
    ["#kalip", 0.385, 0, {}],
    ["#kalip", 0.41, 0, { film: 0.02 }],
    ["#kalip", 0.49, 0, { film: 1, x: 0.17, ry: -0.72, rx: 0.3, rz: 0.06, s: 0.86 }, { x: 0, s: 0.5 }],
    ["#kalip", 0.545, 0, { ry: -0.6 }],
    ["#kalip", 0.6, 0, { film: 2, x: 0, y: 0, ry: 0, rx: 0, rz: 0, s: 0.8 }, { x: 0, y: 0.1, s: 0.56 }],
    ["#kalip", 0.78, 0, {}],
    ["#kalip", 0.9, 0, { shape: "koli", film: 0, fold: 0, x: 0.63, y: 0.02, s: 0.6, rx: 0.12, ry: -0.42, rz: 0, pal: 5 }, { x: 0, y: 0.68, s: 0.42 }],
    ["#katlama", 0.34, 0, { fire: 0 }],
    ["#katlama", 0.5, 0, { fire: 1, s: 0.62 }, { s: 0.44 }],
    ["#katlama", 0.92, 0, { fold: 1, s: 1.16, rx: 0.36, ry: 0.62 }, { s: 0.74 }],
    ["#katlama", 1, 0, { ry: 0.75 }],
    ["#renk", 0, -0.9, {}],
    ["#renk", 0, -0.1, { y: 2.8, pal: 5 }, { y: 2.8 }],
    ["#koleksiyon", 0, 0, { x: 0, y: -2.8, s: 1.2, pal: 0, rx: 0.3, ry: 0, spin: 1 }, { y: -2.8, s: 0.8 }],
    ["#son", 0, -0.6, { word: 1, wo: 0.12, wk: 0.82, ara: 0.2, drip: 0.9, ascii: 1, y: -1.7 }, { y: -1.3 }],
    ["#son", 0.35, 0, { y: 0.12, s: 1.16, drip: 0, ascii: 0.72, lens: 0.5 }, { y: -0.12, s: 0.58, wo: -0.1, wk: 0.86, ara: 0 }],
    ["#son", 1, 0, { ascii: 0.2, rx: 0.36 }]
  ];
  let frames = [], vh = innerHeight, vw = root.clientWidth, gh = innerHeight, aspect = 1, portrait = false;
  const track = {};
  const rectTop = (el) => el.getBoundingClientRect().top + scrollY;
  function measure() {
    vh = innerHeight; vw = root.clientWidth; gh = $("#gl").clientHeight || vh; aspect = vw / gh; portrait = aspect < 0.85; if (G) G.S.dik = portrait;
    $$("section[id]").forEach((el) => (track[el.id] = { top: rectTop(el), h: el.offsetHeight }));
    let st = {};
    frames = KEYS.map(([sel, f, o, d, m]) => {
      const t = track[sel.slice(1)]; st = Object.assign({}, st, d, portrait && m ? m : {});
      const k = Object.assign({}, st); if (!portrait && aspect < 1.5) k.s *= lerp(0.74, 1, map(aspect, 0.85, 1.5));
      k.at = t.top + f * (t.h - vh) + o * vh; return k;
    });
    for (let i = 1; i < frames.length; i++) frames[i].at = Math.max(frames[i].at, frames[i - 1].at + 1);
  }
  const prog = (id) => { const t = track[id]; return clamp(0, 1, (scrollY - t.top) / Math.max(1, t.h - vh)); };
  const story = {};
  function tell(y) {
    let i = 0; while (i < frames.length - 2 && y >= frames[i + 1].at) i++;
    const a = frames[i], b = frames[i + 1], t = smooth(map(y, a.at, b.at));
    for (const k in b) { if (k === "shape") { story.a = a[k]; story.b = b[k]; story.mix = t; } else story[k] = lerp(a[k], b[k], t); }
    const j = Math.min(PAL.length - 1, Math.floor(story.pal)), P = PAL[j], Q = PAL[Math.min(PAL.length - 1, j + 1)], f = story.pal - j;
    story.c = P.c.map((c, n) => c.map((v, m) => lerp(v, Q.c[n][m], f))); story.ink = P.ink.map((v, n) => lerp(v, Q.ink[n], f));
  }

  /* ---------- yumuşak kaydırma ---------- */
  ScrollTrigger.clearScrollMemory("manual");
  let lenis = null, vel = 0;
  if (motion) { lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 }); lenis.on("scroll", ScrollTrigger.update); lenis.stop(); }
  gsap.ticker.lagSmoothing(0);
  const jump = (y) => { lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); ScrollTrigger.update(); };

  /* ---------- mürekkep geçişi: sarı, macenta, camgöbeği, siyah ---------- */
  const pours = $$(".pour path"), PN = 9, PL = pours.length; let pouring = false;
  function pourPath(pts, up) {
    let d = `M0 ${up ? 100 : 0} V${pts[0].toFixed(2)}`;
    for (let i = 0; i < PN - 1; i++) { const x = ((i + 1) / (PN - 1)) * 100, c = x - 50 / (PN - 1); d += ` C${c.toFixed(2)} ${pts[i].toFixed(2)} ${c.toFixed(2)} ${pts[i + 1].toFixed(2)} ${x.toFixed(2)} ${pts[i + 1].toFixed(2)}`; }
    return d + ` V${up ? 100 : 0}Z`;
  }
  function pour(mid, skipIn) {
    if (!motion) { mid && mid(); return Promise.resolve(); }
    if (pouring) return Promise.resolve();
    pouring = true;
    return new Promise((done) => {
      const layers = pours.map(() => Array(PN).fill(0)), tl = gsap.timeline({ onComplete() { pours.forEach((p) => p.setAttribute("d", "")); pouring = false; done(); } });
      const run = (up, at) => {
        const delay = Array.from({ length: PN }, () => Math.random() * 0.26);
        layers.forEach((pts, L) => {
          const o = (up ? PL - 1 - L : L) * 0.09;
          if (up) tl.call(() => pts.fill(0), null, at);
          for (let i = 0; i < PN; i++) tl.fromTo(pts, { [i]: 0 }, { [i]: 100, duration: 0.7, ease: up ? "power2.in" : "power2.inOut", immediateRender: false }, at + o + delay[i]);
          const prx = { v: 0 }; tl.fromTo(prx, { v: 0 }, { v: 1, duration: 1.26, ease: "none", immediateRender: false, onUpdate: () => pours[L].setAttribute("d", pourPath(pts, up)) }, at);
        });
      };
      if (!skipIn) run(false, 0); else pours.forEach((p) => p.setAttribute("d", "M0 0H100V100H0Z"));
      const m = skipIn ? 0.02 : 1.28; tl.call(() => mid && mid(), null, m); run(true, m + 0.08);
    });
  }

  /* ---------- bağlantılar ---------- */
  const GOTO = { giris: ["giris", 0], kesim: ["giris", 0.62], yonga: ["yonga", 0.28], harman: ["yonga", 0.42], ascii: ["yonga", 0.05], hamur: ["hamur", 0.5], tabaka: ["tabaka", 0.88], kalip: ["kalip", 0.16], montaj: ["kalip", 0.31], "baski-acilis": ["kalip", 0.67], baski: ["kalip", 0.985], katlama: ["katlama", 0.72], son: ["son", 0.95] };
  function targetY(id) {
    measure(); const g = GOTO[id]; if (g) { const t = track[g[0]]; return t.top + g[1] * (t.h - vh); }
    const el = document.getElementById(id); return el ? rectTop(el) - vh * 0.06 : 0;
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute("href").slice(1); e.preventDefault();
    if (id.startsWith("eser-")) { history.pushState(null, "", "#" + id); route(a); return; }
    if (view.open) { history.pushState(null, "", "#" + id); view.y = targetY(id); route(); return; }
    const y = targetY(id), go = () => jump(y);
    if (Math.abs(y - scrollY) < vh * 1.2 && lenis) lenis.scrollTo(y, { duration: 1.2 }); else pour(go);
    const el = document.getElementById(id); if (el) { el.tabIndex = -1; el.focus({ preventScroll: true }); el.style.outline = "none"; }
  });

  /* ---------- metin ---------- */
  function texts() {
    if (!motion) return;
    $$(".split").forEach((el) => SplitText.create(el, {
      type: "lines,words", mask: "lines", linesClass: "line", autoSplit: true,
      onSplit: (s) => gsap.from(s.words, { yPercent: 115, rotate: 7, transformOrigin: "0% 100%", duration: 1.15, ease: "baski", stagger: 0.07, scrollTrigger: { trigger: el, start: "top 84%", toggleActions: "play none none reverse" } })
    }));
    gsap.to([".hero-text", ".blow"], { autoAlpha: 0, ease: "none", scrollTrigger: { trigger: "#giris", start: "7% top", end: "17% top", scrub: true } });
    $$(".split-p").forEach((el) => SplitText.create(el, {
      type: "lines", mask: "lines", linesClass: "line", autoSplit: true,
      onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 1, ease: "baski", stagger: 0.09, delay: 0.25, scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } })
    }));
    // odunun bileşimi: sırayla dizilir
    gsap.from(".batch-grid span", { scale: 0, rotate: () => gsap.utils.random(-180, 180), y: () => gsap.utils.random(60, 220), opacity: 0, ease: "back.out(2.2)", duration: 0.5, stagger: { each: 0.018, grid: [5, 20], from: "start", axis: "x" }, scrollTrigger: { trigger: "#yonga", start: "8% top", end: "46% bottom+=20%", scrub: 0.6 } });
    gsap.from(".batch figcaption span", { x: 30, opacity: 0, stagger: 0.1, duration: 0.6, ease: "baski", scrollTrigger: { trigger: "#yonga", start: "22% top", toggleActions: "play none none reverse" } });
    gsap.from(".fire-copy", { y: 40, opacity: 0, duration: 0.9, ease: "baski", scrollTrigger: { trigger: "#hamur", start: "20% top", toggleActions: "play none none reverse" } });
    // tabaka: su çekildikçe yazı netleşir
    const bw = SplitText.create(".blur-words", { type: "words", wordsClass: "w" });
    gsap.fromTo(bw.words, { filter: "blur(22px)", opacity: 0, scale: 1.25 }, { filter: "blur(0px)", opacity: 1, scale: 1, ease: "power2.out", duration: 1, stagger: 0.28, scrollTrigger: { trigger: "#tabaka", start: "top 30%", end: "82% bottom", scrub: 0.4 } });
    gsap.from(".end-side > *", { y: 50, opacity: 0, duration: 1, ease: "baski", stagger: 0.1, scrollTrigger: { trigger: "#son", start: "12% top", toggleActions: "play none none reverse" } });
    const et = SplitText.create(".end-title", { type: "words,chars", mask: "words", wordsClass: "line" });
    gsap.from(et.chars, { yPercent: 120, duration: 1.1, ease: "elastic.out(1,.75)", stagger: 0.025, scrollTrigger: { trigger: "#son", start: "12% top", toggleActions: "play none none reverse" } });
    gsap.from(".moves li", { yPercent: 70, opacity: 0, ease: "baski", duration: 0.9, stagger: 0.035, scrollTrigger: { trigger: ".moves", start: "top 82%", toggleActions: "play none none reverse" } });
    // raf: her baskı kendi hızında
    $$(".shelf-items div").forEach((d, i) => { const s = +d.dataset.speed; gsap.fromTo(d, { y: () => innerHeight * s * 0.62, rotate: i % 2 ? 7 : -7 }, { y: () => -innerHeight * s * 0.62, rotate: i % 2 ? -7 : 7, ease: "none", scrollTrigger: { trigger: "#raf", start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true } }); });
    // kartlar
    gsap.set(".card", { transformPerspective: 1200 });
    ScrollTrigger.batch(".card", { start: "top 92%", once: true, onEnter: (els) => { gsap.fromTo(els, { y: 140, rotationX: -38, scale: 0.86, opacity: 0 }, { y: 0, rotationX: 0, scale: 1, opacity: 1, duration: 1.25, ease: "elastic.out(1,.82)", stagger: 0.09, clearProps: "transform,opacity" }); els.forEach((el, i) => { const c = cards.find((q) => q.el === el); gsap.delayedCall(0.35 + i * 0.16, () => (c.go = true)); }); } });
    gsap.set(".card", { opacity: 0 });
  }

  /* ---------- kinetik yazı ---------- */
  const kins = $$(".kin").map((el) => { const t = Array.from(el.textContent); el.innerHTML = t.map((c) => `<b>${c}</b>`).join(""); return { el, ch: $$("b", el), w: t.map(() => 100) }; });
  function kinetic(p, pull) {
    kins.forEach((k, r) => {
      const n = k.ch.length, hc = lerp(-0.25, 1.25, map(p, 0.02 + r * 0.12, 0.8 + r * 0.16));
      const raw = k.ch.map((_, i) => { const c = (i + 0.5) / n; let h = Math.exp(-Math.pow((c - hc) / 0.17, 2)); if (pull && fine) h = Math.max(h, 0.8 * Math.exp(-Math.pow((c - G.ptr.x) / 0.13, 2)) * pull[r]); return h; });
      const base = 0.42, sum = raw.reduce((a, b) => a + b + base, 0);
      k.ch.forEach((b, i) => { const tw = clamp(50, 150, 50 + ((raw[i] + base) / sum) * n * 47); k.w[i] += (tw - k.w[i]) * 0.22; const h = raw[i]; b.style.fontVariationSettings = `"wdth" ${k.w[i].toFixed(1)},"wght" ${Math.round(780 + h * 120)}`; b.style.transform = `translateY(${(h * 5).toFixed(2)}%) scaleY(${(1 + h * 0.3).toFixed(3)})`; });
    });
  }
  function fitKinetic() { kins.forEach((k) => { k.el.style.fontSize = "100px"; k.el.style.width = "max-content"; const w = k.el.offsetWidth; k.el.style.width = ""; const max = vw - parseFloat(getComputedStyle($(".kinetic")).paddingLeft) * 2; k.el.style.fontSize = Math.min((max / w) * 98, innerHeight * (portrait ? 0.3 : 0.44)) + "px"; }); }

  /* ---------- kalıp defteri + baskı penceresi ---------- */
  const dr = { out: $(".draft-out"), nets: $(".draft-nets"), h: $(".draft-h"), w: $(".draft-w"), ht: $(".draft-ht"), wt: $(".draft-wt"), svg: $(".draft") };
  [dr.out, dr.h, dr.w].forEach((p) => p.setAttribute("pathLength", "1"));
  // montaj: düz hücreler, kaydırdıkça kutu açınımına dönüşür
  const K0 = U.KUTU, hucre = (w, h) => `M${-w} ${-h}L${w} ${-h}L${w} ${h}L${-w} ${h}Z`, cutP = $(".net-cut"), foldP = $(".net-fold");
  const netMid = [(K0.x0 + K0.x1) / 2, 0]; cutP.setAttribute("d", hucre(K0.w * 50, K0.h * 50)); foldP.setAttribute("d", U.kirim(-netMid[0] * 100, 0, 100));
  const netTw = gsap.to(cutP, { morphSVG: { shape: U.acinim(-netMid[0] * 100, 0, 100), map: "position" }, duration: 1, ease: "none", paused: true });
  for (let i = 1; i < 4; i++) { [cutP, foldP].forEach((p) => dr.nets.append(p.cloneNode())); }
  const cuts = $$(".net-cut", dr.nets), folds = $$(".net-fold", dr.nets);

  const arts = $$(".mold-copy article"), win = $(".window"); let artOn = -1, winOn = false, yaziOn = false;
  const artT = arts.map((a) => (motion ? SplitText.create($("h3", a), { type: "chars", mask: "chars", charsClass: "line" }) : null));
  const wt = motion ? SplitText.create(".window-title", { type: "words,chars", mask: "words", wordsClass: "line" }) : null;
  if (wt) { gsap.set(wt.chars, { yPercent: 120 }); gsap.set(".window-copy p", { opacity: 0, y: 20 }); }
  function setArt(n) {
    if (n === artOn) return; const old = artOn; artOn = n;
    if (old >= 0) { const s = artT[old]; if (s) { gsap.to(s.chars, { yPercent: -120, duration: 0.45, ease: "power2.in", stagger: 0.02, overwrite: true }); gsap.to($("p", arts[old]), { opacity: 0, duration: 0.3, overwrite: true }); gsap.set(arts[old], { visibility: "hidden", delay: 0.62, overwrite: true }); } else arts[old].style.visibility = "hidden"; }
    if (n >= 0) { const s = artT[n]; gsap.set(arts[n], { visibility: "inherit", overwrite: true }); if (s) { gsap.fromTo(s.chars, { yPercent: 120 }, { yPercent: 0, duration: 1, ease: "elastic.out(1,.7)", stagger: 0.035, delay: 0.1, overwrite: true }); gsap.fromTo($("p", arts[n]), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.3, ease: "baski", overwrite: true }); } }
  }
  const dash = (el, t) => { el.style.strokeDasharray = t >= 1 ? "none" : "1 1"; el.style.strokeDashoffset = t >= 1 ? 0 : 1 - t; };
  function mold() {
    const p = prog("kalip"), t = track.kalip, seen = scrollY > t.top - vh && scrollY < t.top + t.h;
    if (!seen) {
      if (V) V.on = false; setArt(-1);
      winOn = false; if (yaziOn) { yaziOn = false; if (wt) { gsap.set(wt.chars, { yPercent: 120, overwrite: true }); gsap.set(".window-copy p", { opacity: 0, y: 20, overwrite: true }); } }
      return;
    }
    const unit = gh / 2 / 1.35, u = unit * story.s, cx = vw / 2 + story.x * (vw / 2), cy = gh / 2 - story.y * unit, d = U.tabaka(portrait), hw = d[0] * u, hh = d[1] * u, f = (n) => n.toFixed(1);
    const open = map(p, 0.605, 0.75), son = 1 - map(p, 0.385, 0.415);
    dr.svg.style.opacity = map(p, 0, 0.02) * son;
    if (son > 0 && p < 0.42) {
      const gx = cx + hw + (portrait ? 14 : 40), gy = cy - hh - 34;
      dr.out.setAttribute("d", `M${f(cx - hw)} ${f(cy - hh)}H${f(cx + hw)}V${f(cy + hh)}H${f(cx - hw)}Z`); dash(dr.out, map(p, 0.015, 0.12));
      dr.h.setAttribute("d", `M${f(cx + hw + 4)} ${f(cy - hh)}H${f(gx + 10)}M${f(gx)} ${f(cy - hh)}V${f(cy + hh)}M${f(cx + hw + 4)} ${f(cy + hh)}H${f(gx + 10)}`); dash(dr.h, map(p, 0.06, 0.14));
      dr.w.setAttribute("d", `M${f(cx - hw)} ${f(gy - 10)}V${f(cy - hh - 4)}M${f(cx - hw)} ${f(gy)}H${f(cx + hw)}M${f(cx + hw)} ${f(gy - 10)}V${f(cy - hh - 4)}`); dash(dr.w, map(p, 0.08, 0.15));
      const lab = map(p, 0.11, 0.15); dr.ht.setAttribute("x", f(gx + 10)); dr.ht.setAttribute("y", f(cy + 6)); dr.ht.textContent = (portrait ? 78 : 60) + " cm"; dr.wt.setAttribute("x", f(cx)); dr.wt.setAttribute("y", f(gy - 12)); dr.wt.textContent = (portrait ? 60 : 78) + " cm"; dr.ht.style.opacity = dr.wt.style.opacity = lab;
      const g = map(p, 0.215, 0.35); dr.nets.style.opacity = g > 0 ? 1 : 0;
      if (g > 0) {
        netTw.progress(smooth(map(g, 0.3, 1))); const cw = hw, chh = hh, k = (Math.min(cw / K0.w, chh / K0.h) / 100) * 0.94, dd = cutP.getAttribute("d");
        cuts.forEach((c, i) => { const q = smooth(map(g, i * 0.09, 0.3 + i * 0.09)), tr = `translate(${f(cx + (i % 2 ? 0.5 : -0.5) * cw)} ${f(cy + (i < 2 ? -0.5 : 0.5) * chh)}) rotate(${i % 2 ? 180 : 0}) scale(${(k * lerp(0.2, 1, q)).toFixed(4)})`; if (i) c.setAttribute("d", dd); c.setAttribute("transform", tr); c.style.opacity = q; folds[i].setAttribute("transform", tr); folds[i].style.opacity = map(g, 0.85, 1); });
      }
    }
    setArt(p < 0.07 ? -1 : p < 0.205 ? 0 : p < 0.395 ? 1 : p < 0.6 ? 2 : -1);
    // pencere: siyah kalıbın çerçevesi büyür ve baskıya dönüşür
    if (open > 0) {
      win.style.visibility = "inherit"; const e = Math.pow(open, 1.25), kmax = Math.max(vw / (2 * hw), vh / (2 * hh)) * 1.02, k = Math.exp(Math.log(Math.max(1.01, kmax)) * e), wx = lerp(cx, vw / 2, e), wy = lerp(cy, vh / 2, e), W = hw * k, H = hh * k;
      win.style.clipPath = open < 1 ? `inset(${f(Math.max(0, wy - H))}px ${f(Math.max(0, vw - wx - W))}px ${f(Math.max(0, vh - wy - H))}px ${f(Math.max(0, wx - W))}px)` : "none"; win.style.opacity = map(open, 0, 0.06);
      if (V) { const a = V.V; V.on = true; a.rect = [wx / vw, 1 - wy / vh, (2 * W) / vw, (2 * H) / vh]; a.cells = [d[0] * U.TRAMSIK, d[1] * U.TRAMSIK]; a.kirp = portrait ? [0.592, 1] : [1, 1]; const s = (x, y) => lerp(-0.08, 1.05, smooth(map(p, x, y))); a.c = s(0.765, 0.87); a.m = s(0.8, 0.915); a.y = s(0.835, 0.96); a.ship = map(p, 0.58, 1) * 0.5 + 0.05; }
    } else { win.style.visibility = "hidden"; if (V) V.on = false; }
    winOn = open > 0.92; const on = p > 0.9; // yazı, baskı bitince gelir
    if (on !== yaziOn) { yaziOn = on; if (wt) { gsap.to(wt.chars, { yPercent: on ? 0 : 120, duration: on ? 1.2 : 0.4, ease: on ? "elastic.out(1,.8)" : "power2.in", stagger: on ? 0.018 : 0.004, overwrite: true }); gsap.to(".window-copy p", { opacity: on ? 1 : 0, y: on ? 0 : 20, duration: 0.8, delay: on ? 0.5 : 0, ease: "baski", overwrite: true }); } }
  }

  /* ---------- açınım çizgisi ve katlama ---------- */
  const cv = { line: $(".curve-line"), ghost: $(".curve-ghost"), fold: $(".curve-fold"), dot: $(".curve-dot"), h: $(".curve-h"), t: $(".curve-t") };
  let drawCurve = null, cl = 1;
  function plotNet() {
    const s = $(".curve svg"), h = s.clientHeight || 220, u = (h - 12) / K0.h, w = (s.style.width = Math.round(K0.w * u + 16) + "px"), d = U.acinim(8 - K0.x0 * u, h / 2, u);
    cv.line.setAttribute("d", d); cv.ghost.setAttribute("d", d); cv.fold.setAttribute("d", U.kirim(8 - K0.x0 * u, h / 2, u)); cl = cv.line.getTotalLength();
    if (drawCurve) drawCurve.kill(); drawCurve = gsap.fromTo(cv.line, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 1, ease: "none", paused: true });
  }
  plotNet();
  function cool() {
    const t = track.katlama; if (scrollY < t.top - vh || scrollY > t.top + t.h) return;
    const p = prog("katlama"), k = map(p, 0.03, 0.36), q = cv.line.getPointAtLength(cl * k); drawCurve.progress(k); cv.dot.setAttribute("cx", q.x); cv.dot.setAttribute("cy", q.y); cv.dot.style.opacity = k > 0 && k < 1 ? 1 : 0;
    cv.fold.style.opacity = map(p, 0.3, 0.5); cv.h.textContent = Math.round(k * 100); cv.t.textContent = Math.round(90 * story.fold);
  }

  /* ---------- yırtık kağıt kenarları ---------- */
  const eT = $$(".edge-top path"), eB = $$(".edge-bottom path"), light = $(".light");
  const DT = [[12, 14, 0.5], [34, 17, 0.95], [58, 12, 0.4], [79, 18, 0.8]], DB = [[8, 9, 0.6], [26, 12, 0.35], [47, 11, 0.9], [71, 10, 0.7], [91, 9, 0.5]];
  const JT = Array.from({ length: 2 }, () => Array.from({ length: 251 }, () => (Math.random() - 0.5) * (Math.random() < 0.12 ? 1.5 : 0.62)));
  const edge = (D, amp, base, L) => { let d = ""; for (let i = 0; i <= 250; i++) { const x = i * 0.4; let y = base; for (let n = 0; n < D.length; n++) y += D[n][2] * amp * Math.exp(-Math.pow((x - D[n][0]) / D[n][1], 2)); d += (i ? "L" : "M") + x.toFixed(1) + " " + (y + JT[L][i] * 0.42).toFixed(2); } return d; };
  function edges() {
    const a = light.getBoundingClientRect(), k = clamp(-2, 2, vel * 0.03);
    if (a.top < vh * 1.3 && a.top > -vh * 0.3) { const m = -(1.5 + 5.6 * map(a.top, 0, vh * 1.1) + k); eT[0].setAttribute("d", edge(DT, m * 1.12, 8.6, 1) + "L100 10.8L0 10.8Z"); eT[1].setAttribute("d", edge(DT, m, 9.5, 0) + "L100 10.8L0 10.8Z"); }
    if (a.bottom < vh * 1.1 && a.bottom > -vh * 0.4) { const m = 1 + 6.2 * map(a.bottom, vh, vh * 0.15) + k; eB[0].setAttribute("d", edge(DB, m * 1.12, 1.4, 1) + "L100 -.8L0 -.8Z"); eB[1].setAttribute("d", edge(DB, m, 0.5, 0) + "L100 -.8L0 -.8Z"); }
    return a;
  }

  /* ---------- kes: basılı tut ---------- */
  const kes = { v: 0, hold: false, full: 0, crack: 0, heal: 0, busy: false }, btn = $(".blow"), ringEl = $(".blow-ring"), btnT = $("span", btn);
  function pulse(z, r) { if (!G) return; G.ring.x = 0.5 + story.x / 2; G.ring.y = 0.5 + story.y / 2.7; G.ring.z = z; G.ring.r = r; }
  const start = (e) => { if (kes.busy) return; if (e) e.preventDefault(); gsap.killTweensOf(kes, "v"); kes.hold = true; btnT.textContent = "Kesiliyor"; gsap.to(btn, { scale: 0.92, duration: 0.3 }); };
  const stop = () => {
    if (!kes.hold) return; kes.hold = false; kes.full = 0;
    gsap.to(kes, { v: 0, duration: 1.1, ease: "power3.out" }); gsap.to(btn, { scale: 1, duration: 1.1, ease: "elastic.out(1.2,.35)" });
    if (kes.v > 0.15) pulse(0.4 * kes.v, 0.16 + kes.v * 0.1); btnT.textContent = kes.v > 0.6 ? "Az kaldı" : "Basılı tut, kes";
  };
  function ayril() {
    kes.hold = false; kes.busy = true; kes.full = 0; btnT.textContent = "Kesildi"; pulse(0.9, 0.2);
    gsap.timeline({ onComplete() { kes.busy = false; kes.heal = 0; btnT.textContent = "Bir daha kes"; } })
      .to(btn, { scale: 1, duration: 1.1, ease: "elastic.out(1.4,.3)" }, 0).to(kes, { crack: 1, duration: 1.15, ease: "power2.out" }, 0).set(kes, { heal: 1 }, 1.7).to(kes, { v: 0, duration: 0.3 }, 1.7).to(kes, { crack: 0, duration: 1.2, ease: "power3.inOut" }, 1.75);
  }
  btn.addEventListener("pointerdown", (e) => { start(e); try { btn.setPointerCapture(e.pointerId); } catch (x) {} });
  ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach((n) => btn.addEventListener(n, stop));
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) start(e); });
  btn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") stop(); });

  /* ---------- fare ---------- */
  const tilt = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    const x = e.clientX / vw, y = 1 - e.clientY / gh;
    if (G) { if (!G.ptr.live) { G.ptr.px = G.ptr.sx = x; G.ptr.py = G.ptr.sy = y; } G.ptr.x = x; G.ptr.y = y; G.ptr.live = e.pointerType === "mouse" || e.buttons ? 1 : 0; }
    if (V) { V.V.amp = Math.min(1, V.V.amp + Math.hypot(x - V.hx, y - V.hy) * 2.4); V.hx = x; V.hy = 1 - e.clientY / vh; V.seen = true; }
    tilt.x = x - 0.5; tilt.y = y - 0.5;
  }, { passive: true });
  if (V) { V.hx = 0.62; V.hy = 0.62; }
  document.addEventListener("pointerleave", () => { if (G) G.ptr.live = 0; });

  if (motion && fine) {
    $$("[data-magnetic]").forEach((el) => {
      const X = gsap.quickTo(el, "x", { duration: 0.9, ease: "elastic.out(1,.45)" }), Y = gsap.quickTo(el, "y", { duration: 0.9, ease: "elastic.out(1,.45)" }), k = el.classList.contains("cta") ? 0.42 : 0.3; let on = false;
      addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(); if (!r.width || r.bottom < -200 || r.top > innerHeight + 200) return;
        const ox = gsap.getProperty(el, "x"), oy = gsap.getProperty(el, "y"), dx = e.clientX - (r.left - ox + r.width / 2), dy = e.clientY - (r.top - oy + r.height / 2);
        if (Math.abs(dx) < r.width / 2 + 36 && Math.abs(dy) < r.height / 2 + 36) { on = true; X(dx * k); Y(dy * k); } else if (on) { on = false; X(0); Y(0); }
      }, { passive: true });
    });
    $$(".shelf-items svg").forEach((s, i) => { const d = ((i % 3) + 1) * 16, X = gsap.quickTo(s, "x", { duration: 1.2, ease: "power3" }), Y = gsap.quickTo(s, "y", { duration: 1.2, ease: "power3" }); $("#raf").addEventListener("pointermove", () => { X(-tilt.x * d * 2); Y(tilt.y * d); }); });
  }
  const cta = $(".cta"), fill = $(".cta-fill");
  const ctaAt = (e) => { const r = cta.getBoundingClientRect(); return { x: (e.clientX || r.left + r.width / 2) - r.left, y: (e.clientY || r.top + r.height / 2) - r.top }; };
  cta.addEventListener("pointerenter", (e) => { gsap.set(fill, ctaAt(e)); gsap.to(fill, { scale: 26, duration: 0.9, ease: "power2.out", overwrite: "auto" }); });
  cta.addEventListener("pointerleave", (e) => { gsap.to(fill, Object.assign(ctaAt(e), { scale: 0, duration: 0.6, ease: "power2.in", overwrite: "auto" })); });

  /* ---------- kartlar: 3B eğim, dört renkte basılma, FLIP süzgeç ---------- */
  cards.forEach((c) => {
    if (motion && fine) {
      const o = { duration: 0.9, ease: "elastic.out(1,.6)" }, rx = gsap.quickTo(c.inner, "rotationX", o), ry = gsap.quickTo(c.inner, "rotationY", o), z = gsap.quickTo(c.inner, "z", o); gsap.set(c.inner, { transformPerspective: 900 });
      c.el.addEventListener("pointermove", (e) => { const r = c.el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; rx(-y * 18); ry(x * 22); z(34); const q = c.cv.parentNode, k = c.inner; c.ptr = [clamp(0, 1, ((x + 0.5) * k.offsetWidth - q.offsetLeft) / q.offsetWidth), clamp(0, 1, ((y + 0.5) * k.offsetHeight - q.offsetTop) / q.offsetHeight)]; });
      c.el.addEventListener("pointerenter", () => { c.over = true; c.el.style.zIndex = 2; });
      c.el.addEventListener("pointerleave", () => { c.over = false; c.el.style.zIndex = ""; rx(0); ry(0); z(0); });
    }
    c.el.addEventListener("focus", () => { if (c.t >= 1) c.t = 0; c.go = true; });
  });
  let sira = 0;
  function drawCards(dt) {
    if (!G || view.open || !U.fotoYukle.hazir) return; const gr = grid.getBoundingClientRect(); if (gr.bottom < 0 || gr.top > vh) return; let n = 0;
    for (let q = 0; q < cards.length; q++) {
      const c = cards[(q + sira) % cards.length], h0 = c.hot; c.hot += ((c.over && c.t >= 1 ? 1 : 0) - c.hot) * Math.min(1, dt * 8); if (c.hot < 0.004) c.hot = 0; const akis = c.go && c.t < 1;
      if (akis) { c.t = Math.min(1, c.t + dt / 1.9); c.dots.forEach((d, i) => d.classList.toggle("on", c.t > i * 0.15 + 0.2)); }
      if (!(akis || c.hot || h0 || c.dirty) || n >= 4) continue; const r = c.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || !r.width) continue;
      if (G.renderCard(c.p, c.t, c.ptr, c.hot, c.ctx)) { c.dirty = false; n++; }
    }
    sira++;
  }
  const filters = $$(".filters button");
  filters.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.f, els = cards.map((c) => c.el); filters.forEach((q) => { q.classList.toggle("on", q === b); q.setAttribute("aria-pressed", q === b); });
    gsap.killTweensOf(els); gsap.set(els, { clearProps: "transform,opacity" }); const state = Flip.getState(els), h0 = grid.offsetHeight;
    cards.forEach((c, i) => { const on = !f || c.p.tur === f; if (on && c.el.style.display === "none" && motion) c.t = 0; c.go = true; c.el.style.display = on ? "" : "none"; c.el.classList.toggle("big", !f && i === 0); c.el.classList.toggle("wide", !f && c.p.id === "oyun"); });
    grid.classList.toggle("few", !!f); cardSize(); if (!motion) { refresh(); return; } const h1 = grid.offsetHeight;
    Flip.from(state, { duration: 1.05, ease: "elastic.out(1,.9)", stagger: 0.035, absolute: true, zIndex: 3, onEnter: (e) => gsap.fromTo(e, { scale: 0, rotation: -14, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1, ease: "elastic.out(1,.7)", stagger: 0.05 }), onLeave: (e) => gsap.to(e, { scale: 0, rotation: 14, opacity: 0, duration: 0.45, ease: "power2.in" }) });
    gsap.fromTo(grid, { height: h0 }, { height: h1, duration: 0.9, ease: "power3.inOut", clearProps: "height", onComplete: refresh });
  }));

  /* ---------- cilt ipliği ---------- */
  const thr = $(".thread"), thp = $("path", thr), th = { x: 0, y: 0, grab: false, side: 0 };
  const thread = () => { const w = thr.clientWidth, y = thr.clientHeight * 0.58, pad = parseFloat(getComputedStyle(thr).paddingLeft); thp.setAttribute("d", `M${pad} ${y}Q${(th.x || w / 2).toFixed(1)} ${(y + th.y * 2).toFixed(1)} ${w - pad} ${y}`); };
  thr.addEventListener("pointermove", (e) => {
    const r = thr.getBoundingClientRect(), y = e.clientY - r.top - r.height * 0.58, s = Math.sign(y);
    if (!th.grab && th.side && s !== th.side && Math.abs(y) < 60) { th.grab = true; gsap.killTweensOf(th); } th.side = s;
    if (th.grab) { th.x = e.clientX - r.left; th.y = y; if (Math.abs(y) > r.height * 0.26) pluck(); else thread(); }
  });
  function pluck() { if (!th.grab) return; th.grab = false; gsap.to(th, { y: 0, duration: 2.6, ease: "elastic.out(1.3,.07)", onUpdate: thread }); }
  thr.addEventListener("pointerleave", pluck);

  /* ---------- cam kırılması (Chromium): kenarlarda gerçek mercek etkisi ---------- */
  const chromium = navigator.userAgentData ? navigator.userAgentData.brands.some((b) => /Chromium/.test(b.brand)) : false;
  function lens() {
    if (!chromium) return; $("#defs").querySelectorAll("[data-lens]").forEach((n) => n.remove());
    $$(".glass").forEach((el, n) => {
      const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
      const q = w > 300 ? 2 : 1, cw = Math.ceil(w / q), chh = Math.ceil(h / q), r = Math.min(+el.dataset.glass, w / 2, h / 2) / q, bz = Math.min(w > 300 ? 46 : 20, h / 2.2) / q;
      const c = document.createElement("canvas"); c.width = cw; c.height = chh; const x = c.getContext("2d"), im = x.createImageData(cw, chh), d = im.data;
      for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) {
        const px = i + 0.5 - cw / 2, py = j + 0.5 - chh / 2, qx = Math.abs(px) - (cw / 2 - r), qy = Math.abs(py) - (chh / 2 - r), mx = Math.max(qx, 0), my = Math.max(qy, 0), len = Math.hypot(mx, my), dist = -(len + Math.min(Math.max(qx, qy), 0) - r);
        let nx = 0, ny = 0; if (len > 0) { nx = (mx / len) * Math.sign(px); ny = (my / len) * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
        const t = clamp(0, 1, 1 - dist / bz), m = t * t * t, k = (j * cw + i) * 4; d[k] = 128 - nx * m * 127; d[k + 1] = 128 - ny * m * 127; d[k + 2] = 128; d[k + 3] = 255;
      }
      x.putImageData(im, 0, 0); const id = "lens" + n;
      $("#defs").insertAdjacentHTML("beforeend", `<filter data-lens id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${w > 300 ? 7 : 2.5}" result="b"/><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="b" in2="m" scale="${w > 300 ? 120 : 46}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
      el.style.backdropFilter = `url(#${id}) saturate(1.45) brightness(1.05)`;
    });
  }

  /* ---------- iş sayfası ---------- */
  const pv = $(".piece"), view = { x: 0, open: false, cur: null, from: null, m: 1, ry: 0, v: 0, y: 0, drag: false, back: null };
  const ADI = "ÖNDER";
  const heroWord = () => { if (G) { G.word.gapAt = 2; G.word.gap = story.ara || 0; } setWord(ADI); };
  const olcu = (p) => { const f = U.fotolar[p.foto], o = f ? f.w / f.h : 1.3; return portrait ? (o > 1.15 ? [0.52, 0.52 / o] : [0.46 * o, 0.46]) : o > 1 ? [0.86, 0.86 / o] : [0.82 * o, 0.82]; };
  const pieceWord = (p) => { if (!G) return; const n = Array.from(p.ad).length; G.word.gapAt = Math.floor(n / 2); G.word.gap = portrait ? 0 : clamp(0.16, 0.36, (olcu(p)[0] * 0.94) / (G.HALF * aspect)); setWord(p.ad, portrait ? 0.8 : 0.54); };
  function setWord(t, wy) {
    if (!G) return; const narrowW = aspect < 0.85; G.setWord(t, narrowW); const nat = ((1 - G.S.wx * 2 - G.word.gap) * aspect) / G.word.aspect; G.S.wh = clamp(narrowW ? 0.2 : 0.4, narrowW ? 0.27 : 0.72, nat * 1.1); G.S.wy = wy || (narrowW ? 0.745 : 0.53);
    for (let i = 0; i < G.word.n; i++) { G.word.H[i] = 0; G.word.w[i] = G.word.base[i] * 0.4; } intro.t = 0;
  }
  const intro = { t: 9, a: 0 };
  function fillPiece(p) {
    $("#piece-name").textContent = `${p.musteri}, ${p.is}`; $(".piece-desc").textContent = p.metin;
    $(".piece-spec").innerHTML = [["Müşteri", p.musteri], ["İş", p.is], ["Hizmet", p.hizmet]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
    pv.style.setProperty("--ink", p.ink); pv.style.setProperty("--bg", p.bg[0]); pieceWord(p);
    if (!G) { const f = U.fotolar[p.foto]; let i = $(".piece-img", pv); if (!i) { i = new Image(); i.className = "piece-img"; i.alt = ""; pv.prepend(i); } if (f) i.src = f.src; }
    if (motion) gsap.fromTo([".piece-desc", ".piece-spec > *", ".piece-nav button"], { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "baski", stagger: 0.03, delay: 0.15, overwrite: true, clearProps: "transform,opacity" });
  }
  function showPiece(p) {
    view.from = view.cur && view.open ? view.cur : p; view.cur = p;
    if (view.from !== p) { gsap.fromTo(view, { m: 0 }, { m: 1, duration: motion ? 1.5 : 0.01, ease: "power2.inOut", overwrite: "auto" }); view.v = 2.2; } else { view.m = 1; view.ry = motion ? -2.6 : 0; view.v = 4; }
    fillPiece(p);
  }
  function route(from) {
    const m = location.hash.match(/^#eser-(.+)$/), p = m && PIECES.find((q) => q.id === m[1]);
    if (p) {
      if (view.open) { if (view.cur !== p) showPiece(p); return; }
      view.back = from && from.classList ? from : null; view.y = view.back ? scrollY : null;
      U.fotoBekle(() => pour(() => { view.open = true; view.cur = null; document.body.classList.add("in-piece"); pv.hidden = false; lenis && lenis.stop(); showPiece(p); $(".piece-back").focus({ preventScroll: true }); }));
    } else if (view.open) {
      pour(() => { view.open = false; pv.hidden = true; document.body.classList.remove("in-piece"); lenis && lenis.start(); heroWord(); intro.t = 3; for (let i = 0; i < ADI.length && G; i++) { G.word.H[i] = 1; G.word.w[i] = G.word.base[i]; } jump(view.y === null ? targetY("koleksiyon") : view.y); if (view.back) view.back.focus({ preventScroll: true }); });
    }
  }
  const step = (d) => { const i = PIECES.indexOf(view.cur), p = PIECES[(i + d + PIECES.length) % PIECES.length]; history.replaceState(null, "", "#eser-" + p.id); showPiece(p); };
  const closePiece = () => { history.pushState(null, "", "#koleksiyon"); route(); };
  $(".piece-next").addEventListener("click", () => step(1)); $(".piece-prev").addEventListener("click", () => step(-1)); $(".piece-back").addEventListener("click", closePiece);
  addEventListener("popstate", () => route());
  addEventListener("keydown", (e) => { if (!view.open) return; if (e.key === "Escape") closePiece(); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); });
  pv.addEventListener("pointerdown", (e) => { if (!e.target.closest("button")) { view.drag = true; view.px = e.clientX; } });
  addEventListener("pointermove", (e) => { if (view.drag) { view.v = (e.clientX - view.px) * 0.3; view.px = e.clientX; } });
  addEventListener("pointerup", () => (view.drag = false));
  function pieceFrame(dt) {
    const S = G.S, A = view.from, B = view.cur, m = view.m, a = olcu(A), b = olcu(B), hx = (n, i) => lerp(U.hex(A[n][i])[0], U.hex(B[n][i])[0], m), mixc = (i) => { const p = U.hex(A.bg[i]), q = U.hex(B.bg[i]); return p.map((v, k) => lerp(v, q[k], m)); };
    S.a = S.b = "foto"; S.mix = 0; S.fa = A.foto; S.fb = B.foto; S.fm = m; S.dim = [lerp(a[0], b[0], m), lerp(a[1], b[1], m)]; S.c1 = mixc(0); S.c2 = mixc(1); S.c3 = mixc(2); S.ink = U.hex(A.ink).map((v, k) => lerp(v, U.hex(B.ink)[k], m));
    const gx = portrait || !G.word.gapX ? 0 : (G.word.gapX * 2 - 1) * G.HALF * aspect; view.x += (gx - view.x) * Math.min(1, dt * 5); S.x = view.x; S.y = portrait ? -0.02 : 0.07; S.s = 1 + 0.06 * Math.sin(m * Math.PI);
    // sürükleyince döner, bırakınca ön yüzüne yaslanır
    view.v *= Math.exp(-dt * (view.drag ? 4 : 1.5)); const hedef = Math.round(view.ry / 6.2832) * 6.2832 + (motion ? Math.sin(G.time * 0.6) * 0.16 : 0); if (!view.drag && Math.abs(view.v) < 1.6) view.ry += (hedef - view.ry) * Math.min(1, dt * 2.6); view.ry += view.v * dt;
    S.ry = view.ry + tilt.x * 0.35; S.rx = 0.05 - tilt.y * 0.3; S.rz = -0.03 - tilt.x * 0.05; S.bend = 0.03 + clamp(0, 0.16, Math.abs(view.v) * 0.03) + 0.1 * Math.sin(m * Math.PI); S.curl = clamp(-0.16, 0.16, view.v * 0.035);
    S.word = 1; S.wo = 0; S.wk = 1; S.wordCol = S.ink; S.drip = 0; S.ascii = intro.a; S.lens = 0; S.noise = S.sand = S.film = S.cut = S.hold = S.crack = 0; S.golge = 1;
  }

  /* ---------- ana döngü ---------- */
  const tempN = $(".temp-n"), temp = $(".temp"), nav = $(".nav"); let lastT = "", lastInk = "", lastBg = "", slow = 0, frame = 0, ready = false, calm = 0, hy = 0, ly = 0, vy = 0;
  const kuru = [0.86, 0.62, 0.36], su = [0.1, 0.72, 1];
  function word(dt) {
    const W = G.word, n = W.n; if (!n) return; intro.t += dt; const tw = [], thh = [], cx = 0.5 + G.S.x / (2 * G.HALF * aspect);
    for (let i = 0; i < n; i++) {
      const c = (W.L[i] + W.L[i + 1]) / 2, near = motion ? Math.exp(-Math.pow((G.ptr.x - c) / 0.15, 2)) * G.ptr.live : 0, v = Math.exp(-Math.pow((c - cx) / 0.22, 2)), on = intro.t > i * 0.09 + 0.05 ? 1 : 0, q = Math.max(kes.v, kes.crack);
      tw.push(W.base[i] * (1 + near * 0.8) * (1 - q * 0.3 * v) * (on ? 1 : 0.4)); thh.push(on * (1 - near * 0.1 + clamp(-0.16, 0.16, vel * 0.0035) + q * 0.12 * (1 - v)));
    }
    G.springWord(dt, tw, thh);
  }
  function tick(_, ms) {
    const dt = Math.min(ms / 1000, 0.05), tm = gsap.ticker.time; frame++;
    if (lenis) { lenis.raf(tm * 1000); vel += ((lenis.velocity || 0) - vel) * 0.2; }
    if (!ready) return;
    const y = scrollY; vy += (Math.min(1, Math.abs(y - (tick.y || 0)) / 14) - vy) * Math.min(1, dt * 7); tick.y = y;
    if (Math.abs(y - ly) > 3) { nav.classList.toggle("away", y > ly && y > vh * 0.6 && !view.open); ly = y; } if (view.open) nav.classList.remove("away"); tell(y);
    const tam = Math.round(hy / 6.2832) * 6.2832; hy += (dt * (motion ? 0.3 : 0.04) + Math.abs(vel) * 0.0005) * story.spin + (tam - hy) * (1 - story.spin) * Math.min(1, dt * 4);

    const a = edges(), covered = a.top <= 0 && a.bottom >= vh, col = $("#kunye").getBoundingClientRect().top <= 0;
    if (!view.open) { mold(); cool(); }
    const pa = track.hamur; if (!view.open && y > pa.top - vh && y < pa.top + pa.h && motion) { const yy = G ? 1 - G.ptr.y : 0; kinetic(clamp(0, 1, (y - pa.top + vh * 0.35) / (pa.h - vh * 0.65)), G && G.ptr.live ? [yy < 0.52 ? 1 : 0, yy >= 0.52 ? 1 : 0] : null); }

    // kayan yazılar: hız arttıkça renk kaçıklığı büyür
    if (motion && a.top < vh && !view.open && a.bottom > 0) rows.forEach((r) => {
      const w = r.set.offsetWidth; r.x += r.dir * (dt * 95 + Math.abs(vel) * 1.1); if (r.x <= -w) r.x += w; if (r.x >= 0) r.x -= w; const kac = Math.sin(tm * 0.7 + r.f) * 9 + clamp(-40, 40, vel * 1.2), sk = clamp(-14, 14, -vel * 0.35 * r.dir);
      r.layers.forEach((l, k) => (l.style.transform = `translate3d(${(r.x + (k - 1) * kac).toFixed(1)}px,${((k - 1) * kac * 0.32).toFixed(1)}px,0) skewX(${sk.toFixed(2)}deg)`));
    });

    // kesme
    if (kes.hold) { kes.v = Math.min(1, kes.v + dt * 0.62); if (kes.v >= 1) { kes.full += dt; if (kes.full > 0.12) ayril(); } if (frame % 9 === 0) pulse(0.03 + kes.v * 0.04, 0.1 + kes.v * 0.1); }
    if (frame % 2 === 0) { ringEl.style.strokeDasharray = `${Math.max(0.01, clamp(0, 1, kes.v) * 351.9).toFixed(1)} 400`; ringEl.style.strokeDashoffset = 0; }

    const winFull = winOn && prog("kalip") > 0.76 && y < track.kalip.top + track.kalip.h - vh;
    if (G) {
      if (view.open) { pieceFrame(dt); word(dt); intro.a = Math.max(0, intro.a - dt * 0.9); G.render(motion ? dt : dt * 0.1); }
      else if (!col) {
        drawCards(dt);
        if (!covered && !winFull) {
          const S = G.S, hiz = kes.hold || (kes.crack > 0 && !kes.heal) ? 1 : 0; for (const k in story) if (k !== "c" && k !== "ink" && k !== "x" && k !== "ry") S[k] = story[k];
          G.word.gapAt = 2; G.word.gap = story.ara; S.x = (story.x + (story.ara > 0.001 && G.word.gapX ? (G.word.gapX * 2 - 1) * story.word * Math.min(1, story.ara * 8) : 0)) * G.HALF * aspect; S.ry = hy + story.ry; S.c1 = story.c[0]; S.c2 = story.c[1]; S.c3 = story.c[2]; S.ink = story.ink; S.wordCol = S.ink; S.hold = kes.v; S.crack = kes.crack; S.heal = kes.heal; S.toz = Math.max(hiz, 0.16 + vy * 0.84); S.curl = 0;
          const still = y > track.kalip.top - vh * 0.25 && y < track.kalip.top + track.kalip.h ? 0 : 1; calm += (still - calm) * Math.min(1, dt * 6);
          const titre = story.cut > 0.02 && story.cut < 0.98 ? vy : hiz; S.rx = story.rx - tilt.y * 0.22 * calm; S.rz = story.rz - tilt.x * 0.1 * calm + Math.sin(tm * 71) * 0.0035 * titre; S.y = story.y + Math.sin(tm * 93) * 0.0025 * titre;
          S.golge = story.pal > 1.4 && story.pal < 2.2 ? 0.75 : 1; S.ascii = Math.max(story.ascii, intro.a); intro.a = Math.max(0, intro.a - dt * 0.55);
          if (story.word > 0.002) word(dt); G.render(motion ? dt : dt * 0.1);
        }
      }
    }
    if (V && V.on && !view.open) {
      const a1 = V.V; a1.amp *= Math.exp(-dt * 2.2); const gez = !V.seen || !fine; a1.mx += ((gez ? 0.5 + 0.26 * Math.sin(tm * 0.45) : V.hx) - a1.mx) * Math.min(1, dt * 10); a1.my += ((gez ? 0.64 + 0.1 * Math.sin(tm * 0.8) : V.hy) - a1.my) * Math.min(1, dt * 10);
      a1.lup += ((winOn && a1.y > 0.9 ? 1 : 0) - a1.lup) * Math.min(1, dt * 6); V.render(motion ? tm : 4);
    }

    // nem ve üst bar rengi
    const N = view.open ? 5 : story.nem + (story.a === "koli" ? 0 : 0), ts = String(Math.round(N));
    if (ts !== lastT) { lastT = ts; tempN.textContent = ts; const h = map(N, 50, 99); temp.style.setProperty("--hot", rgb(kuru.map((v, i) => lerp(v, su[i], h)))); }
    const ink = view.open ? view.cur.ink : a.top < 40 && a.bottom > 40 ? "#111216" : col ? "#f3f6fb" : winOn && y < track.kalip.top + track.kalip.h - 40 ? "#111216" : rgb(PAL[Math.round(story.pal)].ink);
    nav.classList.toggle("kagit", !view.open && a.top < 0 && a.bottom > 90); if (ink !== lastInk) { lastInk = ink; nav.style.setProperty("--ink", ink); }
    const bg = view.open ? view.cur.bg[0] : rgb(story.c[0]); if (bg !== lastBg) { lastBg = bg; root.style.setProperty("--bg", bg); }

    // yavaş makinede çözünürlüğü düşür
    if (G && !document.hidden && tm > 6 && ms < 120) { slow = ms > 25 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 50) { slow = -120; G.lower(); } }
  }
  gsap.ticker.add(tick);

  /* ---------- ölçü ve açılış ---------- */
  function refresh() { ScrollTrigger.refresh(); measure(); if (lenis) lenis.resize(); }
  let rw = 0, rt; const size = () => { if (G) G.resize(); if (V) V.resize(); measure(); fitKinetic(); thread(); plotNet(); cardSize(); };
  addEventListener("resize", () => { clearTimeout(rt); size(); rt = setTimeout(() => { if (Math.abs(innerWidth - rw) > 2) { rw = innerWidth; lens(); if (!view.open) { heroWord(); intro.t = 3; } else pieceWord(view.cur); } refresh(); }, 180); });

  async function boot() {
    const fonts = Promise.all([document.fonts.load("800 100px Anybody", "ÖNDER ğİışB"), document.fonts.load("500 18px Instrument", "Bursa ğış"), document.fonts.load("700 40px Martian", "S#@")]).catch(() => {});
    // açılış: her yıl bir halka, sonunda amblem
    const tl = gsap.timeline(), N = U.YIL, rg = $(".loader-rings"), n = { v: 0 }; rg.innerHTML = Array.from({ length: N }, (_, k) => `<path d="${U.halka(256, 256, U.halkaR(k, 250), k)}"/>`).join(""); $(".loader-mark").innerHTML = U.AMBLEM;
    const rp = $$("path", rg), mark = $$(".loader-mark > *, .loader-mark g > *").filter((e) => e.tagName !== "g"), yil = $(".loader-temp span"); rp.forEach((p) => (p.style.opacity = 0)); gsap.set(mark, { opacity: 0 });
    if (motion) {
      let son = -1; tl.to(n, { v: N, duration: 1.5, ease: "power1.inOut", onUpdate: () => { const q = Math.min(N, Math.floor(n.v)); if (q === son) return; son = q; yil.textContent = 1993 + q; rp.forEach((p, i) => (p.style.opacity = i < q ? 1 : 0)); } }, 0);
      tl.fromTo(rg, { scale: 0.72, rotation: -24, svgOrigin: "256 256" }, { scale: 1, rotation: 0, duration: 1.55, ease: "power2.out" }, 0);
      tl.to(rp, { scale: 0, svgOrigin: "256 256", opacity: 0, duration: 0.42, ease: "power2.in", stagger: { each: 0.006, from: "end" } }, 1.62);
      tl.fromTo(mark[0], { opacity: 1, scale: 1.06, drawSVG: "0%", svgOrigin: "256 256" }, { scale: 1, drawSVG: "100%", duration: 0.6, ease: "power2.inOut", immediateRender: false }, 1.55);
      tl.fromTo(mark.slice(1), { opacity: 1, scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.75, ease: "elastic.out(1,.6)", stagger: 0.07, immediateRender: false }, 1.95).to({}, { duration: 0.25 });
    } else yil.textContent = 1993 + N;
    await Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]);
    rw = innerWidth; scrollTo(0, 0); measure();
    if (G) { G.resize(); G.buildGlyphs(); G.textures(); tell(0); heroWord(); intro.t = -9; }
    if (V) { V.hazirla(); V.resize(); }
    texts(); fitKinetic(); thread(); plotNet(); cardSize(); lens(); ScrollTrigger.refresh(); measure(); tell(0);
    if (G) { Object.assign(G.S, { a: "kutuk", b: "kutuk", rx: 1.02, rz: 0.72 }); U.app.perf = G.calibrate(); }
    const sc = document.createElement("script"); sc.src = "js/fotolar.js"; document.body.append(sc);
    U.fotoBekle(() => { cards.forEach((c) => (c.dirty = true)); if (!G) cards.forEach((c) => { c.cv.outerHTML = `<img src="${U.fotolar[c.p.foto].src}" alt="" style="object-position:${c.p.odak[0] * 100}% ${c.p.odak[1] * 100}%">`; }); });
    if (motion) await tl;
    const open = () => {
      $(".loader").remove(); document.body.classList.remove("loading"); ready = true; intro.t = motion ? -0.35 : 3; intro.a = motion ? 1 : 0; if (lenis) { lenis.resize(); lenis.start(); }
      if (motion) { gsap.from(".nav > *", { y: -70, duration: 1.1, ease: "baski", stagger: 0.08, delay: 0.7, clearProps: "transform" }); SplitText.create(".hero-text", { type: "lines", mask: "lines", linesClass: "line", autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 1.1, ease: "baski", stagger: 0.1, delay: 0.9 }) }); gsap.from(".blow", { scale: 0, duration: 1.5, ease: "elastic.out(1,.5)", delay: 1.05 }); setTimeout(() => pulse(0.6, 0.12), 900); }
      const h = decodeURIComponent(location.hash.slice(1));
      if (h.startsWith("eser-")) { pouring = false; route(); } else if (h && (GOTO[h] || document.getElementById(h))) jump(targetY(h)); else scrollTo(0, 0);
    };
    if (motion) pour(open, true); else open();
    setTimeout(refresh, 600);
  }
  U.app = { lenis, story, tell, view, prog, track, jump, targetY, kes, get frames() { return frames; } };
  boot();
})();
