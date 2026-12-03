(() => {
  const S = window.SITE || {};
  const ig = S.instagram || {};
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 900px)").matches;
  const temGsap = !!(window.gsap && window.ScrollTrigger);
  document.body.classList.add("js");

  /* ── Instagram ──────────────────────────────────────────────────────── */
  $$(".dm").forEach((a) => (a.href = `https://ig.me/m/${ig.usuario}`));
  $$("[data-ig=perfil]").forEach((a) => (a.href = `https://www.instagram.com/${ig.usuario}/`));
  $$("[data-ig=artista]").forEach((a) => (a.href = `https://www.instagram.com/${ig.artista}/`));
  $$("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Videos ─────────────────────────────────────────────────────────── */
  $$(".hero video[data-desk]").forEach((v) => (v.src = celular ? v.dataset.cel : v.dataset.desk));

  /* ── Menú celular ───────────────────────────────────────────────────── */
  const btnMenu = $(".nav-menu"), menu = $("#menu");
  const ponerMenu = (abrir) => {
    document.body.classList.toggle("menu-abierto", abrir);
    btnMenu.setAttribute("aria-expanded", String(abrir));
    btnMenu.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
    menu.setAttribute("aria-hidden", String(!abrir));
  };
  if (btnMenu && menu) {
    btnMenu.addEventListener("click", () => ponerMenu(!document.body.classList.contains("menu-abierto")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => ponerMenu(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape") ponerMenu(false); });
  }

  const obras = $$(".obra[data-v]");
  obras.forEach((o) => {
    const n = o.dataset.v, m = $(".obra-media", o);
    m.style.backgroundImage = `url(assets/v2/w-${n}.webp)`;
    const v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    v.poster = `assets/v2/w-${n}.webp`; v.dataset.src = `assets/v2/w-${n}.mp4`;
    v.className = "auto";
    m.appendChild(v);
    o.setAttribute("role", "button");
    o.setAttribute("aria-label", `Ver en grande: ${$("h3", o).textContent}`);
  });

  const verVideo = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) {
      if (!v.getAttribute("src") && v.dataset.src) v.src = v.dataset.src;
      if (!reduzir || v.closest(".hero")) v.play().catch(() => {});
    } else if (!v.paused) v.pause();
  }), { threshold: 0.2, rootMargin: "0px 25% 0px 25%" });
  $$("video.auto").forEach((v) => verVideo.observe(v));

  /* ── Estilos: acordeón ──────────────────────────────────────────────── */
  const ests = $$(".est");
  const activar = (e) => ests.forEach((x) => x.classList.toggle("activo", x === e));
  ests.forEach((e) => {
    e.addEventListener("mouseenter", () => !celular && activar(e));
    e.addEventListener("click", () => activar(e));
    e.addEventListener("focus", () => activar(e));
  });

  /* ── Visor ──────────────────────────────────────────────────────────── */
  const visor = $(".visor");
  if (visor && visor.showModal) {
    const vv = $("video", visor);
    const abrir = (o) => {
      vv.poster = `assets/v2/w-${o.dataset.v}.webp`;
      vv.src = `assets/v2/w-${o.dataset.v}.mp4`;
      $(".visor-num", visor).textContent = `${$(".obra-info span", o).textContent} / ${obras.length}`;
      $(".visor-tit", visor).textContent = $("h3", o).textContent;
      $(".visor-est", visor).textContent = $(".obra-info p", o).textContent;
      visor.showModal();
      vv.play().catch(() => {});
      lenis && lenis.stop();
    };
    obras.forEach((o) => {
      o.addEventListener("click", () => abrir(o));
      o.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(o); } });
    });
    const cerrar = () => { vv.pause(); vv.removeAttribute("src"); vv.load(); visor.close(); lenis && lenis.start(); };
    $(".visor-cerrar", visor).addEventListener("click", cerrar);
    visor.addEventListener("click", (e) => { if (e.target === visor) cerrar(); });
    visor.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  }

  /* ── Cursor ─────────────────────────────────────────────────────────── */
  const cursor = $(".cursor");
  if (cursor && matchMedia("(hover: hover) and (min-width: 901px)").matches) {
    const txt = $(".cursor-txt", cursor);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; cursor.classList.add("on"); });
    document.addEventListener("mouseleave", () => cursor.classList.remove("on"));
    const loop = () => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; requestAnimationFrame(loop); };
    loop();
    const grande = (t) => { txt.textContent = t; cursor.classList.add("grande"); };
    const chico = () => cursor.classList.remove("grande");
    obras.forEach((o) => { o.addEventListener("mouseenter", () => grande("Ver")); o.addEventListener("mouseleave", chico); });
    $$("[data-cursor]").forEach((a) => { a.addEventListener("mouseenter", () => grande(a.dataset.cursor)); a.addEventListener("mouseleave", chico); });
  }

  /* ── Proceso: video con música (arranca con sonido si el navegador lo permite) ── */
  const pv = $(".proc-vid"), sb = $(".sonido");
  if (pv && sb) {
    let silenciadoPorUsuario = false, visible = false;
    const pintar = () => {
      const on = !pv.muted;
      sb.classList.toggle("on", on);
      sb.setAttribute("aria-pressed", String(on));
      sb.setAttribute("aria-label", on ? "Silenciar" : "Activar sonido");
      $(".sonido-txt", sb).textContent = on ? "Sonido on" : "Activar sonido";
    };
    const conSonido = () => {
      if (silenciadoPorUsuario || !visible) return;
      pv.muted = false;
      pv.play().then(pintar).catch(() => { pv.muted = true; pv.play().catch(() => {}); pintar(); });
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        if (!pv.getAttribute("src")) pv.src = pv.dataset.src;
        conSonido();
        if (pv.paused) pv.play().catch(() => {});
      } else if (!pv.paused) pv.pause();
    }, { threshold: 0.35 }).observe(pv);
    // si el navegador lo bloqueó, el primer toque/clic en la página lo activa
    const primerGesto = (e) => { if (!(e.target.closest && e.target.closest(".sonido"))) conSonido(); };
    ["pointerdown", "keydown", "touchend"].forEach((t) => addEventListener(t, primerGesto, { passive: true }));
    sb.addEventListener("click", (e) => {
      e.stopPropagation();
      pv.muted = !pv.muted;
      silenciadoPorUsuario = pv.muted;
      if (pv.paused) pv.play().catch(() => {});
      pintar();
    });
    pv.addEventListener("volumechange", pintar);
    pintar();
  }

  /* ── Reservas: arma el mensaje, lo copia y abre el chat de Instagram ── */
  const form = $(".res-form");
  if (form) {
    const campos = $$(".campo", form);
    const valor = (n) => {
      const el = form.elements[n];
      return el ? (el.value || "").trim() : "";
    };
    const revisar = (c) => {
      const lleno = $$("input, textarea", c).some((i) => (i.type === "radio" ? i.checked : i.value.trim()));
      c.classList.toggle("ok", lleno);
      if (lleno) c.classList.remove("falta");
      return lleno || !c.hasAttribute("data-req");
    };
    const alCambiar = (e) => { const c = e.target.closest(".campo"); if (c) revisar(c); };
    form.addEventListener("input", alCambiar);
    form.addEventListener("change", alCambiar);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const faltan = campos.filter((c) => !revisar(c));
      faltan.forEach((c) => c.classList.add("falta"));
      $(".res-error", form).hidden = !faltan.length;
      if (faltan.length) { faltan[0].scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      const idea = valor("idea");
      const msg = [
        `Hola Temple! Soy ${valor("nombre")} y quiero reservar un tattoo.`,
        `• Cuándo: ${valor("cuando")}`,
        `• Tamaño: ${valor("tamano")}`,
        `• Zona: ${valor("zona")}`,
        idea ? `• Idea: ${idea}` : "",
        "Te mando las fotos de referencia por acá.",
      ].filter(Boolean).join("\n");
      const caja = $(".res-listo", form), area = $("textarea", caja);
      area.value = msg;
      caja.hidden = false;
      let copiado = false;
      try { await navigator.clipboard.writeText(msg); copiado = true; }
      catch (_) { area.select(); try { copiado = document.execCommand("copy"); } catch (__) { /* sin copia */ } }
      $("p b", caja).textContent = copiado ? "Mensaje copiado." : "Copiá este mensaje.";
      window.open(`https://ig.me/m/${ig.usuario}`, "_blank", "noopener");
    });
  }

  /* ── Navegación: fondo al bajar, se esconde al bajar y vuelve al subir ─ */
  const nav = $(".nav");
  let ultimoY = scrollY;
  const atualizarNav = () => {
    const y = scrollY;
    nav.classList.toggle("solida", y > innerHeight * 0.85);
    if (Math.abs(y - ultimoY) < 6) return;
    nav.classList.toggle("oculta", y > innerHeight && y > ultimoY);
    ultimoY = y;
  };
  addEventListener("scroll", atualizarNav, { passive: true });

  /* ── Botón flotante ─────────────────────────────────────────────────── */
  const flota = $(".flota"), contacto = $("#contacto");
  let contactoVisto = false;
  const atualizarFlota = () => flota.classList.toggle("visible", scrollY > innerHeight * 0.9 && !contactoVisto);
  new IntersectionObserver(([e]) => { contactoVisto = e.isIntersecting; atualizarFlota(); }, { threshold: 0.15 }).observe(contacto);
  addEventListener("scroll", atualizarFlota, { passive: true });

  /* ── Separar palabras del manifiesto ────────────────────────────────── */
  const manif = $(".manif-texto");
  const palavras = [];
  const separar = (no) => {
    [...no.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const partes = n.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        partes.forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(" "));
          else { const s = document.createElement("span"); s.className = "w"; s.textContent = p; frag.appendChild(s); palavras.push(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains("pill")) separar(n);
      else if (n.nodeType === 1) { n.classList.add("w"); palavras.push(n); }
    });
  };
  if (manif) separar(manif);

  /* ── Sin GSAP: todo visible ─────────────────────────────────────────── */
  let lenis = null;
  const loader = $(".loader");
  if (!temGsap || reduzir) {
    loader && loader.remove();
    document.body.classList.remove("cargando");
    palavras.forEach((p) => (p.style.opacity = 1));
    const track = $(".obras-track");
    if (track && !celular) { track.style.width = "auto"; track.style.overflowX = "auto"; }
    return;
  }

  /* ── Scroll suave ───────────────────────────────────────────────────── */
  gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis && !celular) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const alvo = a.getAttribute("href");
    const el = alvo === "#inicio" ? 0 : $(alvo);
    if (el === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { duration: 1.6 });
    else (el === 0 ? scrollTo({ top: 0, behavior: "smooth" }) : el.scrollIntoView({ behavior: "smooth" }));
  }));

  /* ── Carga + entrada ────────────────────────────────────────────────── */
  const num = $(".loader-num"), barra = $(".loader-barra");
  const letras = $$(".wordmark span");
  gsap.set(letras, { yPercent: 105 });
  gsap.set(".col", { scale: 1.18, filter: "brightness(.3)" });
  gsap.set([".hero-meta > *", ".nav"], { opacity: 0, y: 20 });

  const contador = { v: 0 };
  let pronto = false;
  const heroVids = $$(".hero video");
  let carregados = 0;
  const marcar = () => { carregados++; if (carregados >= heroVids.length) pronto = true; };
  heroVids.forEach((v) => (v.readyState >= 3 ? marcar() : v.addEventListener("canplay", marcar, { once: true })));
  setTimeout(() => (pronto = true), 4500);

  const subir = gsap.to(contador, {
    v: 86, duration: 1.6, ease: "power2.out",
    onUpdate: () => { num.textContent = String(Math.round(contador.v)).padStart(3, "0"); gsap.set(barra, { scaleX: contador.v / 100 }); },
    onComplete: () => esperar(),
  });
  const esperar = () => (pronto ? terminar() : setTimeout(esperar, 120));
  const terminar = () => {
    const tl = gsap.timeline();
    tl.to(contador, { v: 100, duration: .45, ease: "power1.inOut", onUpdate: () => { num.textContent = String(Math.round(contador.v)).padStart(3, "0"); gsap.set(barra, { scaleX: contador.v / 100 }); } })
      .to(".loader-logo, .loader-pie", { opacity: 0, y: -20, duration: .5, ease: "power2.in" })
      .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 1.1, ease: "expo.inOut" }, "-=.1")
      .to(".col", { scale: 1, filter: "brightness(1)", duration: 1.8, ease: "expo.out", stagger: .08 }, "-=.7")
      .to(letras, { yPercent: 0, duration: 1.4, ease: "expo.out", stagger: .06 }, "-=1.6")
      .to([".nav", ".hero-meta > *"], { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: .08 }, "-=1")
      .add(() => {
        loader.remove();
        document.body.classList.remove("cargando");
        lenis && lenis.start();
        gsap.set(".col", { clearProps: "filter" });
        ScrollTrigger.refresh();
      }, "-=1.2");
  };
  void subir;

  /* ── Héroe al hacer scroll ──────────────────────────────────────────── */
  const heroST = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
  gsap.to(".c1", { yPercent: -10, ease: "none", scrollTrigger: heroST });
  gsap.to(".c2", { yPercent: 8, ease: "none", scrollTrigger: heroST });
  gsap.to(".c3", { yPercent: -16, ease: "none", scrollTrigger: heroST });
  gsap.to(".wordmark", { yPercent: 38, ease: "none", scrollTrigger: heroST });
  gsap.to(".hero-meta", { opacity: 0, y: -60, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "45% top", scrub: true } });

  /* ── Manifiesto ─────────────────────────────────────────────────────── */
  if (manif) gsap.to(palavras, {
    opacity: 1, stagger: 0.12, ease: "none",
    scrollTrigger: { trigger: manif, start: "top 78%", end: "bottom 50%", scrub: true },
  });

  /* ── Entradas genéricas ─────────────────────────────────────────────── */
  $$(".label, .obras-cab h2, .obras-cont, .art-txt > *, .est-cab h2, .proc-lista h2, .paso, .contacto-grid > div, .manif-pie span, .pie > *").forEach((el) => {
    gsap.from(el, { y: 50, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
  });
  gsap.from(".contacto-pal", { yPercent: 100, duration: 1.5, ease: "expo.out", scrollTrigger: { trigger: ".contacto-link", start: "top 85%" } });
  gsap.from(".contacto-link svg", { scale: 0, rotate: -90, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".contacto-link", start: "top 85%" } });

  /* ── Trabajos: recorrido horizontal ─────────────────────────────────── */
  const track = $(".obras-track"), actual = $(".obras-actual"), barraO = $(".obras-barra i");
  const totalObras = obras.length;
  $(".obras-total").textContent = String(totalObras).padStart(2, "0");
  const setActual = (p) => (actual.textContent = String(Math.min(totalObras, Math.floor(p * totalObras) + 1)).padStart(2, "0"));
  ScrollTrigger.config({ ignoreMobileResize: true });
  ScrollTrigger.matchMedia({
    "all": () => {
      const dist = () => track.scrollWidth - innerWidth;
      gsap.to(track, {
        x: () => -dist(), ease: "none",
        scrollTrigger: {
          trigger: ".obras", pin: true, start: "top top", end: () => "+=" + dist(), scrub: 1, invalidateOnRefresh: true,
          onUpdate: (s) => { gsap.set(barraO, { scaleX: s.progress }); setActual(s.progress); },
        },
      });
      gsap.from(".obra", { y: 120, opacity: 0, duration: 1.4, ease: "expo.out", stagger: .07, scrollTrigger: { trigger: ".obras", start: "top 70%" } });
    },
  });

  /* ── Artista ────────────────────────────────────────────────────────── */
  gsap.fromTo(".art-media", { clipPath: "inset(18% 12% 18% 12%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: ".artista", start: "top 85%", end: "top 20%", scrub: true } });
  gsap.fromTo(".art-media video", { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".artista", start: "top bottom", end: "bottom top", scrub: true } });

  /* ── Muro: columnas en direcciones opuestas ─────────────────────────── */
  [["m1", -14], ["m2", 10], ["m3", -20], ["m4", 12], ["m5", -10]].forEach(([c, y]) => {
    gsap.fromTo("." + c, { yPercent: -y }, { yPercent: y, ease: "none", scrollTrigger: { trigger: ".muro", start: "top bottom", end: "bottom top", scrub: true } });
  });
  gsap.from(".muro-txt > *", { y: 60, opacity: 0, duration: 1.3, ease: "expo.out", stagger: .1, scrollTrigger: { trigger: ".muro", start: "top 45%" } });

  /* ── Proceso ────────────────────────────────────────────────────────── */
  gsap.fromTo(".proc-media", { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.6, ease: "expo.inOut", scrollTrigger: { trigger: ".proceso", start: "top 75%" } });

  /* ── Lo real: el texto se aleja y deja ver el video en las letras ───── */
  gsap.fromTo(".real-mascara", { scale: 3.2 }, { scale: 1, ease: "power2.out", scrollTrigger: { trigger: ".real", start: "top top", end: "70% bottom", scrub: true } });
  gsap.fromTo(".real-cap", { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: { trigger: ".real", start: "45% bottom", end: "75% bottom", scrub: true } });

  addEventListener("load", () => ScrollTrigger.refresh());
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
