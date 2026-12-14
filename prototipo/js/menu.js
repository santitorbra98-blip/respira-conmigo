/* ================= MENÚ MÓVIL ================= */
(() => {
  const btn = document.getElementById("menuBtn"), menu = document.getElementById("menuMovil");
  if (!btn || !menu) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const enlaces = menu.querySelectorAll("nav a, .btn");
  let abierto = false;
  const abrir = () => {
    abierto = true; menu.hidden = false; btn.setAttribute("aria-expanded", "true"); btn.setAttribute("aria-label", "Cerrar menú");
    window.lenis && window.lenis.stop();
    if (!reduce) gsap.timeline()
      .fromTo(menu, { clipPath: "circle(0% at 100% 0%)" }, { clipPath: "circle(150% at 100% 0%)", duration: 0.7, ease: "power3.inOut" })
      .fromTo(enlaces, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: "power3.out" }, 0.25);
  };
  const cerrar = (destino) => {
    abierto = false; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-label", "Abrir menú");
    const fin = () => { menu.hidden = true; window.lenis && window.lenis.start(); if (destino) {
      const el = document.querySelector(destino); if (el) window.lenis ? window.lenis.scrollTo(el, { offset: -72 }) : el.scrollIntoView(); } };
    if (reduce) return fin();
    gsap.to(menu, { clipPath: "circle(0% at 100% 0%)", duration: 0.5, ease: "power3.inOut", onComplete: fin });
  };
  btn.addEventListener("click", () => abierto ? cerrar() : abrir());
  enlaces.forEach(a => a.addEventListener("click", e => { e.preventDefault(); cerrar(a.getAttribute("href")); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && abierto) { cerrar(); btn.focus(); } });
  window.matchMedia("(min-width:861px)").addEventListener("change", m => { if (m.matches && abierto) cerrar(); });
})();
