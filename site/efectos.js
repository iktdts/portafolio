// Efectos visuales de la baraja: forja del héroe, cartas holográficas, reparto de la baraja,
// papel picado y cartas que se voltean al hacer scroll. Sin librerías. Con prefers-reduced-motion
// no se anima nada: la página se ve completa y quieta.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const punteroFino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lsGet = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* sin almacenamiento, no pasa nada */ } };

  // ---------- Papel picado ----------
  // Una tira de banderitas bajo el encabezado. Cada banderita es un div con máscara SVG (los
  // recortes) y su propio balanceo.
  const papelPicado = () => {
    // la tira ya viene en el HTML (vacía y con su altura) para que no empuje la página al llenarse
    const tira = document.querySelector(".papel-picado");
    if (!tira) return;
    const COLORES = ["var(--sunset)", "var(--dusk)", "var(--breeze)", "var(--sunset-soft)", "var(--twilight)"];
    const pintar = () => {
      const n = Math.ceil(window.innerWidth / 46) + 1;
      tira.replaceChildren();
      for (let i = 0; i < n; i++) {
        const b = document.createElement("span");
        b.style.setProperty("--c", COLORES[i % COLORES.length]);
        b.style.animationDelay = `${-(i * 0.37) % 3}s`;
        tira.append(b);
      }
    };
    pintar();
    let t;
    addEventListener("resize", () => { clearTimeout(t); t = setTimeout(pintar, 200); });
  };

  // ---------- Cartas holográficas y volteo ----------
  // Las cartas que se inclinan o se voltean reciben la clase .tf (transform 3D) y una capa .holo.
  const prepararCarta = (c) => {
    c.classList.add("tf");
    if (!c.querySelector(":scope > .holo")) {
      const h = document.createElement("span");
      h.className = "holo";
      h.setAttribute("aria-hidden", "true");
      c.append(h);
    }
  };

  const holografico = (c) => {
    prepararCarta(c);
    let pendiente = null;
    c.addEventListener("pointermove", (e) => {
      if (pendiente) return;
      pendiente = requestAnimationFrame(() => {
        pendiente = null;
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--ry", `${(x - 0.5) * 16}deg`);
        c.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
        c.style.setProperty("--mx", `${x * 100}%`);
        c.style.setProperty("--my", `${y * 100}%`);
        c.style.setProperty("--px", `${x * 100}%`);
        c.style.setProperty("--py", `${y * 100}%`);
      });
    });
    c.addEventListener("pointerenter", () => c.classList.add("holo-on"));
    c.addEventListener("pointerleave", () => {
      c.classList.remove("holo-on");
      c.style.setProperty("--rx", "0deg");
      c.style.setProperty("--ry", "0deg");
    });
  };

  // El reverso de la carta, el mismo para el reparto y para el volteo.
  const dorso = (cls = "carta-dorso") => {
    const d = document.createElement("span");
    d.className = cls;
    d.setAttribute("aria-hidden", "true");
    d.innerHTML = '<span class="dorso-marco"><span class="dorso-sello">ACH</span><span class="dorso-texto">LOTERÍA</span></span>';
    return d;
  };

  const voltearAlVer = (cartas) => {
    const io = new IntersectionObserver((entradas) => {
      for (const en of entradas) {
        if (!en.isIntersecting) continue;
        const c = en.target;
        io.unobserve(c);
        c.style.setProperty("--t", "0.9s");
        c.classList.remove("por-voltear");
        c.addEventListener("transitionend", () => c.style.removeProperty("--t"), { once: true });
      }
    }, { threshold: 0.45 });
    for (const c of cartas) {
      prepararCarta(c);
      c.append(dorso());
      c.classList.add("por-voltear");
      io.observe(c);
    }
  };

  // ---------- Forja ----------
  // El martillo sube, golpea el yunque y saltan chispas en un canvas encima del dibujo.
  const forja = () => {
    const arte = document.querySelector(".forja");
    if (!arte) return;
    const svg = arte.querySelector("svg");
    const carta = arte.closest(".carta");
    const lienzo = document.createElement("canvas");
    lienzo.className = "chispas";
    lienzo.setAttribute("aria-hidden", "true");
    arte.append(lienzo);
    const ctx = lienzo.getContext("2d");
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let chispas = [];
    let corriendo = false;

    const medir = () => {
      const r = arte.getBoundingClientRect();
      lienzo.width = r.width * dpr;
      lienzo.height = r.height * dpr;
      lienzo.style.width = `${r.width}px`;
      lienzo.style.height = `${r.height}px`;
    };
    medir();
    addEventListener("resize", medir);

    // punto de impacto en coordenadas del viewBox (64 x 64) -> píxeles del canvas
    const impacto = () => {
      const a = arte.getBoundingClientRect();
      const s = svg.getBoundingClientRect();
      const esc = Math.min(s.width, s.height) / 64;
      const ox = s.left - a.left + (s.width - 64 * esc) / 2;
      const oy = s.top - a.top + (s.height - 64 * esc) / 2;
      return { x: (ox + 44 * esc) * dpr, y: (oy + 34 * esc) * dpr, esc: esc * dpr };
    };

    const cuadro = () => {
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      chispas = chispas.filter((p) => p.vida > 0);
      for (const p of chispas) {
        p.vx *= 0.985;
        p.vy += p.g;
        p.x += p.vx;
        p.y += p.vy;
        p.vida -= p.decae;
        ctx.strokeStyle = `rgba(${p.color}, ${Math.max(p.vida, 0)})`;
        ctx.lineWidth = p.ancho;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
        ctx.stroke();
      }
      if (chispas.length) requestAnimationFrame(cuadro);
      else corriendo = false;
    };

    const soltarChispas = () => {
      const { x, y, esc } = impacto();
      const n = 34 + Math.floor(Math.random() * 12);
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
        const vel = (0.9 + Math.random() * 2.4) * esc;
        chispas.push({
          x, y,
          vx: Math.cos(ang) * vel,
          vy: Math.sin(ang) * vel,
          g: 0.045 * esc,
          vida: 1,
          decae: 0.010 + Math.random() * 0.016,
          ancho: (0.45 + Math.random() * 0.6) * esc * 0.75,
          color: Math.random() < 0.5 ? "255, 122, 23" : Math.random() < 0.7 ? "255, 194, 133" : "255, 236, 200",
        });
      }
      if (!corriendo) { corriendo = true; requestAnimationFrame(cuadro); }
    };

    let golpeando = false;
    const golpe = () => {
      if (golpeando) return;
      golpeando = true;
      const m = svg.querySelector(".martillo");
      const anim = m.animate(
        [
          { transform: "rotate(0deg)" },
          { transform: "rotate(32deg)", offset: 0.45, easing: "cubic-bezier(.3,0,.8,.2)" },
          { transform: "rotate(-5deg)", offset: 0.72 },
          { transform: "rotate(0deg)" },
        ],
        { duration: 620, easing: "ease-out" },
      );
      setTimeout(() => {
        soltarChispas();
        carta.classList.add("encendida");
        setTimeout(() => carta.classList.remove("encendida"), 420);
      }, 620 * 0.72);
      anim.onfinish = () => { golpeando = false; };
    };

    carta.addEventListener("click", golpe);
    carta.style.cursor = "pointer";
    carta.title = "Pícale para golpear el yunque";

    // golpes solos mientras la carta está en pantalla y la pestaña visible
    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(carta);
    setInterval(() => { if (visible && !document.hidden) golpe(); }, 3600);
    return golpe;
  };

  // ---------- Reparto de la baraja ----------
  // Primera visita de la sesión a la intro: aparece un mazo encima de la carta del héroe, se abre
  // en abanico, se junta y la carta de arriba se voltea para dejar ver a El Herrero.
  const repartir = async (golpe) => {
    const heroe = document.querySelector(".hero-carta");
    if (!heroe || lsGet("ach-reparto")) return;
    lsSet("ach-reparto", "1");
    const r = heroe.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const capa = document.createElement("div");
    capa.className = "reparto";
    capa.setAttribute("aria-hidden", "true");
    Object.assign(capa.style, { left: `${r.left + scrollX}px`, top: `${r.top + scrollY}px`, width: `${r.width}px`, height: `${r.height}px` });
    const N = 12;
    const cartas = Array.from({ length: N }, () => capa.appendChild(dorso("carta-dorso suelta")));
    document.body.append(capa);
    heroe.style.visibility = "hidden";

    const anchoPaso = Math.min(r.width * 0.32, innerWidth / (N + 2));
    const animaciones = cartas.map((c, i) => {
      const k = i - (N - 1) / 2;
      const abierta = `translate(${k * anchoPaso * 0.55}px, ${Math.abs(k) * 6 - 10}px) rotate(${k * 6}deg)`;
      return c.animate(
        [
          { transform: `translateY(${60 + i * 2}px) scale(.86)`, opacity: 0 },
          { transform: "translateY(0) scale(.92)", opacity: 1, offset: 0.2 },
          { transform: `${abierta} scale(.92)`, opacity: 1, offset: 0.55 },
          { transform: `${abierta} scale(.92)`, opacity: 1, offset: 0.65 },
          { transform: `translate(0, ${-i * 0.6}px) scale(1)`, opacity: 1 },
        ],
        { duration: 1150, delay: i * 22, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" },
      );
    });
    await Promise.all(animaciones.map((a) => a.finished));

    const arriba = cartas[N - 1];
    await arriba.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(90deg)" }], { duration: 170, easing: "ease-in", fill: "forwards" }).finished;
    capa.remove();
    heroe.style.visibility = "";
    await heroe.animate([{ transform: "perspective(800px) rotateY(-90deg)" }, { transform: "perspective(800px) rotateY(0deg)" }], { duration: 260, easing: "ease-out" }).finished;
    if (golpe) golpe();
  };

  // ---------- Arranque ----------
  papelPicado();
  if (reduce) return;

  const golpe = forja();

  if (punteroFino) {
    document.querySelectorAll(".carta").forEach((c) => {
      if (c.closest(".abanico") || c.closest(".griton-carta") || c.closest(".chat")) return;
      holografico(c);
    });
  }

  const cartasTrabajo = [...document.querySelectorAll(".job-carta .carta")];
  if (cartasTrabajo.length) voltearAlVer(cartasTrabajo);

  repartir(golpe);
})();
