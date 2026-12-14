/* ================= CATÁLOGO, FORMULARIO Y CIERRE ================= */
(() => {
  /* Ajustes pendientes de validar con la clínica */
  const MOSTRAR_PRECIOS = true;          // el plan pide decidir si se muestran
  const WHATSAPP = "34000000000";        // [pendiente] número de MedicAer

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.registerPlugin(Flip);
  const datos = window.PRODUCTOS || [];
  const grid = document.getElementById("gridProd");
  const NOMBRES = { dormir: "Sueño y CPAP", entrenar: "Entrenamiento respiratorio", secreciones: "Manejo de secreciones",
                    nariz: "Nariz y vía aérea superior", inhalar: "Terapia inhalada", oxigeno: "Oxigenoterapia" };
  const eur = v => v.toLocaleString("es-ES", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €";
  const precioTxt = p => !MOSTRAR_PRECIOS || !p.precio ? "Consultar" : (p.desde ? "desde " : "") + eur(p.precio);

  /* Tarjetas */
  datos.forEach(p => {
    const b = document.createElement("button");
    b.className = "prod"; b.dataset.n = p.necesidad; b.dataset.id = p.id;
    b.dataset.txt = (p.nombre + " " + p.categoria).toLowerCase();
    b.innerHTML = `<div class="img"><img loading="lazy" src="${p.imagen}" alt="${p.nombre}"></div>
      <div class="info"><span class="cat">${NOMBRES[p.necesidad] || p.categoria}</span><h3>${p.nombre}</h3>
      <div class="pie-p"><b>${precioTxt(p)}</b><span class="ver">Ver ficha →</span></div></div>`;
    b.addEventListener("click", () => abrir(p));
    grid.appendChild(b);
  });
  const vacio = document.createElement("p"); vacio.className = "vacio"; vacio.textContent = "No hay productos con ese criterio. Pregúntanos y te orientamos."; vacio.hidden = true; grid.appendChild(vacio);

  /* Filtro con animación Flip */
  let filtro = "todo";
  const contador = document.getElementById("contador"), buscar = document.getElementById("buscar");
  function aplicar(animar = true) {
    const cards = [...grid.querySelectorAll(".prod")];
    const estado = Flip.getState(cards);
    const q = buscar.value.trim().toLowerCase();
    let n = 0;
    cards.forEach(c => { const ok = (filtro === "todo" || c.dataset.n === filtro) && (!q || c.dataset.txt.includes(q));
                         c.style.display = ok ? "" : "none"; if (ok) n++; });
    vacio.hidden = n > 0;
    contador.textContent = n + (n === 1 ? " producto" : " productos");
    if (animar && !reduce) Flip.from(estado, { duration: 0.6, ease: "power2.inOut", scale: true, absolute: true,
      onEnter: el => gsap.fromTo(el, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.02 }),
      onLeave: el => gsap.to(el, { opacity: 0, scale: 0.8, duration: 0.4 }) });
  }
  function elegir(n) {
    filtro = n;
    document.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c.dataset.n === n));
    aplicar();
  }
  document.querySelectorAll(".chip").forEach(c => c.addEventListener("click", () => elegir(c.dataset.n)));
  buscar.addEventListener("input", () => aplicar(false));
  document.querySelectorAll("[data-filtro]").forEach(a => a.addEventListener("click", () => elegir(a.dataset.filtro)));
  aplicar(false);

  /* Ficha de producto */
  const dlg = document.getElementById("ficha"), $ = id => document.getElementById(id);
  function abrir(p) {
    $("fImg").src = p.imagen; $("fImg").alt = p.nombre;
    $("fCat").textContent = NOMBRES[p.necesidad] || p.categoria;
    $("fNombre").textContent = p.nombre;
    $("fDesc").textContent = p.descripcion || "Consúltanos para conocer características, compatibilidades y modo de uso.";
    $("fOpc").innerHTML = p.opciones ? `${p.atributo || "Opciones"}: ` + p.opciones.split(",").map(o => `<span>${o.trim()}</span>`).join("") : "";
    $("fPrecio").innerHTML = MOSTRAR_PRECIOS && p.precio ? `${precioTxt(p)} <small>· precio orientativo, confirmar vigente</small>` : "Precio: consultar";
    $("fWa").href = `https://wa.me/${WHATSAPP}?text=` + encodeURIComponent(`Hola, quería consultar la disponibilidad de: ${p.nombre}`);
    $("fAse").onclick = () => { dlg.close(); const s = $("areaSel"); s.value = "MedicAer · Consulta de producto"; };
    dlg.showModal(); window.lenis && window.lenis.stop();
    if (!reduce) gsap.fromTo(dlg, { opacity: 0, y: 40, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out" });
  }
  $("fCerrar").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => window.lenis && window.lenis.start());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

  if (!reduce) gsap.from(".chip", { opacity: 0, y: 20, stagger: 0.05, duration: 0.6, scrollTrigger: { trigger: ".finder", start: "top 85%" } });

  /* Botones de cada área: preseleccionan el área en el formulario */
  document.querySelectorAll(".area").forEach(a => {
    const area = a.querySelector(".eyebrow").textContent.trim().toLowerCase();
    const opt = [...$("areaSel").options].find(o => area.includes(o.text.toLowerCase().split(" (")[0].split(" y ")[0]));
    a.querySelector(".btn").addEventListener("click", () => { if (opt) $("areaSel").value = opt.text; });
  });

  /* Formulario (prototipo: valida pero no envía) */
  $("form").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target; let ok = true;
    f.querySelectorAll("[required]").forEach(i => { const v = i.type === "checkbox" ? i.checked : i.value.trim();
      i.classList.toggle("err", !v); if (!v) ok = false; });
    if (ok) { $("formOk").hidden = false; f.querySelector("button").disabled = true; }
  });

  /* Cierre: las mariposas vuelven y rodean el botón Pedir cita */
  const anillo = $("anillo");
  const N = 12, mars = [];
  for (let i = 0; i < N; i++) { const m = Mariposas.crear(Mariposas.colores[i % 8]); anillo.appendChild(m); mars.push(m); }
  const rx = Math.min(230, innerWidth * 0.4), ry = 120;
  const angulos = [];
  mars.forEach((m, i) => {
    const a = (i / N) * Math.PI * 2; angulos.push(a);
    const fin = { x: Math.cos(a) * rx, y: Math.sin(a) * ry, rotation: 0 };
    if (reduce) { gsap.set(m, fin); return; }
    gsap.fromTo(m, { x: (Math.random() - 0.5) * innerWidth * 1.4, y: -500 - Math.random() * 300, rotation: (Math.random() - 0.5) * 60, opacity: 0 },
      { ...fin, opacity: 1, ease: "power2.out", scrollTrigger: { trigger: ".cierre", start: "top 85%", end: "center 55%", scrub: 1.2 } });
  });
  /* El anillo gira; cada mariposa se mantiene derecha y mira hacia donde avanza */
  if (!reduce) {
    const giro = { r: 0 };
    gsap.to(giro, { r: 360, duration: 60, repeat: -1, ease: "none", onUpdate: () => {
      gsap.set(anillo, { rotation: giro.r });
      mars.forEach((m, i) => {
        gsap.set(m.querySelector(".m-giro"), { rotation: -giro.r });
        Mariposas.orientar(m, -Math.sin(angulos[i] + giro.r * Math.PI / 180));
      });
    }});
  }
})();
