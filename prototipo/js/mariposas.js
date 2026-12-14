/* Fábrica de mariposas animadas con Lottie (reutilizable en toda la web) */
window.Mariposas = (() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const json = JSON.stringify(window.MARIPOSA_LOTTIE);
  /* Tonos de la paleta (el original es rosa: lo giramos a lavandas y azules) */
  const tonos = [
    "hue-rotate(-75deg) saturate(.75) brightness(1.08)",
    "hue-rotate(-95deg) saturate(.7) brightness(1.05)",
    "hue-rotate(-60deg) saturate(.6) brightness(1.12)",
    "hue-rotate(-140deg) saturate(.7) brightness(1.08)",
    "hue-rotate(-85deg) saturate(.5) brightness(1.15)",
    "hue-rotate(-125deg) saturate(.6) brightness(1.1)",
    "hue-rotate(-105deg) saturate(.8) brightness(1.02)",
    "hue-rotate(-50deg) saturate(.55) brightness(1.15)"
  ];
  const colores = tonos.map((_, i) => i);   // compatibilidad: índice de tono

  /* Solo se animan las mariposas que están en pantalla y no son transparentes */
  const enVista = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) enVista.add(e.target); else { enVista.delete(e.target); e.target._anim && e.target._anim.pause(); }
  }), { rootMargin: "100px" });
  if (!reduce) setInterval(() => enVista.forEach(el => {
    const a = el._anim; if (!a) return;
    const ve = gsap.getProperty(el, "opacity") > 0.05 && gsap.getProperty(el, "scale") > 0.05;
    if (ve && a.isPaused) a.play(); else if (!ve && !a.isPaused) a.pause();
  }), 250);

  function crear(tono, clase = "mariposa") {
    const el = document.createElement("div");
    el.className = clase + " mariposa-l";
    el.setAttribute("aria-hidden", "true");
    const giro = document.createElement("div");      // capa para orientar (izquierda / derecha)
    giro.className = "m-giro";
    giro.style.filter = tonos[(typeof tono === "number" ? tono : Math.floor(Math.random() * tonos.length)) % tonos.length];
    el.appendChild(giro);
    const anim = lottie.loadAnimation({ container: giro, renderer: "svg", loop: true, autoplay: false,
      animationData: JSON.parse(json), rendererSettings: { preserveAspectRatio: "xMidYMid meet", progressiveLoad: true } });
    anim.setSpeed(0.85 + Math.random() * 0.5);
    anim.addEventListener("DOMLoaded", () => anim.goToAndStop(Math.floor(Math.random() * 140), true));
    el._anim = anim; giro._anim = anim;
    io.observe(el);
    return el;
  }

  /* El dibujo mira a la izquierda: dx > 0 la gira para que mire a la derecha */
  function orientar(el, dx) {
    const g = el.querySelector(".m-giro");
    if (!g || Math.abs(dx) < 0.02) return;
    const dir = dx > 0 ? -1 : 1;
    if (el._dir === dir) return;
    el._dir = dir;
    gsap.to(g, { scaleX: dir, duration: el._dir === undefined || reduce ? 0 : 0.3, ease: "power2.out", overwrite: "auto" });
  }
  /* Ayudante: orienta según el movimiento mientras dura un tween */
  function seguir(el) {
    let px = null;
    return () => { const x = gsap.getProperty(el, "x"); if (px !== null) orientar(el, x - px); px = x; };
  }
  return { crear, colores, orientar, seguir };
})();
