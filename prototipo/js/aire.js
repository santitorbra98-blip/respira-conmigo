/* ================= CAPA WEBGL (Three.js) =================
   1) Portada: miles de partículas de aire que entran por la nariz,
      bajan por la tráquea y se reparten por los bronquios.
   2) MedicAer: luciérnagas con brillo real sobre el cielo nocturno.
   Se carga solo si hay WebGL y el usuario no ha pedido reducir el movimiento. */
(() => {
  const P = window.Portada;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!P || !P.webgl || reduce) return;
  const movil = innerWidth < 760;

  import("https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js").then(THREE => {
    const PR = Math.min(devicePixelRatio || 1, 2);

    const crearMaterial = (aditivo) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uOpacidad: { value: 0 }, uPR: { value: PR },
                  uA: { value: new THREE.Color(aditivo ? "#FFE9A3" : "#A6D4F2") },
                  uB: { value: new THREE.Color(aditivo ? "#FFF8DC" : "#BBA8EA") } },
      vertexShader: `
        attribute float aTam; attribute float aMezcla; attribute float aAlfa;
        uniform float uPR; varying float vMezcla; varying float vAlfa;
        void main(){ vMezcla = aMezcla; vAlfa = aAlfa;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aTam * uPR; }`,
      fragmentShader: `
        uniform float uOpacidad; uniform vec3 uA; uniform vec3 uB;
        varying float vMezcla; varying float vAlfa;
        void main(){ float d = length(gl_PointCoord - 0.5);
          float halo = smoothstep(0.5, 0.0, d); float nucleo = smoothstep(0.16, 0.0, d);
          vec3 c = mix(uA, uB, vMezcla) + nucleo * 0.2;
          float a = (halo * 0.3 + nucleo * 0.35) * vAlfa * uOpacidad;
          if (a < 0.01) discard;
          gl_FragColor = vec4(c, a); }`
    });

    const crearEscena = (contenedor, clase) => {
      const r = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
      r.setPixelRatio(PR);
      r.domElement.className = clase;
      contenedor.appendChild(r.domElement);
      const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
      const ajustar = () => { const w = contenedor.clientWidth, h = contenedor.clientHeight;
        r.setSize(w, h, false); cam.right = w; cam.bottom = -h; cam.updateProjectionMatrix(); };
      ajustar();
      return { r, cam, escena: new THREE.Scene(), ajustar };
    };

    /* ---------- 1 · AIRE EN LA PORTADA (desactivado: ahora son ráfagas SVG en js/portada.js) ---------- */
    if (false) {
      const { r, cam, escena, ajustar } = crearEscena(P.fig, "aire-canvas");
      const N = movil ? 120 : 300;
      const pos = new Float32Array(N * 3), tam = new Float32Array(N), mez = new Float32Array(N), alf = new Float32Array(N);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aTam", new THREE.BufferAttribute(tam, 1));
      geo.setAttribute("aMezcla", new THREE.BufferAttribute(mez, 1));
      geo.setAttribute("aAlfa", new THREE.BufferAttribute(alf, 1));
      const mat = crearMaterial(false);
      escena.add(new THREE.Points(geo, mat));

      /* Datos fijos de cada partícula */
      const brillo = [], t0 = [], vel = [], lado = [], fase = [], rama = [];
      for (let i = 0; i < N; i++) {
        t0.push(Math.random()); vel.push(0.08 + Math.random() * 0.09);
        lado.push((Math.random() - 0.5) * 2); fase.push(Math.random() * 6.28);
        tam[i] = (movil ? 4 : 5) + Math.random() * (movil ? 5 : 7);
        brillo.push(0.35 + Math.random() * 0.55);
      }

      /* Recorridos muestreados en píxeles de la figura */
      let aire = [], ramas = [];
      const muestrear = (el, n) => { const L = el.getTotalLength(), out = [];
        for (let k = 0; k <= n; k++) { const p = el.getPointAtLength(L * k / n); out.push(P.aPx(p.x, p.y)); } return out; };
      const construir = () => {
        ajustar();
        aire = muestrear(document.getElementById("particlePath"), 240);
        const carina = aire[aire.length - 1];
        ramas = [...document.querySelectorAll(".bronchi path")].map(el => {
          const pts = muestrear(el, 70), ini = pts[0], puente = [];
          for (let k = 0; k < 12; k++) puente.push({ x: carina.x + (ini.x - carina.x) * k / 12, y: carina.y + (ini.y - carina.y) * k / 12 });
          return puente.concat(pts);
        });
        for (let i = 0; i < N; i++) rama[i] = Math.floor(Math.random() * ramas.length);
      };
      construir();
      ScrollTrigger.addEventListener("refresh", construir);

      const enLista = (arr, u) => { const f = u * (arr.length - 1), k = Math.floor(f), d = f - k, a = arr[k], b = arr[Math.min(k + 1, arr.length - 1)];
        return { x: a.x + (b.x - a.x) * d, y: a.y + (b.y - a.y) * d, dx: b.x - a.x, dy: b.y - a.y }; };
      const CORTE = 0.62;   // tramo de vía aérea / tramo de bronquios

      let visible = true, reloj = 0;
      new IntersectionObserver(e => visible = e[0].isIntersecting).observe(document.getElementById("hero"));

      /* Calidad adaptativa: si los fotogramas van lentos, menos partículas y menos resolución */
      let activas = N, lentos = 0, muestras = 0;
      const vigilar = delta => {
        if (activas <= N * 0.3) return;
        muestras++; if (delta > 28) lentos++;
        if (muestras >= 60) {
          if (lentos > 30) { activas = Math.floor(activas * 0.6); geo.setDrawRange(0, activas); r.setPixelRatio(1); mat.uniforms.uPR.value = 1; ajustar(); }
          muestras = lentos = 0;
        }
      };

      gsap.ticker.add((time, delta) => {
        const { head, opacidad } = P.estado;
        mat.uniforms.uOpacidad.value = opacidad;
        if (!visible || opacidad < 0.01 || !aire.length) { if (r.info.render.frame) { r.clear(); } return; }
        reloj += delta / 1000; vigilar(delta);
        for (let i = 0; i < activas; i++) {
          const t = head * ((t0[i] + reloj * vel[i]) % 1);
          let p, abre;
          if (t < CORTE) { p = enLista(aire, t / CORTE); abre = t < 0.08 ? 30 * (1 - t / 0.08) + 9 : 9; }
          else { p = enLista(ramas[rama[i]], (t - CORTE) / (1 - CORTE)); abre = 9 + 16 * (t - CORTE) / (1 - CORTE); }
          const n = Math.hypot(p.dx, p.dy) || 1, ondula = Math.sin(reloj * 2.2 + fase[i]) * 0.6 + lado[i];
          pos[i * 3] = p.x + (-p.dy / n) * ondula * abre;
          pos[i * 3 + 1] = -(p.y + (p.dx / n) * ondula * abre);
          mez[i] = Math.min(1, t * 1.25);
          const frente = head < 0.999 ? 1 - Math.min(1, Math.max(0, (t - (head - 0.06)) / 0.06)) : 1 - Math.max(0, (t - 0.9) / 0.1);
          alf[i] = Math.min(1, t / 0.02) * frente * brillo[i];
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.aMezcla.needsUpdate = true; geo.attributes.aAlfa.needsUpdate = true;
        r.render(escena, cam);
      });
    }

    /* ---------- 3 · HOJAS QUE VUELAN CON LA BRISA (portada) ---------- */
    {
      const hero = document.getElementById("hero");
      /* Textura de hoja dibujada en un lienzo: blanca para teñirla por instancia */
      const lienzo = document.createElement("canvas"); lienzo.width = 128; lienzo.height = 64;
      const cx = lienzo.getContext("2d");
      const grad = cx.createLinearGradient(0, 0, 128, 64); grad.addColorStop(0, "#ffffff"); grad.addColorStop(1, "#d9d9d9");
      cx.fillStyle = grad; cx.beginPath(); cx.moveTo(4, 32);
      cx.bezierCurveTo(30, 2, 90, 0, 124, 32); cx.bezierCurveTo(90, 64, 30, 62, 4, 32); cx.fill();
      cx.strokeStyle = "rgba(0,0,0,.18)"; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(6, 32); cx.lineTo(120, 32); cx.stroke();
      for (let k = 0; k < 5; k++) { const x = 28 + k * 18; cx.beginPath(); cx.moveTo(x, 32); cx.lineTo(x + 12, 18 + k); cx.moveTo(x, 32); cx.lineTo(x + 12, 46 - k); cx.stroke(); }
      const tex = new THREE.CanvasTexture(lienzo); tex.colorSpace = THREE.SRGBColorSpace;

      const paleta = ["#7CC49A", "#A8D5BA", "#5FAE84", "#C6E6CF", "#94CBA6", "#6DB88E", "#C9B8EE"];
      const crearCapa = (clase, N, tMin, tMax, opac) => {
        const { r, cam, escena, ajustar } = crearEscena(hero, clase);
        cam.near = -500; cam.far = 500; cam.updateProjectionMatrix();
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: opac });
        const malla = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.5), mat, N);
        escena.add(malla);
        const hojas = [], dummy = new THREE.Object3D(), col = new THREE.Color();
        const w0 = () => hero.clientWidth, h0 = () => hero.clientHeight;
        const nueva = (h, inicio) => Object.assign(h, {
          x: inicio ? Math.random() * w0() : -60 - Math.random() * 200, y: Math.random() * h0() * 0.85,
          v: 45 + Math.random() * 70, s: tMin + Math.random() * (tMax - tMin), ph: Math.random() * 6.28,
          fy: 0.6 + Math.random() * 0.9, rx: Math.random() * 6.28, ry: Math.random() * 6.28, rz: Math.random() * 6.28,
          vrx: (Math.random() - 0.5) * 2, vrz: (Math.random() - 0.5) * 1.6 });
        for (let i = 0; i < N; i++) {
          hojas.push(nueva({}, true));
          malla.setColorAt(i, col.set(paleta[Math.random() < 0.12 ? 6 : Math.floor(Math.random() * 6)]));
        }
        window.addEventListener("resize", ajustar);
        let visible = true, reloj = 0;
        new IntersectionObserver(e => visible = e[0].isIntersecting).observe(hero);
        gsap.ticker.add((time, delta) => {
          if (!visible) return;
          const dt = Math.min(delta, 50) / 1000; reloj += dt;
          /* Rachas de viento: más fuertes de vez en cuando y al respirar */
          const racha = 1 + 0.7 * Math.max(0, Math.sin(reloj * 0.35)) + 0.35 * Math.sin(reloj * 1.1) + (P.estado.opacidad > 0.5 ? 0.4 : 0);
          for (let i = 0; i < N; i++) {
            const h = hojas[i];
            h.x += h.v * racha * dt;
            h.y += (Math.sin(reloj * h.fy + h.ph) * 28 + 10) * dt;
            h.rx += h.vrx * dt * racha; h.rz += h.vrz * dt;
            h.ry = Math.sin(reloj * 2.4 * h.fy + h.ph) * 1.3;
            if (h.x > w0() + 80 || h.y > h0() + 60) nueva(h, false);
            dummy.position.set(h.x, -h.y, 0);
            dummy.rotation.set(h.rx, h.ry, h.rz);
            dummy.scale.set(h.s, h.s, h.s);
            dummy.updateMatrix(); malla.setMatrixAt(i, dummy.matrix);
          }
          malla.instanceMatrix.needsUpdate = true;
          r.render(escena, cam);
        });
      };
      crearCapa("hojas-canvas", movil ? 14 : 30, 18, 34, 0.9);          // detrás de la figura y el texto
      crearCapa("hojas-canvas delante", movil ? 3 : 6, 46, 70, 0.55);   // unas pocas, grandes, en primer plano
    }

    /* ---------- 2 · LUCIÉRNAGAS EN MEDICAER ---------- */
    {
      const sec = document.querySelector(".medicaer");
      const { r, cam, escena, ajustar } = crearEscena(sec, "luci-canvas");
      const N = movil ? 70 : 160;
      const pos = new Float32Array(N * 3), tam = new Float32Array(N), mez = new Float32Array(N), alf = new Float32Array(N);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aTam", new THREE.BufferAttribute(tam, 1));
      geo.setAttribute("aMezcla", new THREE.BufferAttribute(mez, 1));
      geo.setAttribute("aAlfa", new THREE.BufferAttribute(alf, 1));
      const mat = crearMaterial(true);
      escena.add(new THREE.Points(geo, mat));
      const base = [];
      for (let i = 0; i < N; i++) {
        base.push({ x: Math.random(), y: 0.15 + Math.random() * 0.8, ax: 20 + Math.random() * 60, ay: 15 + Math.random() * 40,
                    fx: 0.1 + Math.random() * 0.25, fy: 0.12 + Math.random() * 0.3, ph: Math.random() * 6.28, pp: 0.6 + Math.random() * 1.6 });
        tam[i] = 10 + Math.random() * 22; mez[i] = Math.random();
      }
      geo.attributes.aTam.needsUpdate = true; geo.attributes.aMezcla.needsUpdate = true;
      let visible = false, reloj = 0;
      new IntersectionObserver(e => visible = e[0].isIntersecting).observe(sec);
      window.addEventListener("resize", () => ajustar());
      gsap.ticker.add((time, delta) => {
        const nivel = window.Noche ? window.Noche.nivel : 0;
        if (!visible || nivel < 0.01) return;
        reloj += delta / 1000;
        const w = sec.clientWidth, h = sec.clientHeight;
        mat.uniforms.uOpacidad.value = nivel;
        for (let i = 0; i < N; i++) {
          const b = base[i];
          pos[i * 3] = b.x * w + Math.sin(reloj * b.fx + b.ph) * b.ax;
          pos[i * 3 + 1] = -(b.y * h + Math.cos(reloj * b.fy + b.ph * 1.3) * b.ay);
          alf[i] = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(reloj * b.pp + b.ph), 3);
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.aAlfa.needsUpdate = true;
        r.render(escena, cam);
      });
    }
  }).catch(err => console.warn("Capa WebGL no disponible:", err));
})();
