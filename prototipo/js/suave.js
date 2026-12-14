/* ================= SCROLL SUAVE (Lenis) + TITULARES (SplitText) ================= */
(() => {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Lenis sincronizado con el reloj de GSAP para que ScrollTrigger vaya a la par */
  if (!reduce && window.Lenis) {
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: { offset: -72 }, stopInertiaOnNavigate: true,
                              prevent: n => n.nodeName === "DIALOG" || !!n.closest?.("dialog") });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.lenis = lenis;
  }

  if (reduce) return;

  /* Titulares: las palabras suben desde una máscara, con un leve desenfoque */
  document.fonts.ready.then(() => {
    const titulos = gsap.utils.toArray(".sec-title, .area-text h3, .quote, .portal h3, .serv h3");
    titulos.forEach(el => {
      SplitText.create(el, {
        type: "lines,words", mask: "lines", linesClass: "linea", autoSplit: true,
        onSplit(self) {
          return gsap.from(self.words, {
            yPercent: 110, rotation: 4, filter: "blur(6px)", opacity: 0,
            duration: 1.1, ease: "expo.out", stagger: 0.045,
            scrollTrigger: { trigger: el, start: "top 88%" }
          });
        }
      });
    });

    /* Titular de la portada: entrada letra a letra al cargar */
    const h1 = document.querySelector(".step h1");
    SplitText.create(h1, { type: "chars,words", onSplit(self) {
      return gsap.from(self.chars, { yPercent: 60, opacity: 0, filter: "blur(8px)", duration: 1.2, ease: "expo.out", stagger: 0.025, delay: 0.2 });
    }});
    gsap.from(".step:first-child .eyebrow, .step:first-child p", { opacity: 0, y: 16, duration: 1, stagger: 0.15, delay: 0.7, ease: "power2.out" });
    gsap.from(".top", { yPercent: -100, duration: 1, ease: "expo.out", delay: 0.1 });

    /* Párrafos y elementos secundarios: entrada suave por líneas */
    gsap.utils.toArray(".sec-lead, .area-text p").forEach(el => {
      SplitText.create(el, { type: "lines", mask: "lines", autoSplit: true, onSplit(self) {
        return gsap.from(self.lines, { yPercent: 100, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.06,
          scrollTrigger: { trigger: el, start: "top 90%" } });
      }});
    });
    gsap.utils.toArray(".eyebrow:not(.step .eyebrow)").forEach(el =>
      gsap.from(el, { opacity: 0, letterSpacing: "0.5em", duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } }));
    gsap.utils.toArray(".area-text .btn, .ctas .btn:not(.step .btn)").forEach(el =>
      gsap.from(el, { opacity: 0, y: 20, scale: 0.95, duration: 0.8, ease: "back.out(2)", scrollTrigger: { trigger: el, start: "top 95%" } }));
  });
})();
