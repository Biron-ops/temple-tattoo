(() => {
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;

  /* ── Links de Instagram ─────────────────────────────────────────────── */
  const ig = S.instagram || {};
  document.querySelectorAll(".dm").forEach((a) => (a.href = `https://ig.me/m/${ig.usuario}`));
  document.querySelectorAll(".link-ig.perfil").forEach((a) => (a.href = `https://www.instagram.com/${ig.usuario}/`));
  document.querySelectorAll(".link-ig.artista").forEach((a) => (a.href = `https://www.instagram.com/${ig.artista}/`));

  /* ── Scroll que reproduce la manga ──────────────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const momentos = [...cine.querySelectorAll(".momento")];
    let alvo = 0, atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };
    carregar(0);
    if (!reduzir) {
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    }
    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) { if (pronto(i - d)) return i - d; if (pronto(i + d)) return i + d; }
      return -1;
    };
    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j], cw = canvas.width, ch = canvas.height;
      const e = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * e, h = img.naturalHeight * e;
      // en escritorio, la manga queda hacia la derecha para dejar lugar al texto
      const x = celular ? (cw - w) / 2 : Math.min(0, Math.max(cw - w, (cw - w) * 0.75));
      ctx.drawImage(img, x, (ch - h) / 2, w, h);
      desenhado = j;
    }
    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };
    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };
    const atualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
    };
    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.16;
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos(atual / (total - 1));
      requestAnimationFrame(quadro);
    };
    addEventListener("resize", ajustar);
    ajustar();
    if (reduzir) atualizarMomentos(0); else requestAnimationFrame(quadro);
  }

  /* ── Galería: armar tarjetas ────────────────────────────────────────── */
  const obras = [...document.querySelectorAll(".obra")];
  obras.forEach((o) => {
    const n = o.dataset.video;
    o.style.backgroundImage = `url(assets/img/${n}.webp)`;
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "none" });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.poster = `assets/img/${n}.webp`;
    v.dataset.src = `assets/video/${n}.mp4`;
    v.className = "auto";
    o.prepend(v);
    o.setAttribute("aria-label", `Ver en grande: ${o.textContent.trim()}`);
  });

  /* ── Videos que se reproducen solo cuando se ven ────────────────────── */
  const autos = [...document.querySelectorAll("video.auto")];
  const verVideo = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) {
      if (!v.src) v.src = v.dataset.src;
      if (!reduzir) v.play().catch(() => {});
    } else if (!v.paused) v.pause();
  }), { threshold: 0.35 });
  autos.forEach((v) => verVideo.observe(v));

  /* ── Filtros ────────────────────────────────────────────────────────── */
  document.querySelectorAll(".filtro").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".filtro").forEach((x) => { x.classList.toggle("ativo", x === b); x.setAttribute("aria-selected", x === b); });
    const f = b.dataset.filtro;
    obras.forEach((o) => o.classList.toggle("oculta", f !== "todos" && o.dataset.estilo !== f));
  }));

  /* ── Visor ──────────────────────────────────────────────────────────── */
  const visor = document.querySelector(".visor");
  if (visor && visor.showModal) {
    const vv = visor.querySelector("video"), tt = visor.querySelector(".visor-titulo");
    obras.forEach((o) => o.addEventListener("click", () => {
      vv.poster = `assets/img/${o.dataset.video}.webp`;
      vv.src = `assets/video/${o.dataset.video}.mp4`;
      tt.textContent = o.textContent.trim();
      visor.showModal();
      vv.play().catch(() => {});
    }));
    const cerrar = () => { vv.pause(); vv.removeAttribute("src"); vv.load(); visor.close(); };
    visor.querySelector(".visor-cerrar").addEventListener("click", cerrar);
    visor.addEventListener("click", (e) => { if (e.target === visor) cerrar(); });
    visor.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  }

  /* ── Parallax leve en las artes (escritorio) ───────────────────────── */
  const artes = reduzir || celular ? [] : [...document.querySelectorAll(".arte")];
  if (artes.length) {
    const mover = () => {
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -60).toFixed(1)}px, 0) scale(1.06)`;
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  /* ── Encabezado, botón flotante, revelar y año ─────────────────────── */
  const topo = document.querySelector(".topo");
  const flota = document.querySelector(".flota");
  const contacto = document.querySelector("#contacto");
  let contactoNaTela = false;
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    flota && flota.classList.toggle("visivel", scrollY > innerHeight * 1.2 && !contactoNaTela);
  };
  if (contacto) new IntersectionObserver(([e]) => { contactoNaTela = e.isIntersecting; aoRolar(); }, { threshold: 0.3 }).observe(contacto);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
