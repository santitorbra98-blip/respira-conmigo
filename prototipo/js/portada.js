gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, DrawSVGPlugin);

const NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("person");

/* Mariposas: salen del pulmón y vuelan hacia fuera */
const flights = [
  [[300,640],[220,560],[120,520],[10,430],[-120,380]],
  [[300,640],[380,560],[460,440],[540,300],[640,140]],
  [[300,640],[270,520],[190,400],[120,250],[60,40]],
  [[300,640],[350,660],[430,600],[480,500],[720,560]],
  [[300,640],[250,700],[160,700],[90,610],[-80,560]],
  [[300,640],[320,540],[350,400],[420,260],[460,40]],
  [[300,640],[230,620],[150,600],[40,560],[-60,460]],
  [[300,640],[370,700],[440,720],[500,650],[690,700]],
  [[300,640],[290,580],[240,470],[200,330],[220,120]],
  [[300,640],[340,600],[420,520],[480,390],[650,420]],
  [[300,640],[260,650],[200,560],[110,470],[-20,300]],
  [[300,640],[350,690],[430,650],[520,570],[600,480]],
  [[300,640],[310,560],[300,480],[400,420],[530,200]],
];
/* Las mariposas viven en una capa HTML sobre la figura; sus rutas se
   definen en coordenadas del dibujo y se convierten a píxeles */
const capa = document.getElementById("bfCapa");
const fig = document.querySelector(".figure");
fig.appendChild(capa);
const aPx = (x, y) => {
  const pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
  const p = pt.matrixTransform(svg.getScreenCTM()), r = fig.getBoundingClientRect();
  const s = gsap.getProperty(fig, "scale") || 1;
  return { x: (p.x - r.left) / s, y: (p.y - r.top) / s };
};
/* Estado compartido con la capa WebGL de partículas (js/aire.js) */
const webgl = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch (e) { return false; } })();
window.Portada = { aPx, svg, fig, webgl, estado: { head: 0, opacidad: 0 } };

const butterflies = flights.map((pts, i) => {
  const g = Mariposas.crear(i);
  capa.appendChild(g);
  return { g, pts };
});
const colocar = (k) => butterflies.forEach(({ g, pts }) => {
  const p = aPx(...pts[k]); gsap.set(g, { x: p.x, y: p.y, scale: k ? 1.2 : 0, opacity: k ? 1 : 0 });
});

/* El pulmón como árbol: hojas a lo largo de los bronquios */
const hojasArbol = [];
{
  const capaH = document.getElementById("hojasArbol");
  const tipos = ["", "b", "c"];
  document.querySelectorAll(".bronchi path").forEach((br, bi) => {
    const L = br.getTotalLength();
    for (let k = 0.3; k <= 1.001; k += 0.14) {
      const p = br.getPointAtLength(L * Math.min(k, 1)), q = br.getPointAtLength(L * Math.min(k + 0.02, 1) - 0.5);
      const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      [-1, 1].forEach((lado, s) => {
        if (k < 0.95 && (Math.round(k * 10) + s + bi) % 2) return;     // alterna lados
        const g = document.createElementNS(NS, "g");
        g.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(ang + lado * (48 + Math.random() * 20)).toFixed(1)})`);
        const h = document.createElementNS(NS, "path");
        const t = 9 + Math.random() * 9;
        h.setAttribute("d", `M0 0 C ${t * .3} ${-t * .42}, ${t * .8} ${-t * .42}, ${t} 0 C ${t * .8} ${t * .42}, ${t * .3} ${t * .42}, 0 0 Z`);
        h.setAttribute("class", tipos[Math.floor(Math.random() * 3)]);
        g.appendChild(h); capaH.appendChild(g); hojasArbol.push(h);
      });
    }
  });
}

/* Ráfagas de aire: líneas onduladas que recorren la vía aérea */
const rafagas = [];
{
  const base = document.createElementNS(NS, "path");
  const ondulada = (d, amp, ondas, fase) => {
    base.setAttribute("d", d);
    const L = base.getTotalLength(), n = Math.max(24, Math.round(L / 4)), pts = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n, p = base.getPointAtLength(L * u), q = base.getPointAtLength(Math.min(L, L * u + 1));
      const dx = q.x - p.x || 0.001, dy = q.y - p.y, m = Math.hypot(dx, dy);
      const off = amp * Math.sin(u * ondas * Math.PI * 2 + fase) * Math.sin(Math.PI * Math.min(1, u * 1.15));
      pts.push(`${(p.x - dy / m * off).toFixed(1)} ${(p.y + dx / m * off).toFixed(1)}`);
    }
    return "M" + pts.join(" L ");
  };
  const crear = (grupo, d, amp, ondas, clase) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", ondulada(d, amp, ondas, Math.random() * 6.28));
    if (clase) p.setAttribute("class", clase);
    document.getElementById(grupo).appendChild(p);
    rafagas.push(p);
  };
  /* Entrada: llegan desde la izquierda y se meten por la nariz */
  [[150, 236], [132, 262], [158, 290], [176, 216], [120, 248]].forEach(([x, y], i) =>
    crear("rafEntrada", `M${x} ${y} C ${x + 70} ${y}, ${250} ${259 + (y - 259) * 0.3}, 298 259`, 5 + Math.random() * 4, 2 + (i % 2), i % 2 ? "azul" : ""));
  /* Tráquea */
  for (let i = 0; i < 4; i++) crear("rafTraquea", "M300 262 L 300 522", 3 + i * 1.5, 3 + i, i % 2 ? "azul" : "");
  /* Bronquios: una ráfaga por rama, desde la carina */
  document.querySelectorAll(".bronchi path").forEach((br, i) => {
    const d = br.getAttribute("d"), ini = d.match(/^M\s*([\d.]+)\s+([\d.]+)/);
    const desde = ini && (+ini[1] !== 300 || +ini[2] !== 520) ? "M300 520 L " + ini[1] + " " + ini[2] + " " + d.replace(/^M/, "") .replace(/^\s*[\d.]+\s+[\d.]+/, "") : d;
    crear("rafBronquios", desde, 2.5, 2, i % 2 ? "azul" : "");
  });
}

const steps = gsap.utils.toArray(".step");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const soplar = (p) => {
  const dur = 1.3 + Math.random() * 1.1;
  gsap.timeline({ repeat: -1, delay: Math.random() * 2, repeatDelay: 0.2 + Math.random() * 1.2 })
    .fromTo(p, { drawSVG: "0% 0%" }, { drawSVG: "0% 38%", duration: dur * 0.35, ease: "sine.in" })
    .to(p, { drawSVG: "62% 100%", duration: dur * 0.4, ease: "none" })
    .to(p, { drawSVG: "100% 100%", duration: dur * 0.25, ease: "sine.out" });
};

if (reduce) {
  /* Sin animación: estado final estático */
  gsap.set(rafagas, { drawSVG: "25% 70%" });
  gsap.set(".raf", { opacity: 1 });
  gsap.set(steps, { opacity: 0 });
  gsap.set(steps[4], { opacity: 1 });
  gsap.set("#lung", { opacity: 1 });
  requestAnimationFrame(() => colocar(2));
  gsap.set(hojasArbol, { scale: 1, transformOrigin: "0% 50%" });
  gsap.set("#cuerpo, #melena, .mejilla", { opacity: 1 });
  document.getElementById("hint").style.display = "none";
} else {
  gsap.set(["#front", "#back", "#clavicula", "#cara", ".rasgo", ".bronchi path", "#airPath", "#airCore", ".swirl path"], { drawSVG: "0%" });

  rafagas.forEach(soplar);

  const swap = (from, to, at) => {
    tl.to(steps[from], { opacity: 0, y: -30, duration: 0.4 }, at)
      .fromTo(steps[to], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5 }, at + 0.35);
  };

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: "#hero", start: "top top", end: "+=550%", scrub: 1, pin: true, anticipatePin: 1 }
  });

  /* Reposo: respira despacio (pecho y hombros) y la brisa mueve la melena */
  const reposo = () => {
    gsap.to("#pecho", { scaleY: 1.012, scaleX: 1.006, transformOrigin: "50% 100%", duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.to("#cabeza, #melena", { y: -2.5, duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.utils.toArray(".mechon").forEach((m, i) => gsap.to(m, { rotation: i % 2 ? 2.5 : -2.5, skewX: i < 2 ? -3 : 3,
      transformOrigin: "50% 0%", duration: 2 + i * 0.4, repeat: -1, yoyo: true, ease: "sine.inOut", delay: i * 0.3 }));
    gsap.to("#peloFondo", { skewX: 1.2, transformOrigin: "50% 0%", duration: 3.4, repeat: -1, yoyo: true, ease: "sine.inOut" });
  };

  /* 0 · Se dibuja la persona */
  /* Se dibuja sola al cargar; el primer tramo de scroll acerca la figura */
  gsap.timeline({ delay: 0.3 })
    .to("#cara", { drawSVG: "100%", duration: 1.8, ease: "power2.inOut" }, 0)
    .fromTo("#cara", { fillOpacity: 0 }, { fillOpacity: 1, duration: 1.2, ease: "power2.out" }, 1)
    .to("#melena", { opacity: 1, duration: 1.6, ease: "power2.out" }, 0.6)
    .from("#flequillo", { opacity: 0, y: -10, duration: 1.4, ease: "power2.out" }, 0.9)
    .to(["#front", "#back"], { drawSVG: "100%", duration: 2.2, ease: "power2.inOut" }, 0.4)
    .to("#clavicula", { drawSVG: "100%", duration: 1, ease: "power2.out" }, 1.8)
    .to(".rasgo", { drawSVG: "100%", duration: 0.9, stagger: 0.08, ease: "power2.out" }, 1.4)
    .to(".mejilla", { opacity: 1, duration: 1.2 }, 2.2)
    .to("#cuerpo", { opacity: 1, duration: 1.4, ease: "power2.out" }, 1.4)
    .add(reposo, 2.4)
    .from("#person", { scale: 0.96, opacity: 0.4, transformOrigin: "50% 60%", duration: 2.6, ease: "power2.out" }, 0)
    .from(".colinas .colina", { yPercent: 40, opacity: 0, duration: 2, stagger: 0.15, ease: "power3.out" }, 0)
    .from(".nube", { opacity: 0, x: -60, duration: 2.4, stagger: 0.2, ease: "power2.out" }, 0.2)
    .from(".sol", { opacity: 0, scale: 0.6, duration: 2.5, ease: "power2.out" }, 0);
  tl.to(".colinas .c1", { x: -30, duration: 14 }, 0)
    .to(".colinas .c2", { x: -70, duration: 14 }, 0)
    .to(".colinas .c3", { x: -130, duration: 14 }, 0)
    .to(".sol", { y: -60, scale: 1.15, duration: 14 }, 0);
  tl.to("#hint", { opacity: 0, duration: 0.3 }, 0)
    .to(".figure", { scale: 1.04, transformOrigin: "50% 32%", duration: 2, ease: "sine.inOut" }, 0);

  /* 1 · Nariz */
  swap(0, 1, 2.2);
  tl.to("#noseGlow", { opacity: 1, scale: 1.3, transformOrigin: "50% 50%", duration: 0.8, yoyo: true, repeat: 1 }, 3.2)
    .to("#airPath, #airCore", { drawSVG: "0% 22%", duration: 1.6 }, 3);

  /* Ráfagas: entran por la nariz, bajan por la tráquea y se reparten por los bronquios */
  tl.to("#rafEntrada", { opacity: 1, duration: 0.6 }, 2.7)
    .to("#rafTraquea", { opacity: 1, duration: 0.6 }, 5.3)
    .to("#rafBronquios", { opacity: 1, duration: 0.8 }, 7.7)
    .to("#rafEntrada", { opacity: 0.55, duration: 1 }, 10.2);

  /* 2 · Vía aérea */
  swap(1, 2, 4.9);
  tl.to("#airPath, #airCore", { drawSVG: "0% 100%", duration: 2.2 }, 5.2);

  /* 3 · Pulmones */
  swap(2, 3, 7.4);
  tl.to("#lung", { opacity: 1, duration: 1 }, 7.4)
    .to(".bronchi path", { drawSVG: "100%", duration: 1.4, stagger: 0.12 }, 7.6)
    .to("#lungWrap", { scale: 1.07, transformOrigin: "50% 10%", duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, 8.2);

  /* 3b · Brotan las hojas del árbol bronquial */
  gsap.set(hojasArbol, { scale: 0, transformOrigin: "0% 50%" });
  tl.to(hojasArbol, { scale: 1, duration: 0.5, ease: "back.out(2.5)", stagger: { each: 1.8 / hojasArbol.length, from: "start" } }, 8.1);
  const vuelan = hojasArbol.filter((_, i) => i % 3 === 0);
  vuelan.forEach((h, i) => tl.to(h, { x: () => 120 + Math.random() * 260, y: () => -60 - Math.random() * 220,
    rotation: () => 200 + Math.random() * 400, opacity: 0, duration: 2.4, ease: "power1.in" }, 10.2 + i * 0.05));
  hojasArbol.filter((_, i) => i % 3).forEach(h => gsap.to(h, { rotation: "random(-14,14)", duration: "random(1.6,3)",
    repeat: -1, yoyo: true, ease: "sine.inOut", delay: Math.random() * 2 }));

  /* 4 · Mariposas */
  swap(3, 4, 10.4);
  /* Vuelos: se recalculan si cambia el tamaño de la ventana */
  let vuelo = null;
  const crearVuelos = () => {
    if (vuelo) { tl.remove(vuelo); vuelo.kill(); }
    vuelo = gsap.timeline();
    butterflies.forEach(({ g, pts }, i) => {
      /* Terminan dentro de la pantalla y se quedan revoloteando junto al mensaje final */
      const ruta = pts.slice(0, 4).map(([x, y]) => aPx(x, y));
      const at = i * 0.14;
      vuelo.set(g, { x: ruta[0].x, y: ruta[0].y, scale: 0, opacity: 0 }, 0)
        .to(g, { scale: 1.1 + (i % 3) * 0.15, opacity: 1, duration: 0.4 }, at)
        .to(g, { motionPath: { path: ruta, curviness: 1.4 }, rotation: (ruta[3].x - ruta[0].x) > 0 ? 10 : -10,
                 duration: 2.6, ease: "power2.out", onUpdate: Mariposas.seguir(g) }, at);
    });
    tl.add(vuelo, 10);
  };
  crearVuelos();
  let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { crearVuelos(); ScrollTrigger.refresh(); }, 250); });
  tl.to("#lungWrap", { scale: 0.97, transformOrigin: "50% 10%", duration: 1 }, 10.2)
    .to({}, { duration: 0.8 });
}


/* ================= NATURALEZA: NUBES Y BRISA ================= */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.getElementById("hero");
  const brisa = document.getElementById("brisa");
  const NSB = "http://www.w3.org/2000/svg";

  if (!reduce) {
    gsap.to("#nube1", { x: 160, duration: 46, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.to("#nube2", { x: -140, duration: 38, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.to("#nube3", { x: 120, duration: 54, repeat: -1, yoyo: true, ease: "sine.inOut" });
  }

  /* Ráfaga: una línea ondulada que se dibuja, avanza y se enrosca al final */
  const rafagaPath = (w, h) => {
    const nariz = window.Portada ? window.Portada.aPx(300, 258) : { x: w * 0.6, y: h * 0.3 };
    const fig = window.Portada ? window.Portada.fig.getBoundingClientRect() : { left: 0, top: 0, width: 0 };
    const hr = hero.getBoundingClientRect();
    const nx = nariz.x + fig.left - hr.left, ny = nariz.y + fig.top - hr.top;
    const haciaNariz = false;   // la entrada por la nariz la hacen ya las ráfagas de la figura
    const y0 = haciaNariz ? ny + (Math.random() - 0.5) * 140 : h * (0.1 + Math.random() * 0.75);
    const x0 = -40 + Math.random() * w * 0.25;
    /* No cruzan por encima de la figura: terminan antes de su borde */
    const borde = fig.left - hr.left + fig.width * 0.22;
    const len = Math.min(260 + Math.random() * 380, Math.max(160, borde - x0 - 50));
    const amp = 10 + Math.random() * 22, ondas = 2 + Math.floor(Math.random() * 2);
    let d = `M${x0} ${y0}`, x = x0;
    const paso = len / ondas;
    for (let i = 0; i < ondas; i++) {
      const s = i % 2 ? 1 : -1;
      d += ` C ${x + paso * 0.35} ${y0 + s * amp}, ${x + paso * 0.65} ${y0 + s * amp}, ${x + paso} ${y0}`;
      x += paso;
    }
    const r = 12 + Math.random() * 14, giro = Math.random() < 0.5 ? -1 : 1;
    if (!haciaNariz || Math.random() < 0.5)
      d += ` c ${r * 1.4} 0, ${r * 2} ${giro * -r * 1.4}, ${r} ${giro * -r * 1.8} c ${-r * 0.9} ${giro * -r * 0.4}, ${-r * 1.4} ${giro * r * 0.6}, ${-r * 0.6} ${giro * r * 1.1}`;
    return d;
  };

  const lanzar = () => {
    if (!document.body.contains(brisa)) return;
    const w = hero.clientWidth, h = hero.clientHeight;
    brisa.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const p = document.createElementNS(NSB, "path");
    p.setAttribute("d", rafagaPath(w, h));
    if (Math.random() < 0.5) p.setAttribute("class", "azul");
    brisa.appendChild(p);
    const dur = 1.6 + Math.random() * 1.4;
    gsap.timeline({ onComplete: () => p.remove() })
      .fromTo(p, { drawSVG: "0% 0%" }, { drawSVG: "0% 55%", duration: dur * 0.45, ease: "sine.in" })
      .to(p, { drawSVG: "45% 100%", duration: dur * 0.35, ease: "none" })
      .to(p, { drawSVG: "100% 100%", duration: dur * 0.3, ease: "sine.out" });
  };

  if (reduce) {
    requestAnimationFrame(() => { for (let i = 0; i < 4; i++) { lanzar(); } gsap.globalTimeline.progress(1); });
    return;
  }
  let activo = true;
  new IntersectionObserver(e => activo = e[0].isIntersecting).observe(hero);
  const bucle = () => { if (activo) lanzar(); gsap.delayedCall(0.35 + Math.random() * 0.9, bucle); };
  gsap.delayedCall(1.2, bucle);
})();
