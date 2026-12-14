(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, DrawSVGPlugin, ScrollToPlugin);

  /* ---------- Apariciones suaves ---------- */
  if (!reduce) {
    gsap.utils.toArray(".reveal:not(.quote)").forEach(el => {
      gsap.from(el, { opacity: 0, y: 40, duration: 1, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 85%" } });
    });
  }

  /* ---------- Portales: al pulsar, el portal crece y nos lleva a su área ---------- */
  document.querySelectorAll(".portal").forEach(p => {
    p.addEventListener("click", e => {
      e.preventDefault();
      const destino = p.dataset.target;
      if (reduce || !document.querySelector(destino)) { location.hash = destino; return; }
      const r = p.getBoundingClientRect();
      const velo = p.cloneNode(true);
      Object.assign(velo.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px",
        height: r.height + "px", margin: 0, zIndex: 80, pointerEvents: "none" });
      document.body.appendChild(velo);
      gsap.timeline()
        .to(velo, { left: 0, top: 0, width: innerWidth, height: innerHeight, borderRadius: 0, duration: 0.7, ease: "power3.inOut" })
        .to(velo.children, { opacity: 0, duration: 0.25 }, 0.1)
        .add(() => window.lenis ? window.lenis.scrollTo(destino, { immediate: true, offset: -72 }) : gsap.set(window, { scrollTo: { y: destino, autoKill: false } }))
        .to(velo, { opacity: 0, duration: 0.6, ease: "power1.out", onComplete: () => velo.remove() });
    });
  });

  /* ---------- Método: la mariposa guía recorre los cuatro pasos ---------- */
  const track = document.getElementById("metodoTrack");
  const pasos = [...track.querySelectorAll(".mstep")];
  const guia = Mariposas.crear("#9B86D3");
  guia.style.width = "64px"; guia.style.height = "76px";
  guia.style.left = "-32px"; guia.style.top = "-38px";
  document.getElementById("metodoGuide").appendChild(guia);

  function trazarCamino() {
    const base = track.getBoundingClientRect();
    const pts = pasos.map(li => {
      const d = li.querySelector(".mdot").getBoundingClientRect();
      return [d.left + d.width / 2 - base.left, d.top + d.height / 2 - base.top];
    });
    const [x0, y0] = pts[0];
    let d = `M${x0 - 80} ${y0 - 60} C ${x0 - 40} ${y0 - 60}, ${x0 - 20} ${y0}, ${x0} ${y0}`;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const mx = (ax + bx) / 2;
      d += vertical()
        ? ` C ${ax - 30} ${(ay + by) / 2}, ${bx - 30} ${(ay + by) / 2}, ${bx} ${by}`
        : ` C ${mx} ${ay}, ${mx} ${by}, ${bx} ${by}`;
    }
    document.getElementById("metodoBase").setAttribute("d", d);
    document.getElementById("metodoPath").setAttribute("d", d);
    return pts;
  }
  const vertical = () => window.matchMedia("(max-width:860px)").matches;
  trazarCamino();

  if (reduce) {
    pasos.forEach(p => p.classList.add("on"));
    gsap.set(guia, { display: "none" });
  } else {
    let pts = trazarCamino();
    const tlM = gsap.timeline({
      scrollTrigger: {
        trigger: track, start: "top 70%", end: "bottom 40%", scrub: 1,
        onRefresh: () => { pts = trazarCamino(); },
        onUpdate: self => {
          const n = Math.floor(self.progress * 4.4 + 0.15);
          pasos.forEach((p, i) => p.classList.toggle("on", i < n));
        }
      }
    });
    tlM.fromTo("#metodoPath", { drawSVG: "0%" }, { drawSVG: "100%", ease: "none", duration: 1 }, 0)
       .to(guia, { motionPath: { path: "#metodoPath", align: "#metodoPath", alignOrigin: [0.5, 0.5] },
                   ease: "none", duration: 1, immediateRender: true, onUpdate: Mariposas.seguir(guia) }, 0);
    window.addEventListener("resize", () => ScrollTrigger.refresh());
  }
})();

/* ================= ÁREAS CLÍNICAS ================= */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NSX = "http://www.w3.org/2000/svg";
  const $ = s => document.querySelector(s);
  const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(NSX, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };

  /* Bucle que solo se reproduce cuando la tarjeta está en pantalla */
  const enPantalla = (trigger, tl) => ScrollTrigger.create({ trigger, start: "top bottom", end: "bottom top",
    onToggle: s => s.isActive ? tl.play() : tl.pause() });

  /* Una mariposa aterriza en cada tarjeta al llegar */
  document.querySelectorAll(".area-art").forEach((art, i) => {
    const m = Mariposas.crear(Mariposas.colores[i % Mariposas.colores.length], "aterriza");
    art.appendChild(m);
    const izq = i % 2 === 0;
    Mariposas.orientar(m, izq ? 1 : -1);
    if (reduce) return;
    gsap.from(m, { motionPath: { path: [{ x: izq ? -500 : 500, y: -260 }, { x: izq ? -220 : 220, y: -60 }, { x: 0, y: 0 }], curviness: 1.4 },
      rotation: izq ? 25 : -25, opacity: 0, duration: 2.2, ease: "power2.out",
      onComplete: () => m._anim.setSpeed(0.45),
      scrollTrigger: { trigger: art, start: "top 75%" } });
  });

  if (reduce) return;

  /* 1 · Pediatría: la Mariquita y la Rana respiran y sueltan burbujas */
  {
    const tl = gsap.timeline({ paused: true, repeat: -1 });
    tl.to("#mariquita", { scale: 1.05, transformOrigin: "50% 100%", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0)
      .to("#rana", { scaleX: 1.06, scaleY: 1.04, transformOrigin: "50% 100%", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0.4);
    const g = $("#burbujasPed");
    [[170, 175], [330, 245]].forEach(([x, y], k) => {
      for (let i = 0; i < 5; i++) {
        const b = svgEl("circle", { cx: x, cy: y, r: 3 + Math.random() * 6, fill: "none", stroke: "#8FC4E8", "stroke-width": 2 }, g);
        tl.fromTo(b, { opacity: 0, x: 0, y: 0 }, { opacity: 0.9, duration: 0.3 }, 1.6 + k * 0.4 + i * 0.25)
          .to(b, { x: (Math.random() - 0.5) * 80, y: -110 - Math.random() * 60, opacity: 0, duration: 1.4, ease: "sine.out" }, 1.75 + k * 0.4 + i * 0.25);
      }
    });
    enPantalla("#a-pediatria", tl);
  }

  /* 2 · Adultos: pulmones que respiran y capacidad que crece con el scroll */
  {
    const tl = gsap.timeline({ paused: true, repeat: -1, yoyo: true });
    tl.to("#pulmones", { scale: 1.06, transformOrigin: "50% 30%", duration: 2, ease: "sine.inOut" });
    enPantalla("#a-adultos", tl);
    gsap.fromTo("#capArc", { drawSVG: "0%" }, { drawSVG: "82%", ease: "none",
      scrollTrigger: { trigger: "#a-adultos", start: "top 75%", end: "center 40%", scrub: 1 } });
  }

  /* 3 · Bronquiectasias: la bola del Shaker oscila y se sueltan secreciones */
  {
    const tl = gsap.timeline({ paused: true, repeat: -1 });
    tl.to("#bola", { y: -16, duration: 0.09, ease: "sine.inOut", yoyo: true, repeat: 21 }, 0)
      .fromTo("#a-bronq .ondas path", { opacity: 0, scale: 0.9, transformOrigin: "0% 50%" },
              { opacity: 1, scale: 1, duration: 0.5, stagger: 0.15, yoyo: true, repeat: 1 }, 0);
    const g = $("#burbujasSh");
    for (let i = 0; i < 9; i++) {
      const b = svgEl("circle", { cx: 290 + (Math.random() - 0.5) * 60, cy: 210, r: 4 + Math.random() * 7, fill: "#D7C8F6", opacity: 0 }, g);
      tl.fromTo(b, { x: 0, y: 0, opacity: 0 }, { x: 80 + Math.random() * 90, y: -100 - Math.random() * 80, opacity: 0.9,
        duration: 1.2, ease: "power1.out" }, 0.2 + i * 0.15)
        .to(b, { opacity: 0, scale: 0.3, duration: 0.4 }, 1.2 + i * 0.15);
    }
    enPantalla("#a-bronq", tl);
  }

  /* 4 · Vía aérea superior: el aire entra en remolino y aparecen sus funciones */
  {
    const tl = gsap.timeline({ paused: true, repeat: -1 });
    tl.to("#a-vas .flujo path", { strokeDashoffset: -300, duration: 3, ease: "none" });
    enPantalla("#a-vas", tl);
    gsap.to("#a-vas .claves text", { opacity: 1, y: -6, stagger: 0.35, duration: 0.8,
      scrollTrigger: { trigger: "#a-vas", start: "top 60%" } });
  }

  /* 5 · Musculatura: la aguja del manómetro sube con el scroll */
  {
    const ticks = $("#ticks");
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI - (Math.PI * i) / 10;
      svgEl("line", { x1: 240 + Math.cos(a) * 120, y1: 270 - Math.sin(a) * 120, x2: 240 + Math.cos(a) * 108, y2: 270 - Math.sin(a) * 108 }, ticks);
    }
    const num = { v: 0 };
    gsap.timeline({ scrollTrigger: { trigger: "#a-musc", start: "top 70%", end: "center 35%", scrub: 1 } })
      .fromTo("#aguja", { rotation: -90, svgOrigin: "240 270" }, { rotation: 38, svgOrigin: "240 270", ease: "power2.out" }, 0)
      .fromTo("#gaugeArc", { drawSVG: "0%" }, { drawSVG: "71%", ease: "power2.out" }, 0)
      .to(num, { v: 95, ease: "power2.out", onUpdate: () => $("#pimNum").textContent = Math.round(num.v) }, 0);
  }

  /* 6 · Ejercicio: monitor con constantes en vivo (ilustrativo) */
  {
    const ecg = $("#ecg"), len = ecg.getTotalLength();
    gsap.set(ecg, { strokeDasharray: `120 ${len}` });
    const tl = gsap.timeline({ paused: true, repeat: -1 });
    tl.fromTo(ecg, { strokeDashoffset: 120 }, { strokeDashoffset: -len, duration: 2.4, ease: "none" }, 0)
      .to("#disnea", { attr: { width: 95 }, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0)
      .call(() => { $("#fc").textContent = 86 + Math.round(Math.random() * 8); $("#spo2").textContent = 96 + Math.round(Math.random() * 2); }, null, 1.2);
    enPantalla("#a-ejercicio", tl);
  }

  /* 7 · Prehabilitación: línea de tiempo que se completa */
  gsap.fromTo("#preLine", { drawSVG: "0%" }, { drawSVG: "100%", ease: "none",
    scrollTrigger: { trigger: "#a-prehab", start: "top 70%", end: "center 35%", scrub: 1,
      onUpdate: s => ["#h1", "#h2", "#h3"].forEach((h, i) => $(h).classList.toggle("on", s.progress >= i * 0.5 - 0.01)) } });

  /* 8 · Fotobiomodulación: rayos de luz suaves y destellos */
  {
    const tl = gsap.timeline({ paused: true, repeat: -1, yoyo: true });
    tl.to("#rayos", { rotation: 6, svgOrigin: "100 80", duration: 3, ease: "sine.inOut" }, 0)
      .to("#rayos path", { opacity: 0.45, stagger: 0.4, duration: 1.5, ease: "sine.inOut" }, 0)
      .to("#sol", { scale: 1.15, svgOrigin: "100 80", duration: 3, ease: "sine.inOut" }, 0);
    const g = $("#chispas");
    for (let i = 0; i < 14; i++) {
      const c = svgEl("circle", { cx: 160 + Math.random() * 300, cy: 120 + Math.random() * 230, r: 1.5 + Math.random() * 2 }, g);
      gsap.to(c, { opacity: 0, duration: 1 + Math.random() * 1.5, repeat: -1, yoyo: true, delay: Math.random() * 2 });
    }
    enPantalla("#a-foto", tl);
  }
})();

/* ================= ISABEL · CLÍNICA · MEDICAER ================= */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const anios = document.getElementById("anios");
  if (reduce) {
    gsap.set("#clipRect", { scale: 1, svgOrigin: "0 0" }); anios.textContent = "20";
    gsap.set(".luna", { opacity: 1 }); gsap.set(".medicaer", { background: "#2C3A72", color: "#fff" });
    gsap.set(".etiq", { opacity: 1 });
    return;
  }

  /* Isabel: la foto se revela a través de una mariposa y el contador sube */
  gsap.timeline({ scrollTrigger: { trigger: ".isabel", start: "top 75%", end: "center 45%", scrub: 1 } })
    .fromTo("#clipBf", { scale: 0.35, rotation: -8, svgOrigin: "220 270" }, { scale: 1.15, rotation: 0, svgOrigin: "220 270", ease: "power2.out" }, 0)
    .fromTo("#clipRect", { scale: 0, svgOrigin: "220 270" }, { scale: 1, svgOrigin: "220 270", ease: "power2.in" }, 0.35);
  const n = { v: 0 };
  gsap.to(n, { v: 20, duration: 2, ease: "power2.out", onUpdate: () => anios.textContent = Math.round(n.v),
    scrollTrigger: { trigger: ".badge", start: "top 85%" } });
  gsap.from(".hitos li", { opacity: 0, x: 40, stagger: 0.15, duration: 0.8, ease: "power2.out",
    scrollTrigger: { trigger: ".hitos", start: "top 80%" } });

  /* Clínica: fotos con parallax */
  gsap.utils.toArray(".galeria .ph").forEach((ph, i) => {
    gsap.fromTo(ph, { yPercent: -6 }, { yPercent: 6, ease: "none",
      scrollTrigger: { trigger: ph.parentNode, start: "top bottom", end: "bottom top", scrub: true } });
  });

  /* MedicAer: anochece, sale la luna y las mariposas se convierten en luciérnagas */
  const cielo = document.getElementById("cielo");
  for (let i = 0; i < 60; i++) {
    const e = document.createElement("i"); e.className = "estrella";
    e.style.left = Math.random() * 100 + "%"; e.style.top = Math.random() * 70 + "%";
    e.style.transform = `scale(${0.5 + Math.random()})`; cielo.appendChild(e);
  }
  const pares = [];
  for (let i = 0; i < 9; i++) {
    const x = 8 + Math.random() * 84, y = 12 + Math.random() * 76;
    const m = Mariposas.crear(); m.style.left = x + "%"; m.style.top = y + "%";
    const l = document.createElement("i"); l.className = "luciernaga"; l.style.left = `calc(${x}% + 22px)`; l.style.top = `calc(${y}% + 18px)`;
    cielo.append(m, l); pares.push([m, l]);
  }
  const conGL = window.Portada && window.Portada.webgl;
  for (let i = 0; i < (conGL ? 0 : 14); i++) {
    const l = document.createElement("i"); l.className = "luciernaga extra";
    l.style.left = Math.random() * 100 + "%"; l.style.top = 20 + Math.random() * 75 + "%"; cielo.appendChild(l);
  }
  window.Noche = { nivel: 0 };
  const tl = gsap.timeline({ scrollTrigger: { trigger: ".medicaer", start: "top 80%", end: "center 40%", scrub: 1 } });
  tl.to(window.Noche, { nivel: 1, duration: 0.8 }, 0.4);
  tl.fromTo(".medicaer", { backgroundColor: "#F4F0FC", color: "#2E2A40" }, { backgroundColor: "#2C3A72", color: "#ffffff", ease: "none", duration: 1 }, 0)
    .to(".medicaer .eyebrow", { color: "#B9D3F2", duration: 1 }, 0)
    .to(".medicaer .sec-title em", { color: "#C9D8F2", duration: 1 }, 0)
    .to(".medicaer .sec-lead", { color: "#D6DDF2", duration: 1 }, 0)
    .fromTo(".luna", { opacity: 0, y: 120 }, { opacity: 1, y: 0, duration: 1, ease: "power2.out" }, 0.2)
    .to(".estrella", { opacity: () => 0.3 + Math.random() * 0.7, stagger: 0.01, duration: 0.4 }, 0.4);
  pares.forEach(([m, l], i) => {
    tl.fromTo(m, { opacity: 1, scale: 1 }, { opacity: 0, scale: 0.3, duration: 0.4 }, 0.45 + i * 0.04)
      .fromTo(l, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.4 }, 0.5 + i * 0.04);
  });
  if (!conGL) tl.to(".luciernaga.extra", { opacity: 1, stagger: 0.02, duration: 0.3 }, 0.7);
  gsap.utils.toArray(".luciernaga").forEach(l => gsap.to(l, { x: "random(-40,40)", y: "random(-30,30)", duration: "random(3,6)",
    repeat: -1, yoyo: true, ease: "sine.inOut" }));
  pares.forEach(([m]) => gsap.to(m, { x: "random(-30,30)", y: "random(-20,20)", rotation: "random(-12,12)", duration: "random(2,4)",
    repeat: -1, yoyo: true, ease: "sine.inOut", onUpdate: Mariposas.seguir(m) }));

  /* Servicios: entrada escalonada */
  gsap.from(".serv", { opacity: 0, y: 50, stagger: 0.1, duration: 0.9, ease: "power2.out",
    scrollTrigger: { trigger: ".serv-grid", start: "top 80%" } });

  /* CPAP: el equipo se despieza con el scroll */
  const desp = gsap.timeline({ defaults: { ease: "power2.inOut" },
    scrollTrigger: { trigger: ".despiece", start: "top top", end: "+=140%", scrub: 1, pin: true } });
  desp.to("#pHumid", { x: 110, y: -30, rotation: 4, svgOrigin: "585 268" }, 0)
      .to("#pFiltro", { x: -150, y: 40, rotation: -12, svgOrigin: "299 264" }, 0)
      .to("#pTubo", { y: -50, x: -10 }, 0)
      .to("#pMascara", { x: -70, y: -40, rotation: -10, svgOrigin: "185 128" }, 0)
      .to("#pEquipo", { y: 10, scale: 1.04, svgOrigin: "420 260" }, 0)
      .to(".etiq", { opacity: 1, stagger: 0.08, duration: 0.3 }, 0.6)
      .to({}, { duration: 0.4 });
})();
